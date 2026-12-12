package studio.shiye.journal;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.ClipData;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.provider.MediaStore;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.Toast;
import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Collections;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

/** Offline front end. Only packaged assets are exposed to the WebView. */
public final class MainActivity extends Activity {
    private static final String HOST="appassets.androidplatform.net";
    private static final String ENTRY="https://"+HOST+"/index.html";
    private static final int OPEN=21, BACKUP=22, SAVE=23, PERMISSION=24, CUT=25;
    private final ExecutorService pool=Executors.newSingleThreadExecutor();
    private WebView web;
    private LocalBridge bridge;
    private LocalDate from, to;
    private File outbound;

    @Override @SuppressLint("SetJavaScriptEnabled")
    protected void onCreate(Bundle state) {
        super.onCreate(state);
        web=new WebView(this);
        web.setBackgroundColor(0xFFFDFCF9);
        WebSettings settings=web.getSettings();
        settings.setJavaScriptEnabled(true);
        settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false);
        settings.setAllowContentAccess(false);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setBlockNetworkLoads(true);
        settings.setCacheMode(WebSettings.LOAD_NO_CACHE);
        settings.setSupportZoom(false);
        settings.setTextZoom(100);
        web.setOverScrollMode(WebView.OVER_SCROLL_NEVER);
        web.setWebViewClient(new LocalPage());
        bridge=new LocalBridge(this);
        web.addJavascriptInterface(bridge,"Shiye");
        setContentView(web);
        web.loadUrl(ENTRY);
    }
    private final class LocalPage extends WebViewClient {
        @Override public boolean shouldOverrideUrlLoading(WebView view,WebResourceRequest request){
            return !ENTRY.equals(request.getUrl().toString());
        }
        @Override public WebResourceResponse shouldInterceptRequest(WebView v,WebResourceRequest r) {
            Uri u=r.getUrl();
            String path=u.getPath();
            if ("https".equals(u.getScheme()) && HOST.equals(u.getHost()) && path!=null &&
                 (path.equals("/index.html")||path.equals("/app.css")||path.equals("/app.js")||
                  path.matches("/assets/(fonts|photos)/[A-Za-z0-9_-]+[.](woff2|jpg)"))) {
                String mime=path.endsWith(".css")?"text/css":path.endsWith(".js")?"application/javascript":
                        path.endsWith(".woff2")?"font/woff2":path.endsWith(".jpg")?"image/jpeg":"text/html";
                try {
                    InputStream content=getAssets().open(path.substring(1));
                    return new WebResourceResponse(mime,mime.startsWith("text/")||mime.endsWith("javascript")?"UTF-8":null,content);
                } catch (Exception ignored) {}
            }
            return new WebResourceResponse("text/plain","UTF-8",404,"Not Found",
                    Collections.emptyMap(),new ByteArrayInputStream(new byte[0]));
        }
    }
    void js(String expression){
        runOnUiThread(()->{if(web!=null&&!isFinishing()&&!isDestroyed())web.evaluateJavascript(expression,null);});
    }
    void failure(String s){
        js("window.shiyeIncoming({message:"+JSONObject.quote(s)+"})");
    }
    private void saved(String message){
        js("window.shiyeSaved("+JSONObject.quote(message)+")");
    }
    void pick(boolean zip,boolean cut){
        try{
            Intent intent;
            if(!zip&&Build.VERSION.SDK_INT>=33){
                intent=new Intent(MediaStore.ACTION_PICK_IMAGES);
                intent.setType("image/*");
                if(!cut)intent.putExtra(MediaStore.EXTRA_PICK_IMAGES_MAX,MediaStore.getPickImagesMaxLimit());
            }else{
                intent=new Intent(Intent.ACTION_OPEN_DOCUMENT);
                intent.addCategory(Intent.CATEGORY_OPENABLE);
                intent.setType(zip?"*/*":"image/*");
                if(!zip&&!cut)intent.putExtra(Intent.EXTRA_ALLOW_MULTIPLE,true);
            }
            startActivityForResult(intent,zip?BACKUP:cut?CUT:OPEN);
        }catch(Exception ex){failure("系统文件选择器不可用，请检查系统相册或文件管理器。");}
    }
    private boolean granted(String permission){return checkSelfPermission(permission)==PackageManager.PERMISSION_GRANTED;}
    private String mediaPermission(){return Build.VERSION.SDK_INT>=33?Manifest.permission.READ_MEDIA_IMAGES:Manifest.permission.READ_EXTERNAL_STORAGE;}
    void startScan(String first,String last){
        try{
            from=LocalDate.parse(first);to=LocalDate.parse(last);
            if(to.isBefore(from))throw new IllegalArgumentException();
            if(granted(mediaPermission())){query(false);return;}
            String[] requests=Build.VERSION.SDK_INT>=34?
                    new String[]{mediaPermission(),Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED}:
                    new String[]{mediaPermission()};
            requestPermissions(requests,PERMISSION);
        }catch(Exception ex){failure("请确认旅行日期或改用从相册选。");}
    }
    @Override public void onRequestPermissionsResult(int code,String[] permissions,int[] grantResults){
        super.onRequestPermissionsResult(code,permissions,grantResults);
        if(code!=PERMISSION)return;
        if(granted(mediaPermission()))query(false);
        else if(Build.VERSION.SDK_INT>=34&&granted(Manifest.permission.READ_MEDIA_VISUAL_USER_SELECTED))query(true);
        else failure("未获得相册访问权限。也可以点「从相册选」，只添加指定的照片。");
    }
    private void query(boolean limited){
        final LocalDate start=from,end=to;
        pool.execute(()->{
            try{ bridge.scanRange(start,end,limited); }
            catch(Exception ex){failure("相册查询未完成。可改用「从相册选」手动添加。");}
        });
    }
    void chooseDestination(File file,String name,String type){
        outbound=file;
        try{
            Intent create=new Intent(Intent.ACTION_CREATE_DOCUMENT);
            create.addCategory(Intent.CATEGORY_OPENABLE);
            create.setType(type);
            create.putExtra(Intent.EXTRA_TITLE,name);
            startActivityForResult(create,SAVE);
        }catch(Exception ex){file.delete();outbound=null;saved("找不到文件保存位置。");}
    }
    @Override protected void onActivityResult(int code,int status,Intent data){
        super.onActivityResult(code,status,data);
        if(code==SAVE){
            File file=outbound;outbound=null;
            if(file==null){saved("临时文件已丢失，请再次导出。");return;}
            if(status!=RESULT_OK||data==null||data.getData()==null){
                file.delete();saved("cancel");return;
            }
            Uri dest=data.getData();
            pool.execute(()->{
                String error="";
                try(InputStream input=new java.io.FileInputStream(file);
                    OutputStream output=getContentResolver().openOutputStream(dest,"wt")){
                    if(output==null)throw new IllegalStateException();
                    LocalBridge.copy(input,output);
                    output.flush();
                }catch(Exception ex){error="保存失败，请选择可写入的位置并检查剩余空间。";}
                finally{file.delete();}
                saved(error);
            });
            return;
        }
        if(code!=OPEN&&code!=BACKUP&&code!=CUT)return;
        if(status!=RESULT_OK||data==null){
            js("window.shiyeIncoming({canceled:true})");return;
        }
        LinkedHashSet<Uri> uris=new LinkedHashSet<>();
        ClipData clips=data.getClipData();
        if(clips!=null)for(int i=0;i<clips.getItemCount();i++)uris.add(clips.getItemAt(i).getUri());
        if(data.getData()!=null)uris.add(data.getData());
        uris.remove(null);
        pool.execute(()->{
            try{bridge.selected(new ArrayList<>(uris),code==BACKUP,code==CUT);}
            catch(Exception ex){failure("无法打开所选文件，请重试。");}
        });
    }
    @Override public void onBackPressed(){
        if(web==null){finish();return;}
        web.evaluateJavascript("typeof window.shiyeBack==='function' && window.shiyeBack()",result->{
            if(!"true".equals(result))moveTaskToBack(true);
        });
    }
    @Override protected void onDestroy(){
        pool.shutdownNow();
        if(bridge!=null){bridge.release();bridge.abortSave();}
        if(web!=null){web.removeJavascriptInterface("Shiye");web.destroy();web=null;}
        super.onDestroy();
    }
}
