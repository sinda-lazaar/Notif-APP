@echo off
rem Starts the server that sends the app's code to the phone. Keep this window open,
rem then open Alert App on the phone (USB cable plugged in).
cd /d "%~dp0..\..\app" || (pause & exit /b 1)
adb reverse tcp:8081 tcp:8081
call npx expo start --dev-client
pause
