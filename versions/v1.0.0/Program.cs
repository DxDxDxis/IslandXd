using System;
using System.Diagnostics;
using System.Drawing;
using System.IO;
using System.Reflection;
using System.Threading;
using System.Windows;
using System.Windows.Threading;
using Microsoft.Win32;
using Forms = System.Windows.Forms;

[assembly: AssemblyTitle("WinIsland")]
[assembly: AssemblyDescription("Windows 通知灵动岛")]
[assembly: AssemblyCompany("WinIsland")]
[assembly: AssemblyProduct("WinIsland")]
[assembly: AssemblyVersion("1.0.0.0")]
[assembly: AssemblyFileVersion("1.0.0.0")]

namespace WinIsland
{
    internal static class Log
    {
        private static readonly object Gate = new object();
        internal static void Error(string context, Exception ex)
        {
            try
            {
                lock (Gate)
                {
                    string dir = Path.Combine(Environment.GetFolderPath(Environment.SpecialFolder.LocalApplicationData), "WinIsland");
                    Directory.CreateDirectory(dir);
                    string path = Path.Combine(dir, "diagnostics.log");
                    if (File.Exists(path) && new FileInfo(path).Length > 128 * 1024) File.Delete(path);
                    File.AppendAllText(path, DateTime.Now.ToString("s") + " " + context + " " + ex.GetType().Name +
                        " 0x" + ex.HResult.ToString("X8") + Environment.NewLine);
                }
            }
            catch { }
        }
    }

    internal static class AutoStart
    {
        internal const string Key = @"Software\Microsoft\Windows\CurrentVersion\Run";
        internal static void Register()
        {
            string exe = Process.GetCurrentProcess().MainModule.FileName;
            using (RegistryKey key = Registry.CurrentUser.CreateSubKey(Key))
                key.SetValue("WinIsland", "\"" + exe + "\"", RegistryValueKind.String);
        }
        internal static void Remove()
        {
            using (RegistryKey key = Registry.CurrentUser.OpenSubKey(Key, true))
                if (key != null) key.DeleteValue("WinIsland", false);
        }
    }

    internal sealed class IslandApp : Application
    {
        private IslandWindow island;
        private Forms.NotifyIcon tray;
        private Forms.ContextMenuStrip menu;
        private Icon icon;
        private NotificationPump pump;
        private bool exiting;
        private readonly string previewDirectory, verifyDirectory;
        private DispatcherTimer previewTimer, verificationTimer;
        private int previewStage;

        internal IslandApp(string previewDirectory, string verifyDirectory)
        {
            this.previewDirectory = previewDirectory; this.verifyDirectory = verifyDirectory;
            ShutdownMode = ShutdownMode.OnExplicitShutdown;
            DispatcherUnhandledException += delegate(object sender, DispatcherUnhandledExceptionEventArgs e)
            { Log.Error("UI", e.Exception); e.Handled = true; Quit(false); };
        }
        protected override void OnStartup(StartupEventArgs e)
        {
            base.OnStartup(e);
            // NotifyIcon must use WPF's dispatcher; installing the WinForms context
            // can deadlock mixed-framework teardown during a tray menu callback.
            Forms.WindowsFormsSynchronizationContext.AutoInstall = false;
            if (previewDirectory == null)
            {
                try { AutoStart.Register(); } catch (Exception ex) { Log.Error("Startup registration", ex); }
            }
            Native.SetCurrentProcessExplicitAppUserModelID("WinIsland.Desktop");
            using (Stream resource = Assembly.GetExecutingAssembly().GetManifestResourceStream("WinIsland.ico"))
                icon = new Icon(resource);
            menu = new Forms.ContextMenuStrip { ShowImageMargin = false };
            menu.Items.Add("退出", null, delegate { Post(delegate { Quit(true); }); });
            tray = new Forms.NotifyIcon { Text = "WinIsland", Icon = icon, ContextMenuStrip = menu, Visible = true };
            island = new IslandWindow(); MainWindow = island;
            island.SessionPaused = Pause;
            island.PowerPaused = Pause;
            island.Show();
            if (previewDirectory == null)
                pump = new NotificationPump(n => Post(delegate { if (!exiting) island.Enqueue(n); }),
                    healthy => Post(delegate { if (!exiting) tray.Text = healthy ? "WinIsland" : "WinIsland · 正在等待 Windows 通知服务"; }));
            if (previewDirectory != null) StartPreview();
            if (verifyDirectory != null) StartVerification();
        }

        private void Post(Action action)
        { if (!exiting && !Dispatcher.HasShutdownStarted) Dispatcher.BeginInvoke(action); }
        private void Pause(bool value)
        {
            if (pump != null) pump.Pause(value);
            island.Suspend(value);
        }
        protected override void OnSessionEnding(SessionEndingCancelEventArgs e)
        { Quit(false); base.OnSessionEnding(e); }
        internal void Quit(bool removeStartup)
        {
            if (exiting) return;
            if (removeStartup && previewDirectory == null)
            {
                try { AutoStart.Remove(); }
                catch (Exception ex)
                {
                    Log.Error("Startup removal", ex);
                    tray.ShowBalloonTip(6000, "WinIsland", "无法移除开机启动项，请在任务管理器的启动应用中禁用 WinIsland。", Forms.ToolTipIcon.Warning);
                }
            }
            exiting = true;
            if (pump != null) pump.Dispose();
            if (previewTimer != null) previewTimer.Stop();
            if (verificationTimer != null) verificationTimer.Stop();
            if (tray != null) { tray.Visible = false; tray.Dispose(); }
            if (menu != null) menu.Dispose();
            if (icon != null) icon.Dispose();
            if (island != null) island.Close();
            if (verifyDirectory != null && removeStartup)
            {
                using (var key = Registry.CurrentUser.OpenSubKey(AutoStart.Key))
                    File.WriteAllText(Path.Combine(verifyDirectory, "exit-result.txt"), key == null || key.GetValue("WinIsland") == null ? "PASS: tray exit removed startup and disposed UI" : "FAIL: startup remains");
            }
            Shutdown();
        }
        private void StartPreview()
        {
            Directory.CreateDirectory(previewDirectory);
            previewTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
            previewTimer.Tick += delegate
            {
                previewStage++;
                if (previewStage == 1)
                {
                    island.SavePreview(Path.Combine(previewDirectory, "idle.png"));
                    island.Enqueue(new Notice { Id = -1, Title = "WinIsland 已准备就绪", Body = "收到新的通知时，灵动岛会平滑展开。\n标题与内容在这里呈现，片刻后自动收回。" });
                }
                if (previewStage == 3) island.SavePreview(Path.Combine(previewDirectory, "expanded.png"));
                if (previewStage >= 11)
                {
                    File.WriteAllText(Path.Combine(previewDirectory, "preview-result.txt"), island.IsIdle ? "PASS: expanded and returned to idle" : "FAIL: did not collapse");
                    Quit(false);
                }
            };
            previewTimer.Start();
        }
        private void StartVerification()
        {
            Directory.CreateDirectory(verifyDirectory);
            island.NoticeDisplayed = delegate(Notice n)
            {
                // Only synthetic diagnostics are recorded; never save the user's notification text.
                if (n.Title == "WinIsland 集成测试")
                {
                    File.WriteAllText(Path.Combine(verifyDirectory, "notification-received.txt"), "PASS: Windows toast title/body received; body=" + (n.Body == "这是一条用于验证灵动岛的 Windows 系统通知。"));
                    var capture = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
                    capture.Tick += delegate { capture.Stop(); island.SavePreview(Path.Combine(verifyDirectory, "system-toast.png")); };
                    capture.Start();
                }
            };
            verificationTimer = new DispatcherTimer { Interval = TimeSpan.FromSeconds(1) };
            verificationTimer.Tick += delegate
            {
                if (File.Exists(Path.Combine(verifyDirectory, "exit.request")))
                {
                    menu.Items[0].PerformClick();
                }
            };
            verificationTimer.Start();
            File.WriteAllText(Path.Combine(verifyDirectory, "ready.txt"), Process.GetCurrentProcess().Id.ToString());
        }
    }

    internal static class Program
    {
        [STAThread]
        private static int Main(string[] args)
        {
            if (args.Length == 2 && args[0] == "--self-test") return SelfTests.Run(args[1]);
            string preview = args.Length == 2 && args[0] == "--preview" ? Path.GetFullPath(args[1]) : null;
            string verify = args.Length == 2 && args[0] == "--verify" ? Path.GetFullPath(args[1]) : null;
            bool created;
            using (var mutex = new Mutex(true, "Local\\WinIsland.Desktop.Singleton", out created))
            {
                if (!created) return 0;
                try { new IslandApp(preview, verify).Run(); return 0; }
                catch (Exception ex) { Log.Error("Startup", ex); return 1; }
                finally { mutex.ReleaseMutex(); }
            }
        }
    }
}
