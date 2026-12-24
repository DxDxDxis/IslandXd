# WinIsland 1.2.7alpha

Electron + TypeScript 重构分支，基于只读基线 `release/1.2.6alpha-c2-open-scene` 创建。

## 当前状态

已完成：
- Electron 无边框、透明、置顶、单实例窗口
- 托盘菜单与退出
- TypeScript 严格编译
- 预加载脚本与 contextIsolation IPC
- 基础待机/音乐岛 UI（无白色透明背景，待机小型顶部黑岛）、媒体按钮事件通道
- 版本号 `1.2.7alpha`

已建立但仍需接入真实 Windows API：
- SMTC 媒体会话与控制
- 真实进程音频回环与频谱
- LRCLIB/网易云/QCloudMusicApi 歌词链路
- Windows 通知与 QQ 辅助功能读取
- 设置页、DPI/多显示器、开机启动
- `.wimod` ZIP 清单读取、缓存解压、状态持久化和插件管理操作；开放场景 API 仍待迁移
- GSAP/Rive/WebGL/WebGPU 动画层

当前 Rust 原生进程已独立编译并由 Electron 通过 IPC 启动，但 SMTC、WASAPI、通知和 UIAutomation capability 仍为 false，不能视为 1.2.6c2 功能已等价迁移。完成每一项后需增加对应的自动检查和真实 Windows 验证。插件 DLL 位于独立 `plugins/*/built`，不会进入主程序构建。

## 开发

```powershell
npm install
npm run build
npm start
# 将一个包含 mod.json 和 entry DLL 的目录打包为单文件模组
node scripts/pack-wimod.js plugins/time-display/built plugins/time-display.wimod
```
