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
    $env:KOTSU_COPY=[Net.NetworkCredential]::new('',$entry).Password
    if($env:KOTSU_COPY.Length -lt 16 -or $env:KOTSU_COPY -cne [Net.NetworkCredential]::new('',$again).Password){throw 'Passphrases differ or are too short.'}
    $env:KOTSU_SOURCE=[Net.NetworkCredential]::new('',(Import-Clixml "$PSScriptRoot/.signing/play-upload.xml")).Password
    & "$javaDevelopmentKit/bin/keytool.exe" -importkeystore -srckeystore "$PSScriptRoot/.signing/play-upload.p12" '-srcstorepass:env' KOTSU_SOURCE -srcalias upload -destkeystore $path -deststoretype PKCS12 '-deststorepass:env' KOTSU_COPY '-destkeypass:env' KOTSU_COPY -destalias upload
    if($LASTEXITCODE){throw "Backup failed"}
    $original=& "$javaDevelopmentKit/bin/keytool.exe" -exportcert -rfc -alias upload -keystore "$PSScriptRoot/.signing/play-upload.p12" '-storepass:env' KOTSU_SOURCE
    $copy=& "$javaDevelopmentKit/bin/keytool.exe" -exportcert -rfc -alias upload -keystore $path '-storepass:env' KOTSU_COPY
    if($LASTEXITCODE -or !$original -or (($original -join '') -cne ($copy -join ''))){throw 'Certificate check failed'}
    Write-Output 'Verified the backup certificate. Keep the passphrase separately.'
} finally {
    Remove-Item Env:KOTSU_COPY,Env:KOTSU_SOURCE -ErrorAction SilentlyContinue
    $entry.Dispose()
    $again.Dispose()
}
