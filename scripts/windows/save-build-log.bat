@echo off
rem Builds the Android app again and saves the whole output to build-log.txt
rem at the project root, so the error can be read and shared.
cd /d "%~dp0..\..\app\android" || (echo Run build-and-run.bat first. & pause & exit /b 1)
echo Building again and saving the log (5 to 15 minutes)... Do not close this window.
call gradlew.bat app:assembleDebug -x lint -x test -PreactNativeArchitectures=arm64-v8a --stacktrace > "%~dp0..\..\build-log.txt" 2>&1
echo Done. The log is in build-log.txt at the project root.
pause
