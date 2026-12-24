# WinIsland

Windows 11 的轻量通知灵动岛。桌面上的 `WinIsland.exe` 双击即可运行，无需安装、无需管理员权限或下载运行库。

- 没有主窗口或控制台窗口，仅显示托盘图标和屏幕顶部的纯黑色药丸。
- 默认固定在主屏幕顶部中央，离顶部 8 个逻辑像素；药丸为 164 × 34，鼠标穿透，不可拖动。
- 新通知到达时向两侧及下方展开，显示白色粗体标题及正文；依据内容长度停留 6–12 秒，随后自动收回。
- 展开和收回采用非线性的阻尼曲线。静止时不持续执行动画。
- 连续通知会排队显示；过多时保留最近 8 条待显示通知。同一通知的更新可以直接刷新当前浮窗。
- 首次运行写入当前用户的开机登录启动项。右键托盘图标，点击“退出”，会结束进程并删除自启动项。下次手动打开会重新添加。
- 关机、注销和系统正常结束程序时保留自启动；重复双击不会出现多个进程。
- 锁屏、切换用户时隐藏内容；解锁及从睡眠恢复时不会补播历史通知。

## 通知范围

读取当前用户 Windows 通知中心中新增的标准 toast 通知，不修改或清除系统通知，不上传、保存通知正文。不进入 Windows 通知中心的应用内部消息、自绘弹窗，以及被系统或应用设置拦截而未写入通知中心的消息不在监听范围内。长文本在浮窗中自动换行，超出最大显示区域时截断。

为支持单个免安装 EXE、无授权向导的运行方式，本版本使用系统自带 `winsqlite3.dll`，以严格只读模式监听 Windows 的通知数据库，每 650 毫秒检查一次。已在本机 Windows 11 26200 验证；该数据库是 Windows 内部实现，未来系统版本更改结构时可能需要适配。新启动只建立历史基线，不展示旧通知。无法读取时托盘提示等待通知服务，并自动重试。

## 文件和自启动

请将 EXE 保留在固定位置。移动后重新运行一次即可更新启动路径。

自启动位置：`HKEY_CURRENT_USER\Software\Microsoft\Windows\CurrentVersion\Run` 的 `WinIsland` 值。

仅在发生错误时记录不包含通知内容的异常类型和错误码：`%LOCALAPPDATA%\WinIsland\diagnostics.log`，大小上限约 128 KB。

## 构建与验证

源码使用 Windows 自带的 .NET Framework 4.x / WPF，编译目标为 x64 GUI 程序。构建脚本自动生成并嵌入多尺寸托盘和 EXE 图标。

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .\build.ps1
.\artifacts\WinIsland.exe --self-test .\artifacts\self-test.txt
.\artifacts\WinIsland.exe --preview .\artifacts\preview
```

`--self-test` 验证通知解析、历史去重、非线性曲线及本机只读数据库兼容性，不添加自启动。`--preview` 演示模拟通知，导出透明背景 PNG 后自动关闭，也不添加自启动。正常使用直接运行 EXE，无需参数。
