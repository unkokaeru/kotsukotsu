param([string]$PlayIdentifier="app.kotsukotsu.planner")
$ErrorActionPreference='Stop'
if ($PlayIdentifier -notmatch '^[a-z][a-z0-9_]*(\.[a-z][a-z0-9_]*)+$' -or $PlayIdentifier -eq 'app.kotsukotsu'){throw 'Choose a distinct, valid Play application ID'}
. "$PSScriptRoot/build.ps1"
$bundleTool=".tools/bundletool.jar"
if(!(Test-Path $bundleTool)){
    Invoke-BuildCommand curl.exe -fsSL --retry 3 https://github.com/google/bundletool/releases/download/1.18.3/bundletool-all-1.18.3.jar -o $bundleTool
}
if ((Get-FileHash $bundleTool).Hash -ne 'A099CFA1543F55593BC2ED16A70A7C67FE54B1747BB7301F37FDFD6D91028E29'){throw "Unexpected bundletool digest"}
$base="$work/module"
New-Item -ItemType Directory "$base/manifest","$base/dex" -Force | Out-Null
Invoke-BuildCommand "$buildTools/aapt2.exe" link --proto-format --rename-manifest-package $PlayIdentifier -I $android --manifest $manifest -A app/assets -o "$work/module.apk" "$work/resources.zip"
Invoke-BuildCommand tar.exe -xf "$work/module.apk" -C $base --exclude AndroidManifest.xml
Invoke-BuildCommand tar.exe -xf "$work/module.apk" -C "$base/manifest" AndroidManifest.xml
Copy-Item "$work/classes.dex" "$base/dex/classes.dex"
Invoke-BuildCommand jar.exe cMf "$work/base.zip" -C $base .
Invoke-BuildCommand java.exe -jar $bundleTool build-bundle "--modules=$work/base.zip" "--output=$work/app.aab"
$upload='.signing/play-upload.p12'
$secret='.signing/play-upload.xml'
$bundle='dist/kotsukotsu.aab'
try {
    if(!(Test-Path $upload)){
        if((Test-Path $secret) -or (Test-Path $bundle)){throw 'Missing upload key. Restore it before rebuilding.'}
        $bytes=New-Object byte[] 36
        $randomNumberGenerator=[Security.Cryptography.RandomNumberGenerator]::Create()
        $randomNumberGenerator.GetBytes($bytes)
        $randomNumberGenerator.Dispose()
        $env:KOTSUKOTSU_UPLOAD_PASSWORD=[Convert]::ToBase64String($bytes)
        ConvertTo-SecureString -String $env:KOTSUKOTSU_UPLOAD_PASSWORD -AsPlainText -Force | Export-Clixml -Path $secret
        Invoke-BuildCommand keytool.exe -genkeypair -storetype PKCS12 -keystore $upload '-storepass:env' KOTSUKOTSU_UPLOAD_PASSWORD '-keypass:env' KOTSUKOTSU_UPLOAD_PASSWORD -alias upload -keyalg RSA -keysize 4096 -validity 15000 -dname 'CN=Kotsukotsu Upload'
    }else{
        $env:KOTSUKOTSU_UPLOAD_PASSWORD=[Net.NetworkCredential]::new('', (Import-Clixml $secret)).Password
    }
    Invoke-BuildCommand jarsigner.exe -keystore $upload '-storepass:env' KOTSUKOTSU_UPLOAD_PASSWORD -signedjar "$work/signed.aab" "$work/app.aab" upload
    Invoke-BuildCommand keytool.exe -exportcert -rfc -keystore $upload '-storepass:env' KOTSUKOTSU_UPLOAD_PASSWORD -alias upload -file dist/upload-certificate.pem
}finally{
    Remove-Item Env:KOTSUKOTSU_UPLOAD_PASSWORD -ErrorAction SilentlyContinue
}
Invoke-BuildCommand jarsigner.exe -verify "$work/signed.aab"
Invoke-BuildCommand java.exe -jar $bundleTool validate "--bundle=$work/signed.aab"
Invoke-BuildCommand java.exe -jar $bundleTool build-apks "--bundle=$work/signed.aab" "--output=$work/verify.apks" --mode=universal "--ks=$key" --ks-key-alias=kotsu --ks-pass=pass:android
Invoke-BuildCommand tar.exe -xf "$work/verify.apks" -C $work universal.apk
Invoke-BuildCommand java.exe -jar "$buildTools/lib/apksigner.jar" verify "$work/universal.apk"
Copy-Item "$work/universal.apk" .tools/play-test.apk
Copy-Item "$work/signed.aab" $bundle
Get-FileHash $applicationPackage,$bundle | ForEach-Object { $_.Hash.ToLower()+'  '+[IO.Path]::GetFileName($_.Path) } | Set-Content -Encoding ascii dist/SHA256.txt
Get-Content dist/SHA256.txt

