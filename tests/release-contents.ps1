param([string[]]$Entries)

$index = Get-Content "$PSScriptRoot/../app/assets/index.html" -Raw
$expected = @(
    'AndroidManifest.xml'
    'classes.dex'
    'resources.arsc'
    'res/drawable/cat.xml'
    'res/drawable/launcher.xml'
    'res/drawable/leaf.xml'
    'res/xml/extraction.xml'
    'META-INF/KOTSU.SF'
    'META-INF/KOTSU.RSA'
    'META-INF/MANIFEST.MF'
    'assets/index.html'
    'assets/Nunito.ttf'
    'assets/Nunito-OFL.txt'
    'assets/valley.png'
    foreach ($reference in [regex]::Matches($index, '(?:src|href)="([^"]+)"')) {
        "assets/$($reference.Groups[1].Value)"
    }
)
$differences = Compare-Object $expected $Entries -CaseSensitive
if ($differences) {
    throw "Unexpected or missing release files: $($differences.InputObject -join ', ')"
}
