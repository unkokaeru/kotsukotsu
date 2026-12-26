param([Alias('Personal')][switch]$Release,[switch]$UseInstalledAndroidTools,[switch]$DisposableKey)
Set-StrictMode -Version Latest
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot
function Get-BuildTool($Name, $downloadAddress) {
    $directory = ".tools/$Name"
    if(!(Test-Path $directory)){
        New-Item -ItemType Directory -Force .tools | Out-Null
        curl.exe -fsSL --retry 3 $downloadAddress -o "$directory.zip"
        if ($LASTEXITCODE) { throw "Download failed for $Name" }
        New-Item -ItemType Directory -Force "$directory.tmp" | Out-Null
        tar.exe -xf "$directory.zip" -C "$directory.tmp"
        if ($LASTEXITCODE) { throw "Extraction failed for $Name" }
        Rename-Item -LiteralPath "$directory.tmp" -NewName $Name
    }
}
if($UseInstalledAndroidTools){
    $buildTools=Join-Path $env:ANDROID_HOME 'build-tools/36.0.0'
    $android=Join-Path $env:ANDROID_HOME 'platforms/android-36/android.jar'
    if(!(Test-Path "$buildTools/aapt2.exe") -or !(Test-Path $android)){throw 'Install Android Platform 36 and Build Tools 36.0.0 first'}
    if($env:JAVA_HOME_17_X64){$env:JAVA_HOME=$env:JAVA_HOME_17_X64}
    $env:Path="$env:JAVA_HOME\bin;$env:Path"
}else{
Get-BuildTool 'platform' 'https://dl.google.com/android/repository/platform-36_r02.zip'
Get-BuildTool 'tools' 'https://dl.google.com/android/repository/build-tools_r36_windows.zip'
Get-BuildTool 'jdk' 'https://corretto.aws/downloads/latest/amazon-corretto-17-x64-windows-jdk.zip'
$env:JAVA_HOME = (Get-ChildItem .tools/jdk -Directory | Select-Object -First 1).FullName
$env:Path="$env:JAVA_HOME\bin;$env:Path"
$buildTools = (Get-ChildItem .tools/tools -Directory | Select-Object -First 1).FullName
$android = (Resolve-Path .tools/platform/android-36/android.jar).Path
}
$work = "build/$([guid]::NewGuid().ToString('N'))"
New-Item -ItemType Directory -Force "$work/classes","$work/generated",dist,.signing | Out-Null
function Invoke-BuildCommand($executable) {
    & $executable @args
    if ($LASTEXITCODE) { throw "$executable failed with exit code $LASTEXITCODE" }
}
Invoke-BuildCommand "$buildTools/aapt2.exe" compile --dir app/resources -o "$work/resources.zip"
$manifest = 'app/AndroidManifest.xml'
$applicationPackage = 'dist/kotsukotsu.apk'
$localManifest="$work/AndroidManifest.xml"
$source=(Get-Content -Raw -LiteralPath $manifest).Replace('android:label="kotsukotsu"','android:label="kotsukotsu test"')
$assets='app/assets'
$linkArguments=@()
if($Release){
    New-Item -ItemType Directory -Force dist/release | Out-Null
    $applicationPackage='dist/release/kotsukotsu.apk'
    $source=Get-Content -Raw -LiteralPath $manifest
    $linkArguments=@('--rename-manifest-package','app.kotsukotsu.personal')
}
[IO.File]::WriteAllText((Join-Path $PSScriptRoot $localManifest), $source, [Text.UTF8Encoding]::new($false))
Invoke-BuildCommand "$buildTools/aapt2.exe" link -I $android --manifest $localManifest @linkArguments --java "$work/generated" -A $assets -o "$work/base.apk" "$work/resources.zip"
$expectedPackage = if ($Release) { 'app.kotsukotsu.personal' } else { 'app.kotsukotsu' }
$packageDetails = Invoke-BuildCommand "$buildTools/aapt2.exe" dump badging "$work/base.apk"
if ($Release) {
    $application = ([xml]$source).manifest.application
    foreach ($attribute in 'debuggable', 'testOnly') {
        if ($application.GetAttribute("android:$attribute") -notin '', 'false') {
            throw "Release builds cannot enable android:$attribute"
        }
    }
}
if ($packageDetails[0] -notlike "package: name='$expectedPackage' *") {
    throw "Expected package $expectedPackage but found $($packageDetails[0])"
}
$sources = (Get-ChildItem app/source,"$work/generated" -Filter *.java -Recurse).FullName
Invoke-BuildCommand javac.exe -encoding UTF-8 -source 8 -target 8 '-Xlint:-options' -bootclasspath "$android;$buildTools/core-lambda-stubs.jar" -d "$work/classes" @sources
Invoke-BuildCommand jar.exe cf "$work/classes.jar" -C "$work/classes" .
Invoke-BuildCommand java.exe -cp "$buildTools/lib/d8.jar" com.android.tools.r8.D8 --lib $android --min-api 28 --output $work "$work/classes.jar"
Invoke-BuildCommand jar.exe uf "$work/base.apk" -C $work classes.dex
Invoke-BuildCommand "$buildTools/zipalign.exe" -f -p 4 "$work/base.apk" "$work/aligned.apk"
$key = if($DisposableKey){"$work/disposable.jks"}else{'.signing/prototype.jks'}
if($DisposableKey){$applicationPackage="$work/disposable.apk"}
if(!(Test-Path $key)){
    if($Release -and !$DisposableKey){throw 'Restore .signing/prototype.jks before building an update. Use -DisposableKey only on a clean checkout for isolated testing.'}
    Invoke-BuildCommand keytool.exe -genkeypair -keystore $key -storepass android -keypass android -alias kotsu -keyalg RSA -keysize 3072 -validity 10000 -dname 'CN=Kotsukotsu Local Prototype'
}
Invoke-BuildCommand java.exe -jar "$buildTools/lib/apksigner.jar" sign --ks $key --ks-pass pass:android --out $applicationPackage "$work/aligned.apk"
Invoke-BuildCommand java.exe -jar "$buildTools/lib/apksigner.jar" verify --verbose $applicationPackage
if($Release -and !$DisposableKey){
    $certificate=Invoke-BuildCommand java.exe -jar "$buildTools/lib/apksigner.jar" verify --print-certs $applicationPackage
    if(($certificate -join ' ') -notmatch 'certificate SHA-256 digest: be4c2c3ea163cb936b931f9573eb5a51c845e2cfe0f9a8e041721012d560f5b1'){throw "Wrong signing certificate for this release"}
}
if ($Release) {
    $entries = Invoke-BuildCommand jar.exe tf $applicationPackage
    ./tests/release-contents.ps1 -Entries $entries
}
Get-FileHash $applicationPackage -Algorithm SHA256 | Format-List
