@echo off
rem Builds Alert App and installs it on the Android phone plugged in by USB.
rem Needs: Git, Node.js 24, JDK 17, Android Studio (Android SDK + adb),
rem and app\.env and app\google-services.json (ask Sinda for both).
cd /d "%~dp0..\..\app" || (pause & exit /b 1)
for %%T in (node npx java adb) do (where %%T >nul 2>nul || (echo Missing tool: %%T. Install it, then run this again. & pause & exit /b 1))
if not exist ".env" (echo app\.env is missing. Ask Sinda for the development .env file and put it in the app folder. & pause & exit /b 1)
if not exist "google-services.json" (echo app\google-services.json is missing. Ask Sinda for it and put it in the app folder. & pause & exit /b 1)
echo %CD% | findstr /r /c:"^.:\\[^\\]*\\app" >nul || echo WARNING: the project folder path is long. The Android build can fail on Windows. Clone it into C:\na instead (see docs\TESTING.md).
echo Installing packages (a few minutes the first time)...
call npm install || (pause & exit /b 1)
echo Phones connected (it must say "device", not "unauthorized"):
adb devices
echo Building and installing on the phone (15 to 25 minutes the first time)...
call npx expo run:android --device
pause
