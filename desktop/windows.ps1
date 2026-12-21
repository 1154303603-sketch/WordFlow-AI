$ErrorActionPreference='Stop'
Set-Location (Split-Path $PSScriptRoot)
$dir='release/WordFlowAI'
New-Item -ItemType Directory -Force $dir,"$dir/backend","$dir/ui"|Out-Null
Copy-Item (Get-Command node).Source "$dir/node.exe" -Force
Copy-Item .npmtool/node-license.txt,.npmtool/LICENSE.txt,.npmtool/NOTICE.txt,.npmtool/lib/net462/Microsoft.Web.WebView2.Core.dll,.npmtool/lib/net462/Microsoft.Web.WebView2.WinForms.dll,.npmtool/runtimes/win-x64/native/WebView2Loader.dll,desktop/bridge.js,desktop/package.json,desktop/smoke.js $dir -Force
Copy-Item frontend/dist/* "$dir/ui" -Recurse -Force
Copy-Item backend/*.js,backend/schema.sql "$dir/backend" -Force
if(Test-Path README.md){Copy-Item README.md "$dir/使用说明.txt" -Force}
$net="$env:WINDIR/Microsoft.NET/Framework64/v4.0.30319"
& "$net/csc.exe" /nologo /target:winexe /platform:x64 /codepage:65001 /win32icon:desktop\icon.ico "/out:$dir/WordFlow AI.exe" /r:System.Web.dll "/r:$net/WPF/System.Speech.dll" "/r:$dir/Microsoft.Web.WebView2.Core.dll" "/r:$dir/Microsoft.Web.WebView2.WinForms.dll" desktop\WordFlow.cs
if($LASTEXITCODE){throw 'Build failed'}



