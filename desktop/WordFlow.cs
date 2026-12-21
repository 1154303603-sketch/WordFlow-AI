using System;
using System.IO;
using System.Drawing;
using System.Diagnostics;
using System.Threading.Tasks;
using System.Collections.Generic;
using System.Windows.Forms;
using Microsoft.Web.WebView2.WinForms;
using Microsoft.Web.WebView2.Core;
using System.Speech.Synthesis;
using System.Linq;
using System.Runtime.InteropServices;
class WordFlow:Form{
 const string origin="https://wordflow.local/";
 string dir=AppDomain.CurrentDomain.BaseDirectory;
 string root=Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData),"WordFlow AI");
 bool test=Environment.GetCommandLineArgs().Contains("--wordflow-smoke");
 WebView2 web=new WebView2();
 Process worker;
 Dictionary<int,TaskCompletionSource<string[]>> jobs=new Dictionary<int,TaskCompletionSource<string[]>>();
 int seq;
 FormWindowState oldState;
 Rectangle oldBounds;
 [DllImport("user32.dll")] static extern bool SetProcessDpiAwarenessContext(IntPtr ctx);
 [STAThread] static void Main(){
 try{SetProcessDpiAwarenessContext(new IntPtr(-4));}catch{}
 Application.EnableVisualStyles(); Application.Run(new WordFlow());
 }
 public WordFlow(){
 Text="WordFlow AI";Icon=Icon.ExtractAssociatedIcon(Application.ExecutablePath);
 StartPosition=FormStartPosition.CenterScreen;
 MinimumSize=new Size(810,590);Size=new Size(1440,970);BackColor=Color.AliceBlue;
 web.Dock=DockStyle.Fill;Controls.Add(web);
 if(test){root=Path.Combine(Path.GetTempPath(),"WordFlow-"+Guid.NewGuid());ShowInTaskbar=false;Opacity=0;}
 FormClosed+=(s,e)=>{if(worker!=null)try{worker.StandardInput.Close();if(!worker.WaitForExit(900))worker.Kill();}catch{}};
 Shown+=Init;
 }
 async void Init(object sender,EventArgs args){
 try{
 Directory.CreateDirectory(Path.Combine(root,"audio"));
 var start=new ProcessStartInfo(Path.Combine(dir,"node.exe"),"bridge.js"){WorkingDirectory=dir,CreateNoWindow=true,UseShellExecute=false,RedirectStandardInput=true,RedirectStandardOutput=true};
 start.EnvironmentVariables["DATA_DIR"]=Path.Combine(root,"private");
 start.EnvironmentVariables["AUDIO_ROOT"]=root;
 start.EnvironmentVariables.Remove("DATABASE_URL");
 worker=Process.Start(start);
 worker.OutputDataReceived+=(s,e)=>{
 if(e.Data==null||IsDisposed)return;
 string[] f=e.Data.Split(' ');int id;
 if(f.Length==4&&int.TryParse(f[0],out id))BeginInvoke((Action)(()=>{if(jobs.ContainsKey(id))jobs[id].TrySetResult(f);}));
 };
 worker.BeginOutputReadLine();
 var env=await CoreWebView2Environment.CreateAsync(null,Path.Combine(root,"Profile"));
 await web.EnsureCoreWebView2Async(env);
 var core=web.CoreWebView2;
 
 core.Settings.AreDefaultContextMenusEnabled=false;core.Settings.AreDevToolsEnabled=test;
 core.NavigationStarting+=(s,e)=>{if(!e.Uri.StartsWith(origin))e.Cancel=true;};
 core.NewWindowRequested+=(s,e)=>e.Handled=true;
 core.PermissionRequested+=(s,e)=>{e.State=e.Uri.StartsWith(origin)&&e.PermissionKind==CoreWebView2PermissionKind.Microphone&&MessageBox.Show("允许使用麦克风跟读吗？","WordFlow AI",MessageBoxButtons.YesNo)==DialogResult.Yes?CoreWebView2PermissionState.Allow:CoreWebView2PermissionState.Deny;};
 core.ContainsFullScreenElementChanged+=(s,e)=>{
 if(core.ContainsFullScreenElement){oldState=WindowState;oldBounds=Bounds;var screen=Screen.FromControl(this);WindowState=FormWindowState.Normal;FormBorderStyle=FormBorderStyle.None;Bounds=screen.Bounds;}
 else{FormBorderStyle=FormBorderStyle.Sizable;Bounds=oldBounds;WindowState=oldState;}};
 foreach(var filter in new[]{"*"})
 core.AddWebResourceRequestedFilter(origin+filter,CoreWebView2WebResourceContext.All);
 core.WebResourceRequested+=Request;
 core.WebMessageReceived+=(s,e)=>{if(e.Source.StartsWith(origin)&&e.TryGetWebMessageAsString()=="audio")Process.Start("explorer.exe","\""+Path.Combine(root,"audio")+"\"");};
 if(test)core.NavigationCompleted+=Smoke;
 core.Navigate(origin+"index.html");
 }catch(Exception ex){Fail(ex.ToString());}
 }
 void Fail(string error){if(test)File.WriteAllText(Path.Combine(dir,"test-error.txt"),error);else MessageBox.Show(error+"\n请检查 Microsoft Edge WebView2 运行时及程序文件。","WordFlow AI");Environment.ExitCode=1;Close();}
 async void Request(object sender,CoreWebView2WebResourceRequestedEventArgs e){
 var d=e.GetDeferral();int id=++seq;
 try{
 var u=new Uri(e.Request.Uri);
 byte[] bytes; string mime;int code=200;
 if(u.AbsolutePath=="/voice"){
 var q=System.Web.HttpUtility.ParseQueryString(u.Query);
 string text=q["text"],lang=q["lang"];
 if(String.IsNullOrEmpty(text)||text.Length>1000)throw new Exception();
 bytes=await Task.Run(()=>Voice(text,lang));mime="audio/wav";
 }else{
 string b="";
 if(e.Request.Content!=null)using(var m=new MemoryStream()){e.Request.Content.CopyTo(m);b=Convert.ToBase64String(m.ToArray());}
 var job=new TaskCompletionSource<string[]>();jobs[id]=job;
 if(worker.HasExited)throw new Exception();
 worker.StandardInput.WriteLine(id+" "+e.Request.Method+" "+u.PathAndQuery+" "+b);
 if(await Task.WhenAny(job.Task,Task.Delay(310000))!=job.Task)throw new TimeoutException();
 var f=await job.Task;code=int.Parse(f[1]);mime=f[2];bytes=Convert.FromBase64String(f[3]);
 }
 e.Response=web.CoreWebView2.Environment.CreateWebResourceResponse(new MemoryStream(bytes),code,code==200?"OK":"Error","Content-Type: "+mime+"\r\nContent-Length: "+bytes.Length+"\r\nCache-Control: no-store");
 }catch(Exception err){if(test)File.AppendAllText(Path.Combine(dir,"trace.txt"),err.ToString());if(!IsDisposed)e.Response=web.CoreWebView2.Environment.CreateWebResourceResponse(null,503,"Unavailable","");}
 finally{jobs.Remove(id);d.Complete();}
 }
 static byte[] Voice(string text,string lang){
 using(var synth=new SpeechSynthesizer())using(var stream=new MemoryStream()){
 var voice=synth.GetInstalledVoices().Where(v=>v.Enabled&&v.VoiceInfo.Culture.Name.StartsWith(lang.Substring(0,2))).OrderByDescending(v=>v.VoiceInfo.Culture.Name==lang).First();
 synth.SelectVoice(voice.VoiceInfo.Name);synth.SetOutputToWaveStream(stream);synth.Speak(text);synth.SetOutputToNull();return stream.ToArray();}
 }
 async void Smoke(object sender,CoreWebView2NavigationCompletedEventArgs e){
 try{
 await Task.Delay(1500);var c=web.CoreWebView2;
 using(var file=File.Create(Path.Combine(dir,"desktop.png")))await c.CapturePreviewAsync(CoreWebView2CapturePreviewImageFormat.Png,file);
 await c.ExecuteScriptAsync(File.ReadAllText(Path.Combine(dir,"smoke.js")));
 for(int i=0;i<100;i++){await Task.Delay(200);string r=await c.ExecuteScriptAsync("window.result");
 if(r!="null"){File.WriteAllText(Path.Combine(dir,"result.json"),r);if(r.Contains("\"error\""))Environment.ExitCode=1;Close();return;}}
 Fail("Timeout: "+await c.ExecuteScriptAsync("document.body.innerText"));
 }catch(Exception ex){Fail(ex.ToString());}
 }
}



