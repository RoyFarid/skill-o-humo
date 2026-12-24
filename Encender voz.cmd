@echo off
cd /d "%~dp0"
if not exist node_modules call npm install || goto fin
call npm run voz
:fin
echo.
pause
