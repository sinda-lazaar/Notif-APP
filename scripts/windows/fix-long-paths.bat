@echo off
rem Run once per computer, before the first Android build on Windows.
rem 1) Turns on Windows long path support (needs administrator).
rem 2) Replaces the Android SDK's ninja.exe (CMake 3.22.1) with ninja 1.12.1 from the
rem    official ninja-build GitHub release. The old one is kept as ninja-old.exe.
rem 3) Removes earlier failed native build folders.
net session >nul 2>&1 || (powershell -NoProfile -Command "Start-Process -FilePath '%~f0' -Verb RunAs" & exit /b)
set "CM=%LOCALAPPDATA%\Android\Sdk\cmake\3.22.1\bin"
set "APP=%~dp0..\..\app"
reg add "HKLM\SYSTEM\CurrentControlSet\Control\FileSystem" /v LongPathsEnabled /t REG_DWORD /d 1 /f || (pause & exit /b 1)
if not exist "%CM%\ninja.exe" (echo %CM%\ninja.exe not found. Open Android Studio once so it installs the SDK and CMake 3.22.1, or run build-and-run.bat once first. & pause & exit /b 1)
cd /d "%TEMP%"
curl.exe -L -o ninja-win.zip https://github.com/ninja-build/ninja/releases/download/v1.12.1/ninja-win.zip || (pause & exit /b 1)
if exist ninja-new rmdir /s /q ninja-new
powershell -NoProfile -Command "Expand-Archive -Force ninja-win.zip ninja-new" || (pause & exit /b 1)
if not exist "%CM%\ninja-old.exe" copy /y "%CM%\ninja.exe" "%CM%\ninja-old.exe" >nul
copy /y ninja-new\ninja.exe "%CM%\ninja.exe" >nul || (pause & exit /b 1)
"%CM%\ninja.exe" --version
if exist "%APP%\android\app\.cxx" rmdir /s /q "%APP%\android\app\.cxx"
if exist "%APP%\android\app\build" rmdir /s /q "%APP%\android\app\build"
echo.
echo Done. Restart the computer, then run build-and-run.bat.
pause
