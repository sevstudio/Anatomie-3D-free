@echo off
cd /d "%~dp0mobile"
if not exist node_modules call npm install
echo.
echo Telephone et ordinateur sur le meme Wi-Fi. Android : scanner le code dans Expo Go.
echo iPhone : se connecter d abord au meme compte Expo ici (npx expo login) et dans Expo Go.
echo.
call npm start
pause
