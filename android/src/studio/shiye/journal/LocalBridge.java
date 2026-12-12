package studio.shiye.journal;

import android.content.ContentResolver;
import android.content.ContentUris;
import android.database.Cursor;
import android.graphics.Bitmap;
import android.graphics.Canvas;
import android.graphics.Color;
import android.graphics.ImageDecoder;
import android.media.ExifInterface;
import android.net.Uri;
import android.provider.MediaStore;
import android.provider.OpenableColumns;
import android.util.Base64;
import android.util.Size;
import android.webkit.JavascriptInterface;
import org.json.JSONArray;
import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.regex.Matcher;
import java.time.Instant;
import java.time.Duration;

/** One transfer at a time. The JS layer never receives an absolute path or a content URI. */
final class LocalBridge {
    private static final int BLOCK=192*1024;
    private final MainActivity owner;
    private final ContentResolver resolver;
    private final Map<String,Uri> tokens=new HashMap<>();
    private boolean archive,cutout;
    private String reading;
    private InputStream stream;
    private long offset;
    private File transfer;
    private File staging;
    private FileOutputStream output;
    private String outputName,outputMime,original="";

    LocalBridge(MainActivity owner){
        this.owner=owner;this.resolver=owner.getContentResolver();
        File[] old=owner.getCacheDir().listFiles();
        if(old!=null)for(File file:old){
            if(file.isFile()&&file.getName().startsWith("shiye-")&&file.getName().endsWith(".tmp"))
                file.delete();
        }
    }
    static void copy(InputStream in,OutputStream out)throws IOException{
        byte[] b=new byte[65536];
        int n;
        while((n=in.read(b))!=-1)out.write(b,0,n);
    }
    @JavascriptInterface public void choose(){owner.runOnUiThread(()->owner.pick(false,false));}
    @JavascriptInterface public void chooseCut(){owner.runOnUiThread(()->owner.pick(false,true));}
    @JavascriptInterface public void chooseBackup(){owner.runOnUiThread(()->owner.pick(true,false));}
    @JavascriptInterface public void scan(String first,String last){owner.runOnUiThread(()->owner.startScan(first,last));}

    private static long date(Cursor c,String key){
        int col=c.getColumnIndex(key);
        return col<0||c.isNull(col)?0:c.getLong(col);
    }
    private static String string(Cursor c,String key){
        int col=c.getColumnIndex(key);
        return col<0||c.isNull(col)?"":c.getString(col);
    }
    private JSONObject entry(Uri uri,String name,long taken,long modified)throws Exception{
        String token=UUID.randomUUID().toString();
        tokens.put(token,uri);
        if(name==null||name.isEmpty())name=archive?"手帐备份.zip":"照片-"+tokens.size()+".jpg";
        return new JSONObject().put("token",token).put("name",name)
            .put("taken",Math.max(0,taken)).put("modified",Math.max(0,modified));
    }
    private void announce(JSONArray items,String action,boolean limited)throws Exception{
        // JSON is parsed as data. Queued callbacks target only this activity's bundled app.
        String json=new JSONObject().put("items",items).put("action",action).put("limited",limited).toString();
        owner.js("window.shiyeIncoming(JSON.parse("+JSONObject.quote(json)+"))");
    }
    synchronized void selected(List<Uri> uris,boolean isArchive,boolean isCut)throws Exception{
        release();archive=isArchive;cutout=isCut;
        JSONArray items=new JSONArray();
        for(Uri uri:uris){
            if(!"content".equals(uri.getScheme()))continue;
            String name="";
            long taken=0,modified=0;
            try(Cursor c=resolver.query(uri,null,null,null,null)){
                if(c!=null&&c.moveToFirst()){
                    name=string(c,OpenableColumns.DISPLAY_NAME);
                    taken=date(c,MediaStore.Images.Media.DATE_TAKEN);
                    modified=date(c,MediaStore.Images.Media.DATE_MODIFIED)*1000L;
                    if(modified==0)modified=date(c,"last_modified");
                }
            }catch(Exception ignored){}
            items.put(entry(uri,name,taken,modified));
            if(isArchive||cutout)break;
        }
        announce(items,isArchive?"backup":"picked",false);
    }
    synchronized void scanRange(LocalDate from,LocalDate to,boolean limited)throws Exception{
        release();archive=false;
        String id=MediaStore.Images.Media._ID;
        String name=MediaStore.Images.Media.DISPLAY_NAME;
        String dt=MediaStore.Images.Media.DATE_TAKEN;
        String dm=MediaStore.Images.Media.DATE_MODIFIED;
        long begin=from.atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli();
        long end=to.plusDays(1).atStartOfDay(ZoneId.systemDefault()).toInstant().toEpochMilli();
        // DATE_TAKEN is epoch milliseconds. EXIF is the wall date at the destination.
        // Cover the full range of time-zone differences, then verify boundary candidates.
        long slack=Duration.ofHours(26).toMillis();
        String selection="(("+dt+">=? AND "+dt+"<?) OR "+dt+" IS NULL OR "+dt+"<=0)";
        String[] args={Long.toString(begin-slack),Long.toString(end+slack)};
        Uri root=MediaStore.Images.Media.EXTERNAL_CONTENT_URI;
        JSONArray items=new JSONArray();
        try(Cursor c=resolver.query(root,new String[]{id,name,dt,dm},selection,args,dt+" ASC")){
            if(c==null)throw new IOException("MediaStore not available");
            while(c.moveToNext()){
                Uri uri=ContentUris.withAppendedId(root,c.getLong(0));
                long taken=date(c,dt),modified=date(c,dm)*1000L;
                String filename=c.getString(1);
                LocalDate wall=null;
                if(taken>0 && (taken<begin+slack || taken>=end-slack)){
                    wall=extractDay(readOriginal(uri));
                }else if(taken==0){
                    wall=extractDay(filename);
                }
                if(wall==null){
                    long indexed=taken>0?taken:modified;
                    if(indexed<=0)continue;
                    wall=Instant.ofEpochMilli(indexed).atZone(ZoneId.systemDefault()).toLocalDate();
                }
                if(wall.isBefore(from)||wall.isAfter(to))continue;
                items.put(entry(uri,filename,taken,modified));
            }
        }
        announce(items,"scan",limited);
    }
    private void closeInput(){
        if(stream!=null)try{stream.close();}catch(IOException ignored){}
        stream=null;offset=0;reading=null;
        if(transfer!=null)transfer.delete();
        transfer=null;
    }
    @JavascriptInterface public synchronized void release(){
        closeInput();tokens.clear();original="";cutout=false;
    }
    private static final Pattern DATE=Pattern.compile("(?:^|[^0-9])((?:19|20|21)[0-9]{2})[:./-]?([0-9]{2})[:./-]?([0-9]{2})");
    private static LocalDate extractDay(String s){
        if(s==null)return null;
        Matcher m=DATE.matcher(s);
        if(!m.find())return null;
        try{return LocalDate.of(Integer.parseInt(m.group(1)),Integer.parseInt(m.group(2)),Integer.parseInt(m.group(3)));}
        catch(Exception invalid){return null;}
    }
    private String readOriginal(Uri uri){
        try(InputStream in=resolver.openInputStream(uri)){
            if(in!=null){
                ExifInterface exif=new ExifInterface(in);
                String date=exif.getAttribute(ExifInterface.TAG_DATETIME_ORIGINAL);
                if(date==null)date=exif.getAttribute(ExifInterface.TAG_DATETIME_DIGITIZED);
                if(date!=null)return date;
            }
        }catch(Exception ignored){}
        return "";
    }
    private void decode(Uri uri)throws Exception{
        original=readOriginal(uri);
        Bitmap decoded=ImageDecoder.decodeBitmap(ImageDecoder.createSource(resolver,uri),(decoder,info,source)->{
            decoder.setAllocator(ImageDecoder.ALLOCATOR_SOFTWARE);
            Size size=info.getSize();int w=size.getWidth(),h=size.getHeight();
            double ratio=Math.min(1.0,(cutout?1536.0:3200.0)/Math.max(w,h));
            if(ratio<1.0)decoder.setTargetSize(Math.max(1,(int)Math.round(w*ratio)),Math.max(1,(int)Math.round(h*ratio)));
        });
        Bitmap normalized=decoded;
        try{
            if(!cutout&&decoded.hasAlpha()){
                normalized=Bitmap.createBitmap(decoded.getWidth(),decoded.getHeight(),Bitmap.Config.ARGB_8888);
                Canvas target=new Canvas(normalized);
                target.drawColor(Color.WHITE);target.drawBitmap(decoded,0f,0f,null);
            }
            transfer=File.createTempFile("shiye-image-",".tmp",owner.getCacheDir());
            try(OutputStream out=new FileOutputStream(transfer)){
                if(!normalized.compress(cutout?Bitmap.CompressFormat.PNG:Bitmap.CompressFormat.JPEG,94,out))throw new IOException();
            }
        }finally{
            if(normalized!=decoded)normalized.recycle();
            decoded.recycle();
        }
        stream=new FileInputStream(transfer);
    }
    @JavascriptInterface public synchronized String read(String token,int at){
        Uri uri=tokens.get(token);
        if(uri==null)return "!选取已过期，请重新选择";
        try{
            if(at==0){
                closeInput();
                reading=token;original="";
                if(archive)stream=resolver.openInputStream(uri);else decode(uri);
            }
            if(!token.equals(reading)||at!=offset||stream==null)throw new IOException();
            byte[] b=new byte[BLOCK];
            int n=stream.read(b);
            if(n<=0){closeInput();tokens.remove(token);return "";}
            offset+=n;
            if(archive&&offset>450L*1024*1024){closeInput();return "!请用电脑处理大于 450 MB 的备份";}
            return Base64.encodeToString(b,0,n,Base64.NO_WRAP);
        }catch(Exception | OutOfMemoryError e){
            closeInput();
            return "!设备无法解码该文件，或文件未下载到本机";
        }
    }
    @JavascriptInterface public synchronized String original(){return original;}

    @JavascriptInterface public synchronized boolean beginSave(String name,String type){
        if(output!=null||name==null||name.length()>160||name.contains("/")||name.contains("\\"))return false;
        if(!("application/pdf".equals(type)||"application/zip".equals(type)||"image/jpeg".equals(type)))return false;
        try{
            staging=File.createTempFile("shiye-out-",".tmp",owner.getCacheDir());
            output=new FileOutputStream(staging);outputName=name;outputMime=type;return true;
        }catch(Exception error){abortSave();return false;}
    }
    @JavascriptInterface public synchronized boolean write(String b64){
        try{
            if(output==null||b64.length()>600000)return false;
            output.write(Base64.decode(b64,Base64.NO_WRAP));return true;
        }catch(Exception error){abortSave();return false;}
    }
    @JavascriptInterface public synchronized void finishSave(){
        try{
            if(output==null||staging==null)throw new IOException();
            output.close();output=null;
            File done=staging;staging=null;
            String name=outputName,type=outputMime;
            owner.runOnUiThread(()->owner.chooseDestination(done,name,type));
        }catch(Exception error){
            abortSave();owner.js("window.shiyeSaved('无法写入文件')");
        }
    }
    @JavascriptInterface public synchronized void abortSave(){
        if(output!=null)try{output.close();}catch(Exception ignored){}
        output=null;if(staging!=null)staging.delete();staging=null;
    }
}
