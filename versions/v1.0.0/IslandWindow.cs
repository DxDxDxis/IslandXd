using System;
using System.Collections.Generic;
using System.Diagnostics;
using System.IO;
using System.Runtime.InteropServices;
using System.Windows;
using System.Windows.Controls;
using System.Windows.Interop;
using System.Windows.Media;
using System.Windows.Media.Imaging;
using System.Windows.Threading;

namespace WinIsland
{
    internal sealed class IslandWindow : Window
    {
        internal const double IdleWidth = 164, IdleHeight = 34;
        private readonly Border island;
        private readonly StackPanel content;
        private readonly TextBlock title, body;
        private readonly RectangleGeometry clip = new RectangleGeometry();
        private readonly Queue<Notice> pending = new Queue<Notice>();
        private readonly DispatcherTimer dismiss;
        private readonly Stopwatch animation = new Stopwatch();
        private double expandedWidth = 500, hostHeight = 320;
        private double fromWidth, fromHeight, fromRadius, fromOpacity;
        private double toWidth, toHeight, toRadius, toOpacity, duration;
        private bool animating, suspended;
        private Notice current;
        private IntPtr handle;
        internal Action<Notice> NoticeDisplayed;
        internal Action<bool> SessionPaused;
        internal Action<bool> PowerPaused;

        internal IslandWindow()
        {
            Title = "WinIsland";
            WindowStyle = WindowStyle.None;
            ResizeMode = ResizeMode.NoResize;
            AllowsTransparency = true;
            Background = Brushes.Transparent;
            ShowInTaskbar = false;
            ShowActivated = false;
            Focusable = false;
            Topmost = true;
            Width = 560; Height = hostHeight;
            UseLayoutRounding = true;
            SnapsToDevicePixels = true;
            var root = new Grid { IsHitTestVisible = false };
            island = new Border { Background = Brushes.Black, Width = IdleWidth, Height = IdleHeight,
                CornerRadius = new CornerRadius(17), HorizontalAlignment = HorizontalAlignment.Center,
                VerticalAlignment = VerticalAlignment.Top, Clip = clip };
            var canvas = new Canvas();
            content = new StackPanel { Width = expandedWidth - 48, Opacity = 0 };
            Canvas.SetLeft(content, 24); Canvas.SetTop(content, 21);
            title = new TextBlock { Foreground = Brushes.White, FontFamily = new FontFamily("Segoe UI, Microsoft YaHei UI"),
                FontSize = 16, FontWeight = FontWeights.Bold, TextWrapping = TextWrapping.Wrap,
                TextTrimming = TextTrimming.CharacterEllipsis, MaxHeight = 48, LineHeight = 24 };
            body = new TextBlock { Foreground = new SolidColorBrush(Color.FromRgb(223, 223, 228)),
                FontFamily = new FontFamily("Segoe UI, Microsoft YaHei UI"), FontSize = 14,
                TextWrapping = TextWrapping.Wrap, TextTrimming = TextTrimming.CharacterEllipsis,
                LineHeight = 22, MaxHeight = 176, Margin = new Thickness(0, 8, 0, 0) };
            content.Children.Add(title); content.Children.Add(body);
            canvas.Children.Add(content); island.Child = canvas; root.Children.Add(island); Content = root;
            dismiss = new DispatcherTimer { Interval = TimeSpan.FromSeconds(7) };
            dismiss.Tick += delegate { dismiss.Stop(); FinishNotice(); };
            SourceInitialized += delegate
            {
                handle = new WindowInteropHelper(this).Handle;
                Native.SetWindowLong(handle, Native.GwlExStyle, Native.GetWindowLong(handle, Native.GwlExStyle) |
                    Native.ToolWindow | Native.NoActivate | Native.Transparent);
                HwndSource.FromHwnd(handle).AddHook(WindowMessage);
                Native.WTSRegisterSessionNotification(handle, 0);
                PositionOnPrimary(); UpdateClip();
            };
            Closed += delegate { Native.WTSUnRegisterSessionNotification(handle); dismiss.Stop(); StopAnimation(); };
        }

        private IntPtr WindowMessage(IntPtr hwnd, int msg, IntPtr wp, IntPtr lp, ref bool handled)
        {
            if (msg == Native.WmMouseActivate) { handled = true; return new IntPtr(3); }
            if (msg == Native.WmNcHitTest) { handled = true; return new IntPtr(-1); }
            if (msg == Native.WmDpiChanged) Dispatcher.BeginInvoke(new Action(PositionOnPrimary));
            if (msg == 0x007E || msg == 0x001A) Dispatcher.BeginInvoke(new Action(PositionOnPrimary));
            if (msg == 0x02B1)
            {
                int reason = wp.ToInt32();
                if ((reason == 2 || reason == 4 || reason == 6 || reason == 7) && SessionPaused != null) SessionPaused(true);
                if ((reason == 1 || reason == 3 || reason == 8) && SessionPaused != null) SessionPaused(false);
            }
            if (msg == 0x0218 && PowerPaused != null)
            {
                int reason = wp.ToInt32();
                if (reason == 4) PowerPaused(true);
                if (reason == 7 || reason == 18) PowerPaused(false);
            }
            return IntPtr.Zero;
        }

        internal void PositionOnPrimary()
        {
            if (handle == IntPtr.Zero) return;
            IntPtr monitor = Native.MonitorFromPoint(new Native.Point(), 1);
            var info = new Native.MonitorInfo { Size = Marshal.SizeOf(typeof(Native.MonitorInfo)) };
            if (!Native.GetMonitorInfo(monitor, ref info)) return;
            uint dx = 96, dy = 96;
            try { Native.GetDpiForMonitor(monitor, 0, out dx, out dy); } catch (DllNotFoundException) { }
            double scale = dx / 96.0;
            double available = (info.Monitor.Right - info.Monitor.Left) / scale;
            expandedWidth = Math.Max(200, Math.Min(500, available - 32));
            Width = Math.Min(560, available);
            hostHeight = Math.Min(320, (info.Monitor.Bottom - info.Monitor.Top) / scale - 16);
            Height = hostHeight;
            content.Width = expandedWidth - 48;
            body.MaxHeight = Math.Max(44, Math.Min(176, hostHeight - 110));
            int pixelsWide = (int)Math.Round(Width * scale);
            int pixelsHigh = (int)Math.Ceiling(Height * scale);
            int x = info.Monitor.Left + ((info.Monitor.Right - info.Monitor.Left) - pixelsWide) / 2;
            int y = info.Monitor.Top + (int)Math.Round(8 * scale);
            Native.SetWindowPos(handle, new IntPtr(-1), x, y, pixelsWide, pixelsHigh, 0x0010 | 0x0040);
            if (current != null) SetNotice(current);
        }

        internal void Enqueue(Notice notice)
        {
            if (suspended) return;
            if (current == null) { SetNotice(notice); return; }
            if (current.Id == notice.Id) { SetNotice(notice); return; }
            if (pending.Count >= 8) pending.Dequeue();
            pending.Enqueue(notice);
            if (dismiss.Interval.TotalSeconds > 5)
            { dismiss.Stop(); dismiss.Interval = TimeSpan.FromSeconds(5); dismiss.Start(); }
        }

        private void SetNotice(Notice notice)
        {
            current = notice;
            title.Text = notice.Title;
            body.Text = notice.Body ?? "";
            body.Visibility = string.IsNullOrWhiteSpace(body.Text) ? Visibility.Collapsed : Visibility.Visible;
            content.Measure(new Size(content.Width, double.PositiveInfinity));
            double targetHeight = Math.Max(94, Math.Min(hostHeight, content.DesiredSize.Height + 42));
            Animate(expandedWidth, targetHeight, 28, 1, 0.52);
            dismiss.Stop();
            int length = title.Text.Length + body.Text.Length;
            dismiss.Interval = TimeSpan.FromSeconds(pending.Count > 0 ? 5 : Math.Max(6, Math.Min(12, 5 + length / 28.0)));
            dismiss.Start();
            if (NoticeDisplayed != null) NoticeDisplayed(notice);
        }

        private void FinishNotice()
        {
            if (pending.Count > 0) { SetNotice(pending.Dequeue()); return; }
            current = null;
            Animate(IdleWidth, IdleHeight, 17, 0, 0.46);
        }

        internal void Suspend(bool value)
        {
            suspended = value;
            dismiss.Stop(); pending.Clear(); current = null; StopAnimation();
            island.Width = IdleWidth; island.Height = IdleHeight;
            island.CornerRadius = new CornerRadius(17); content.Opacity = 0; UpdateClip();
            if (value) Hide(); else { Show(); PositionOnPrimary(); }
        }

        // Exponential spring response normalized to finish exactly at the target.
        // Keeping all dimensions on the same clock preserves the centered silhouette.
        internal static double Ease(double progress)
        {
            if (progress <= 0) return 0;
            if (progress >= 1) return 1;
            return (1 - (1 + 9 * progress) * Math.Exp(-9 * progress)) / (1 - 10 * Math.Exp(-9));
        }
        private void Animate(double width, double height, double radius, double opacity, double seconds)
        {
            fromWidth = island.Width; fromHeight = island.Height;
            fromRadius = island.CornerRadius.TopLeft; fromOpacity = content.Opacity;
            toWidth = width; toHeight = height; toRadius = radius; toOpacity = opacity; duration = seconds;
            animation.Restart();
            if (!animating) { animating = true; CompositionTarget.Rendering += RenderFrame; }
        }
        private void RenderFrame(object sender, EventArgs args)
        {
            double t = Math.Min(1, animation.Elapsed.TotalSeconds / duration), p = Ease(t);
            island.Width = Lerp(fromWidth, toWidth, p);
            island.Height = Lerp(fromHeight, toHeight, p);
            island.CornerRadius = new CornerRadius(Lerp(fromRadius, toRadius, p));
            double textProgress = toOpacity > fromOpacity ? Ease(Math.Max(0, (t - 0.16) / 0.84)) : Ease(Math.Min(1, t * 2));
            content.Opacity = Lerp(fromOpacity, toOpacity, textProgress);
            UpdateClip();
            if (t >= 1) { StopAnimation(); if (current == null) { title.Text = ""; body.Text = ""; } }
        }
        private static double Lerp(double a, double b, double p) { return a + (b - a) * p; }
        private void UpdateClip()
        {
            clip.Rect = new Rect(0, 0, island.Width, island.Height);
            clip.RadiusX = clip.RadiusY = island.CornerRadius.TopLeft;
        }
        private void StopAnimation()
        { if (animating) { CompositionTarget.Rendering -= RenderFrame; animating = false; } animation.Stop(); }

        internal void SavePreview(string path)
        {
            UpdateLayout();
            var bitmap = new RenderTargetBitmap((int)Math.Ceiling(Width), (int)Math.Ceiling(Height), 96, 96, PixelFormats.Pbgra32);
            bitmap.Render((Visual)Content);
            var png = new PngBitmapEncoder(); png.Frames.Add(BitmapFrame.Create(bitmap));
            using (var stream = File.Create(path)) png.Save(stream);
        }
        internal bool IsIdle { get { return current == null && !animating && Math.Abs(island.Width - IdleWidth) < 0.1; } }
    }
}
