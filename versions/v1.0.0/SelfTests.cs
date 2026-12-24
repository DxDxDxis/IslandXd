using System;
using System.Collections.Generic;
using System.IO;
using System.Text;

namespace WinIsland
{
    internal static class SelfTests
    {
        private static readonly List<string> results = new List<string>();
        private static void Check(bool value, string description)
        { if (!value) throw new InvalidOperationException(description); results.Add("PASS: " + description); }
        private static Notice Parse(string xml)
        { return ToastParser.Parse(1, Encoding.UTF8.GetBytes(xml)); }
        internal static int Run(string output)
        {
            try
            {
                Notice n = Parse("<toast><visual><binding template='ToastGeneric'><text>测试 &amp; title</text><text>第一行</text><text>第二行 😀</text><text placement='attribution'>应用名</text></binding></visual><actions><action content='按钮'/></actions></toast>");
                Check(n != null && n.Title == "测试 & title" && n.Body == "第一行\n第二行 😀", "Chinese, emoji, XML entities and body lines; attribution/actions excluded");
                n = ToastParser.Parse(2, Encoding.Unicode.GetBytes("<toast><visual><binding template='ToastText01'><text>Unicode 通知</text></binding></visual></toast>"));
                Check(n != null && n.Title == "Unicode 通知" && n.Body == "", "UTF-16 legacy toast and title-only layout");
                n = ToastParser.Parse(3, Encoding.BigEndianUnicode.GetBytes("<toast><visual><binding><text>大端</text></binding></visual></toast>"));
                Check(n != null && n.Title == "大端", "UTF-16 big-endian payload");
                Check(Parse("<toast><visual><binding><text>  </text></binding></visual></toast>") == null, "Empty toast ignored");
                Check(Parse("<invalid") == null, "Malformed payload ignored");
                Check(Parse("<!DOCTYPE toast [<!ENTITY x SYSTEM 'file:///C:/Windows/win.ini'>]><toast><visual><binding><text>&x;</text></binding></visual></toast>") == null, "External XML entities rejected");
                Check(Parse("<tile><visual><binding><text>not toast</text></binding></visual></tile>") == null, "Non-toast payload ignored");
                n = Parse("<toast xmlns='urn:test'><visual><binding><text>命名空间</text><text>内容</text></binding></visual></toast>");
                Check(n != null && n.Body == "内容", "Namespaced payload supported");
                n = Parse("<toast><visual><binding><text>" + new string('长', 15000) + "</text></binding></visual></toast>");
                Check(n != null && n.Title.Length == 12000, "Oversized visible text bounded");
                var tracker = new NoticeTracker();
                var old = new Notice { Id = 1, Fingerprint = "1:old", Title = "old" };
                var fresh = new Notice { Id = 2, Fingerprint = "2:new", Title = "new" };
                Check(tracker.Accept(new[] { old }).Count == 0, "Startup history establishes baseline without replay");
                Check(tracker.Accept(new[] { old, fresh }).Count == 1, "New notification delivered once");
                Check(tracker.Accept(new[] { fresh, old }).Count == 0, "Repeat polls and changed ordering do not repeat notifications");
                Check(tracker.Accept(new[] { new Notice { Id = 2, Fingerprint = "2:updated", Title = "updated" } }).Count == 1, "Updated notification detected");
                tracker.Reset();
                Check(tracker.Accept(new[] { old, fresh }).Count == 0, "Unlock/resume baseline prevents replay");
                double previous = 0;
                for (int i = 0; i <= 1000; i++)
                {
                    double p = IslandWindow.Ease(i / 1000.0);
                    if (p < previous || p < 0 || p > 1) throw new InvalidOperationException("Animation is not bounded and monotonic");
                    previous = p;
                }
                Check(IslandWindow.Ease(0) == 0 && IslandWindow.Ease(1) == 1 && IslandWindow.Ease(0.5) > 0.8,
                    "Nonlinear spring easing is monotonic, bounded and reaches both endpoints");
                using (var db = new NotificationDatabase(NotificationDatabase.DefaultPath))
                {
                    Check(NotificationDatabase.Sqlite.IsReadOnly(db), "Live Windows notification database opened strictly read-only");
                    db.Read();
                    Check(true, "Live Windows 11 schema and payload query supported");
                }
                File.WriteAllLines(output, results.ToArray(), Encoding.UTF8);
                return 0;
            }
            catch (Exception ex)
            {
                results.Add("FAIL: " + ex.ToString());
                File.WriteAllLines(output, results.ToArray(), Encoding.UTF8);
                return 1;
            }
        }
    }
}
