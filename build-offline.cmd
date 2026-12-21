@echo off
setlocal
cd /d "%~dp0"
if not exist ".npmtool\bin" mkdir ".npmtool\bin"
if not exist ".npmtool\bin\node.exe" copy /y "release\WordFlowAI\node.exe" ".npmtool\bin\node.exe" >nul
if not exist ".npmtool\bin\node.exe" exit /b 1
set "PATH=%CD%\.npmtool\bin;%CD%\node_modules\.bin;%PATH%"
set "npm_config_offline=true"
set "npm_config_cache=%CD%\.npmtool\cache"
node .npmtool\package\bin\npm-cli.js test || exit /b 1
node .npmtool\package\bin\npm-cli.js run build || exit /b 1
set "OUT=release\WordFlowAI"
set "NET=%WINDIR%\Microsoft.NET\Framework64\v4.0.30319"
for %%F in (.npmtool\bin\node.exe .npmtool\lib\net462\Microsoft.Web.WebView2.Core.dll .npmtool\lib\net462\Microsoft.Web.WebView2.WinForms.dll .npmtool\runtimes\win-x64\native\WebView2Loader.dll desktop\bridge.js desktop\package.json desktop\smoke.js) do copy /y "%%F" "%OUT%\" >nul || exit /b 1
xcopy /e /i /y frontend\dist "%OUT%\ui" >nul || exit /b 1
xcopy /e /i /y backend "%OUT%\backend" >nul || exit /b 1
"%NET%\csc.exe" /nologo /target:winexe /platform:x64 /codepage:65001 /win32icon:desktop\icon.ico "/out:%OUT%\WordFlow AI.exe" /r:System.Web.dll "/r:%NET%\WPF\System.Speech.dll" "/r:%OUT%\Microsoft.Web.WebView2.Core.dll" "/r:%OUT%\Microsoft.Web.WebView2.WinForms.dll" desktop\WordFlow.cs || exit /b 1
echo WordFlow AI build complete.
endlocal
