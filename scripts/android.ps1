param([switch]$SkipWeb,[string]$BuildTools="36.1.0")
$ErrorActionPreference='Stop'
$PSNativeCommandUseErrorActionPreference=$true
$root=Split-Path -Parent $PSScriptRoot
Set-Location -LiteralPath $root
if(!$env:ANDROID_HOME){$env:ANDROID_HOME=$env:ANDROID_SDK_ROOT}
if(!$env:ANDROID_HOME){throw 'Set ANDROID_HOME to the Android SDK.'}
if($env:JAVA_HOME){$env:Path=(Join-Path $env:JAVA_HOME 'bin')+';'+$env:Path}
$tool=Join-Path $env:ANDROID_HOME "build-tools\$BuildTools"
$platform=Join-Path $env:ANDROID_HOME 'platforms\android-34\android.jar'
if(!(Test-Path -LiteralPath $platform)){throw 'Install the Android 34 SDK platform.'}
if(!$SkipWeb){npm.cmd run build}
# All resources and classes in this build have dedicated directories. Keys never enter the APK or source archive.
$dir=Join-Path $root 'build\android'
$classes=Join-Path $dir 'classes'
$dex=Join-Path $dir 'dex'
$generated=Join-Path $dir 'generated'
$keys=Join-Path $root 'build\keys'
$apk=Join-Path $root 'output\DearPages-0.2.0-android.apk'
New-Item -ItemType Directory -Path $dir,$dex,$classes,$keys,$generated,'output' -Force | Out-Null
$key=Join-Path $keys 'dev.keystore'
if(!(Test-Path -LiteralPath $key)){
  keytool -genkeypair -keystore $key -alias androiddebugkey -storepass android -keypass android -dname "CN=Shiye development,O=Local,C=CN" -keyalg RSA -keysize 3072 -validity 10000
}
& "$tool\aapt2.exe" compile --dir 'android\res' -o "$dir\res.zip"
& "$tool\aapt2.exe" link -o "$dir\unsigned.apk" -I $platform --manifest 'android\AndroidManifest.xml' --java $generated --min-sdk-version 28 --target-sdk-version 34 "$dir\res.zip"
$javaFiles=@(Get-ChildItem -LiteralPath 'android\src',$generated -Recurse -File -Filter '*.java' | Select-Object -ExpandProperty FullName)
javac -encoding UTF-8 -source 8 -target 8 -Xlint:-options -bootclasspath "$platform;$tool\core-lambda-stubs.jar" -d $classes @javaFiles
jar --create --file "$dir\classes.jar" -C $classes .
java -cp "$tool\lib\d8.jar" com.android.tools.r8.D8 --min-api 28 --lib $platform --output $dex "$dir\classes.jar"
# AAPT2 on Windows may create asset entry names with backslashes. Zip entries must have forward slashes.
$payload=(Resolve-Path -LiteralPath 'dist').Path
$zip=[IO.Compression.ZipFile]::Open("$dir\unsigned.apk",[IO.Compression.ZipArchiveMode]::Update)
try {
  foreach($asset in Get-ChildItem -LiteralPath $payload -Recurse -File){
    $relative=[IO.Path]::GetRelativePath($payload,$asset.FullName).Replace('\','/')
    $level=if($asset.Extension -in '.jpg','.woff2'){[IO.Compression.CompressionLevel]::NoCompression}else{[IO.Compression.CompressionLevel]::Optimal}
    [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,$asset.FullName,"assets/$relative",$level)
  }
  [void][IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip,"$dex\classes.dex",'classes.dex',[IO.Compression.CompressionLevel]::Optimal)
} finally { $zip.Dispose() }
& "$tool\zipalign.exe" -f 4 "$dir\unsigned.apk" "$dir\aligned.apk"
java -jar "$tool\lib\apksigner.jar" sign --ks $key --ks-pass 'pass:android' --key-pass 'pass:android' --ks-key-alias androiddebugkey --v4-signing-enabled false --out $apk "$dir\aligned.apk"
java -jar "$tool\lib\apksigner.jar" verify --verbose $apk
& "$tool\zipalign.exe" -c 4 $apk
Get-Item -LiteralPath $apk | Select-Object FullName, Length
