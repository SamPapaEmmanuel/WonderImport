@echo off
call "%~dp0..\dev.cmd" backend
exit /b %ERRORLEVEL%
