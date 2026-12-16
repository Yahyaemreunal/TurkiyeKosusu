@echo off
title Turkiye Kosusu - 3D Web Prototipi
echo Yerel oyun sunucusu baslatiliyor: http://127.0.0.1:8123
start "" "http://127.0.0.1:8123"
powershell -NoProfile -ExecutionPolicy Bypass -File "%~dp0serve.ps1" -Port 8123
pause
