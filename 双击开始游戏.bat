@echo off
chcp 65001 >nul
title 复古像素农场 · 2009 怀旧版
cd /d "%~dp0"
echo.
echo   正在启动《复古像素农场》本地服务...
echo   启动后会自动打开浏览器，关闭此窗口即可停止游戏服务。
echo.
start "" cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:5173/"
npm.cmd run dev
pause
