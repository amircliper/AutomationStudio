@echo off
cd /d "%~dp0"
where node >nul 2>nul
if %errorlevel%==0 (
  node tests\server.js
  exit /b
)
where py >nul 2>nul
if %errorlevel%==0 (
  py -m http.server 8765 --bind 127.0.0.1 --directory tests
  exit /b
)
where python >nul 2>nul
if %errorlevel%==0 (
  python -m http.server 8765 --bind 127.0.0.1 --directory tests
  exit /b
)
echo Install Node.js or Python to run the local test fixture.
pause
