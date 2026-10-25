@echo off
setlocal

set "WONDERIMPORT_COMPONENT=%~1"
if not defined WONDERIMPORT_COMPONENT set "WONDERIMPORT_COMPONENT=frontend"
if /i "%WONDERIMPORT_COMPONENT%"=="frontend" goto component_ready
if /i "%WONDERIMPORT_COMPONENT%"=="backend" goto component_ready
echo Usage: dev.cmd [frontend^|backend]
exit /b 2

:component_ready
rem Find the per-user Node.js 22 installation even in terminals with an old PATH.
for /d %%D in ("%LOCALAPPDATA%\Programs\nodejs\node-v22.*-win-x64") do if exist "%%~fD\node.exe" if exist "%%~fD\npm.cmd" set "WONDERIMPORT_NODE_DIR=%%~fD"
if defined WONDERIMPORT_NODE_DIR set "PATH=%WONDERIMPORT_NODE_DIR%;%PATH%"

where.exe node.exe >nul 2>&1
if errorlevel 1 goto node_missing
where.exe npm.cmd >nul 2>&1
if errorlevel 1 goto node_missing

pushd "%~dp0%WONDERIMPORT_COMPONENT%"
if errorlevel 1 exit /b 1
call npm.cmd run dev
set "WONDERIMPORT_EXIT_CODE=%ERRORLEVEL%"
popd
exit /b %WONDERIMPORT_EXIT_CODE%

:node_missing
echo Node.js and npm could not be found. Install Node.js 22 and reopen your terminal.
exit /b 1
