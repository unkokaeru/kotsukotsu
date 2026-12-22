param([switch]$Personal,[switch]$UseInstalledSdk,[switch]$DisposableKey)
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Get-BuildTool($Name, $Url) {
    $dir = ".tools/$Name"
    if(!(Test-Path $dir)){
        New-Item -ItemType Directory -Force .tools | Out-Null
        curl.exe -fsSL --retry 3 $Url -o "$dir.zip"
        if ($LASTEXITCODE) { throw "Download failed for $Name" }
        New-Item -ItemType Directory -Force "$dir.tmp" | Out-Null
        tar.exe -xf "$dir.zip" -C "$dir.tmp"
        if ($LASTEXITCODE) { throw "Extraction failed for $Name" }
        Rename-Item -LiteralPath "$dir.tmp" -NewName $Name
    }
}
if($UseInstalledSdk){
    $bt=Join-Path $env:ANDROID_HOME 'build-tools/36.0.0'
    $android=Join-Path $env:ANDROID_HOME 'platforms/android-36/android.jar'
    if(!(Test-Path "$bt/aapt2.exe") -or !(Test-Path $android)){throw 'Install Android Platform 36 and Build Tools 36.0.0 first'}
    if($env:JAVA_HOME_17_X64){$env:JAVA_HOME=$env:JAVA_HOME_17_X64}
    $env:Path="$env:JAVA_HOME\bin;$env:Path"
}else{
Get-BuildTool 'platform' 'https://dl.google.com/android/repository/platform-36_r02.zip'
Get-BuildTool 'tools' 'https://dl.google.com/android/repository/build-tools_r36_windows.zip'
Get-BuildTool 'jdk' 'https://corretto.aws/downloads/latest/amazon-corretto-17-x64-windows-jdk.zip'
$env:JAVA_HOME = (Get-ChildItem .tools/jdk -Directory | Select-Object -First 1).FullName
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$bt = (Get-ChildItem .tools/tools -Directory | Select-Object -First 1).FullName
$android = (Resolve-Path .tools/platform/android-36/android.jar).Path
}
$work = "build/$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Force "$work/classes","$work/gen",dist,.signing | Out-Null
function Invoke-BuildCommand($Exe) {
    & $Exe @args
    if ($LASTEXITCODE) { throw "$Exe failed with exit code $LASTEXITCODE" }
}
Invoke-BuildCommand "$bt/aapt2.exe" compile --dir app/res -o "$work/res.zip"
$manifest = 'app/AndroidManifest.xml'
$apk = 'dist/kotsukotsu.apk'
$localManifest="$work/AndroidManifest.xml"
$source=(Get-Content -Raw -LiteralPath $manifest).Replace('android:label="kotsukotsu"','android:label="kotsukotsu test"')
$assets='app/assets'
$linkArgs=@()
if($Personal){
    $apk='dist/kotsukotsu-fresh.apk'
    $source=Get-Content -Raw -LiteralPath $manifest
    $linkArgs=@('--rename-manifest-package','app.kotsukotsu.personal')
    $assets="$work/personal-assets"
    Copy-Item -LiteralPath 'app/assets' -Destination $assets -Recurse
    $privacy=Join-Path $PSScriptRoot "$assets/privacy.js"
    $text=[IO.File]::ReadAllText($privacy).Replace('["Privacy questions","Use the developer email under App support on the kotsukotsu Google Play listing. Include your app version. Please leave private notes and backup files out of your message."]','["Personal edition","This copy has its own plan and reminders. Other installations of kotsukotsu on this phone keep their data separately."]')
    [IO.File]::WriteAllText($privacy,$text,[Text.UTF8Encoding]::new($false))
}
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $localManifest), $source, [Text.UTF8Encoding]::new($false))
Invoke-BuildCommand "$bt/aapt2.exe" link -I $android --manifest $localManifest @linkArgs --java "$work/gen" -A $assets -o "$work/base.apk" "$work/res.zip"
$sources = (Get-ChildItem app/src,"$work/gen" -Filter *.java -Recurse).FullName
Invoke-BuildCommand javac.exe -encoding UTF-8 -source 8 -target 8 '-Xlint:-options' -bootclasspath "$android;$bt/core-lambda-stubs.jar" -d "$work/classes" @sources
Invoke-BuildCommand jar.exe cf "$work/classes.jar" -C "$work/classes" .
Invoke-BuildCommand java.exe -cp "$bt/lib/d8.jar" com.android.tools.r8.D8 --lib $android --min-api 28 --output $work "$work/classes.jar"
Invoke-BuildCommand jar.exe uf "$work/base.apk" -C $work classes.dex
Invoke-BuildCommand "$bt/zipalign.exe" -f -p 4 "$work/base.apk" "$work/aligned.apk"
$key = if($DisposableKey){"$work/disposable.jks"}else{'.signing/prototype.jks'}
if($DisposableKey){$apk="$work/disposable.apk"}
if(!(Test-Path $key)){
    if($Personal -and !$DisposableKey){throw 'Restore .signing/prototype.jks before building an update. Use -DisposableKey only on a clean checkout for isolated testing.'}
    Invoke-BuildCommand keytool.exe -genkeypair -keystore $key -storepass android -keypass android -alias kotsu -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Kotsukotsu Local Prototype'
}
Invoke-BuildCommand java.exe -jar "$bt/lib/apksigner.jar" sign --ks $key --ks-pass pass:android --out $apk "$work/aligned.apk"
Invoke-BuildCommand java.exe -jar "$bt/lib/apksigner.jar" verify --verbose $apk
if($Personal -and !$DisposableKey){
    $cert=Invoke-BuildCommand java.exe -jar "$bt/lib/apksigner.jar" verify --print-certs $apk
    if(($cert -join ' ') -notmatch 'certificate SHA-256 digest: be4c2c3ea163cb936b931f9573eb5a51c845e2cfe0f9a8e041721012d560f5b1'){throw "Wrong signing certificate for the personal edition"}
}
Get-FileHash $apk -Algorithm SHA256 | Format-List

