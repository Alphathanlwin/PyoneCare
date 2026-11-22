@echo off
setlocal
set "ROOT=%~dp0"
set "PY=%ROOT%backend\.venv\Scripts\python.exe"

if not exist "%PY%" (
  echo Backend venv not found: %ROOT%backend\.venv
  echo Create it first, then re-run dev.bat.
  exit /b 1
)

echo Starting backend on http://localhost:8000 ...
start "OHAS backend" /D "%ROOT%backend" "%PY%" -m uvicorn main:app --host 0.0.0.0 --port 8000

echo Starting frontend on http://localhost:5173 ...
cd /D "%ROOT%frontend"
call npm run dev

echo Frontend stopped. Shutting down backend...
taskkill /FI "WINDOWTITLE eq OHAS backend*" /T /F >nul 2>&1
endlocal
