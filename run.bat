@echo off
cd /d "%~dp0"
if not exist .env (echo Copy .env.example to .env and set your MySQL password first. & pause & exit /b 1)
set JAR=procure.jar
if not exist %JAR% set JAR=target\procure.jar
java -jar %JAR%
pause
