@echo off
echo === Starting Backend Server Test ===
cd /d "C:\Users\LENOVO\OneDrive\Desktop\AIDevFinal"
node server/index.js > server_output.log 2>&1 &
echo Server PID: %ERRORLEVEL%
timeout /t 6 /nobreak > nul
echo === Server Output ===
type server_output.log
echo === End ===
