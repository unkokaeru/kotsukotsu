param([switch]$Headless)
$ErrorActionPreference='Stop'
Set-Location $PSScriptRoot
$env:ANDROID_HOME="$PSScriptRoot\.tools"
$env:ANDROID_SDK_ROOT=$env:ANDROID_HOME
$env:ANDROID_AVD_HOME="$env:ANDROID_HOME\avd"
$env:Path="$env:ANDROID_HOME\platform-tools;$env:Path"
$directory="$env:ANDROID_AVD_HOME\Kotsu.avd"
New-Item -ItemType Directory -Force $directory | Out-Null
"avd.ini.encoding=UTF-8`npath=$directory`ntarget=android-35" | Set-Content "$env:ANDROID_AVD_HOME\Kotsu.ini" -Encoding ascii
@'
AvdId=Kotsu
avd.ini.displayname=Kotsu
abi.type=x86_64
hw.cpu.arch=x86_64
hw.cpu.ncore=4
hw.ramSize=3072
hw.lcd.density=420
hw.lcd.width=1080
hw.lcd.height=2400
hw.keyboard=yes
hw.gpu.enabled=yes
hw.gpu.mode=swiftshader_indirect
hw.mainKeys=no
hw.audioInput=no
hw.camera.back=none
hw.camera.front=none
disk.dataPartition.size=4096M
image.sysdir.1=system-images\android-35\default\x86_64\
tag.id=default
tag.display=Default
target=android-35
'@ | Set-Content "$directory\config.ini" -Encoding ascii
$emulatorArguments=@('-avd','Kotsu','-port','5566','-no-snapshot','-no-audio','-no-boot-anim','-gpu','swiftshader_indirect','-no-metrics')
if($Headless){$emulatorArguments+='-no-window'}
$running=adb.exe devices | Select-String 'emulator-5566\s+device'
if($running -and !((adb.exe -s emulator-5566 emu avd name) -contains "Kotsu")){throw 'Emulator port 5566 already in use'}
if(!$running){
    Start-Process -FilePath "$env:ANDROID_HOME\emulator\emulator.exe" -ArgumentList $emulatorArguments -WindowStyle $(if($Headless){"Hidden"}else{"Normal"}) -RedirectStandardOutput .tools/emulator.log -RedirectStandardError .tools/emulator.errors
}
$limit=(Get-Date).AddMinutes(3)
do {
    Start-Sleep -Seconds 3
    if((Get-Date) -gt $limit){throw 'Emulator boot timed out. Check .tools/emulator.errors and .tools/emulator.log'}
} until((adb.exe devices | Select-String 'emulator-5566\s+device') -and ((adb.exe -s emulator-5566 shell getprop sys.boot_completed) -match '1'))
adb.exe -s emulator-5566 shell input keyevent 82
if(Test-Path dist/kotsukotsu.apk){
    adb.exe -s emulator-5566 install -r dist/kotsukotsu.apk
    if($LASTEXITCODE){throw 'APK installation failed'}
    adb.exe -s emulator-5566 shell am start -n app.kotsukotsu/.MainActivity
}
