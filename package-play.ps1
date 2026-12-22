# Package only the upload bundle and the reviewed, public-facing store files.
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$items=@('dist/kotsukotsu.aab','dist/upload-certificate.pem','dist/SHA256.txt',
         'play/Release.md','play/listing.txt','play/privacy.html','play/icon.png','play/feature.png',
         'play/phone/01-today.png','play/phone/02-focus-step.png','play/phone/03-plan.png',
         'play/phone/04-areas.png','play/phone/05-progress.png','play/phone/06-welcome.png')
foreach($item in $items){if(!(Test-Path $item -PathType Leaf)){throw "Missing $item"}}
foreach($name in @('kotsukotsu.aab','kotsukotsu.apk')){
    $sum=(Get-FileHash "dist/$name").Hash.ToLower()
    if((Get-Content dist/SHA256.txt) -notcontains "$sum  $name"){throw 'Rerun play.ps1 to update stale checksums.'}
}
$zip='dist/kotsukotsu-play-kit.zip'
tar.exe -a -cf $zip @items
if($LASTEXITCODE){throw 'Could not package kit'}
$contents=tar.exe -tf $zip
if($LASTEXITCODE -or (Compare-Object $contents $items)){throw 'Unexpected kit contents'}
Write-Output "Packaged $($items.Count) files in $zip"
