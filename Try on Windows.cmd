@echo off
echo Starting the kotsukotsu Android emulator. Initial startup may take a minute.
powershell.exe -NoProfile -ExecutionPolicy RemoteSigned -File "%~dp0emulator.ps1"
if errorlevel 1 pause
