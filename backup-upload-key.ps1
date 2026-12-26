# Run interactively as the Windows user who created the upload key.
param([Parameter(Mandatory)][string]$Destination)
$ErrorActionPreference='Stop'
$path=$ExecutionContext.SessionState.Path.GetUnresolvedProviderPathFromPSPath($Destination)
if (Test-Path -LiteralPath $path){throw 'Choose a new filename. Existing files are never overwritten.'}
if ([IO.Path]::GetExtension($path) -ne '.p12'){throw 'Choose a .p12 filename on private offline storage.'}
if ($path.StartsWith($PSScriptRoot+'\',[StringComparison]::OrdinalIgnoreCase)){throw 'Keep the backup outside this project.'}
$javaDevelopmentKit=(Get-ChildItem "$PSScriptRoot/.tools/jdk" -Directory|Select-Object -First 1).FullName
$entry=Read-Host "New backup passphrase (at least 16 characters)" -AsSecureString
$again=Read-Host "Confirm backup passphrase" -AsSecureString
try{
    $env:KOTSUKOTSU_COPY_PASSWORD=[Net.NetworkCredential]::new('',$entry).Password
    if($env:KOTSUKOTSU_COPY_PASSWORD.Length -lt 16 -or $env:KOTSUKOTSU_COPY_PASSWORD -cne [Net.NetworkCredential]::new('',$again).Password){throw 'Passphrases differ or are too short.'}
    $env:KOTSUKOTSU_SOURCE_PASSWORD=[Net.NetworkCredential]::new('',(Import-Clixml "$PSScriptRoot/.signing/play-upload.xml")).Password
    & "$javaDevelopmentKit/bin/keytool.exe" -importkeystore -srckeystore "$PSScriptRoot/.signing/play-upload.p12" '-srcstorepass:env' KOTSUKOTSU_SOURCE_PASSWORD -srcalias upload -destkeystore $path -deststoretype PKCS12 '-deststorepass:env' KOTSUKOTSU_COPY_PASSWORD '-destkeypass:env' KOTSUKOTSU_COPY_PASSWORD -destalias upload
    if($LASTEXITCODE){throw "Backup failed"}
    $original=& "$javaDevelopmentKit/bin/keytool.exe" -exportcert -rfc -alias upload -keystore "$PSScriptRoot/.signing/play-upload.p12" '-storepass:env' KOTSUKOTSU_SOURCE_PASSWORD
    $copy=& "$javaDevelopmentKit/bin/keytool.exe" -exportcert -rfc -alias upload -keystore $path '-storepass:env' KOTSUKOTSU_COPY_PASSWORD
    if($LASTEXITCODE -or !$original -or (($original -join '') -cne ($copy -join ''))){throw 'Certificate check failed'}
    Write-Output 'Verified the backup certificate. Keep the passphrase separately.'
} finally {
    Remove-Item Env:KOTSUKOTSU_COPY_PASSWORD,Env:KOTSUKOTSU_SOURCE_PASSWORD -ErrorAction SilentlyContinue
    $entry.Dispose()
    $again.Dispose()
}
