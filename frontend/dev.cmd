@echo off
call "%~dp0..\dev.cmd" frontend
exit /b %ERRORLEVEL%
