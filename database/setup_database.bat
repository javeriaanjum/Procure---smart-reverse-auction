@echo off
rem Creates (or re-creates) the ProCure database. WARNING: deletes an existing "procure" database.
rem Needs the MySQL "bin" folder on your PATH. You will be asked for the root password once per step.
cd /d "%~dp0"
mysql -u root -p -e "DROP DATABASE IF EXISTS procure; CREATE DATABASE procure CHARACTER SET utf8mb4 COLLATE utf8mb4_0900_ai_ci" || goto :fail
for %%F in (V1__schema.sql V2__views.sql V3__seed.sql) do (
  echo Loading %%F
  mysql -u root -p --default-character-set=utf8mb4 procure < %%F || goto :fail
)
echo Done.
pause
exit /b 0
:fail
echo Setup failed. Read the error above.
pause
exit /b 1
