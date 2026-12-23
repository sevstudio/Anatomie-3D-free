@echo off
cd /d "%~dp0application"
if not exist node_modules call npm install --ignore-scripts
call npm run dev
pause
