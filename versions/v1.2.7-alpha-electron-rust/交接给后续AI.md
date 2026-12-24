# WinIsland 1.2.7alpha 迁移交接文档

## 0. 交接目标

本项目的目标是把只读基线 `E:\aaAAx项目\WinIsland-社区版-大更新\release\1.2.6alpha-c2-open-scene` 重构为 TypeScript/Electron + Rust 架构，同时保持用户看到的灵动岛、设置、媒体控制、歌词、通知、插件和动画行为。

完成标准不是“能启动”或“有相似截图”，而是每个原版功能都有真实实现、真实输入、真实输出和回归证据。任何返回固定空数组、固定成功值或示意文本的代码都不能标记为完成。

原基线是只读资料，禁止修改、覆盖、删除或在其中生成构建文件。所有修改只能发生在本目录及其子目录。

## 1. 当前目录和架构

```text
底层重构2/
├─ src/                         Electron 主进程、预加载和渲染进程 TypeScript
├─ dist/                        TypeScript 编译产物
├─ native/winisland-native/     Rust 原生能力进程源码
├─ native/plugins/              Rust 插件源码；不编译进主程序
├─ native-runtime/              主程序运行时需要的 Rust EXE
├─ plugins/<id>/built/          独立插件 DLL 和 mod.json
├─ assets/WinIsland.ico         主程序图标
├─ dist-release/                Electron Builder 产物
├─ docs/                        分模块文档和迁移对照表
└─ tools/rust/                  本项目专用 Rust 工具链
```

Electron 主进程负责窗口、托盘、单实例、IPC 和 Rust 子进程生命周期。渲染进程负责 HTML/CSS、场景、设置页面和动画。Rust 进程通过 stdin/stdout 的 JSON 行协议提供 Windows 原生能力。插件 DLL 只在运行时由 Rust 加载器发现，不进入 Electron 的 `files` 和主程序静态链接。

## 2. 当前已经完成的工作

### 2.1 环境

- Node.js `v24.19.0`
- npm `11.17.0`
- Rust `1.98.1`
- Rust 工具链安装在 `tools/rust`，没有写入原始 1.2.6c2 目录。
- Electron `32.3.3`，electron-builder `26.15.3`。

### 2.2 Electron 基础层

- 透明、无边框、置顶、跳过任务栏窗口。
- 单实例锁和二次启动唤醒。
- 托盘菜单：设置、退出。
- `contextIsolation:true`、`nodeIntegration:false`。
- Rust 原生进程启动、JSON IPC、退出清理。
- 静态 `index.html` 已加入编译复制步骤，不再出现编译后页面文件缺失。
- `ffmpeg.dll` 等 Electron 运行时文件由 Builder 正常放入发布目录。

### 2.3 SMTC

Rust 已使用 Windows Media Control API 读取当前 SMTC 会话，并可返回标题、艺术家、播放状态、位置和时长字段；上一首、下一首、播放/暂停调用已接入。

本机实际 IPC 观察曾读到：歌曲“如果当时”、歌手“许嵩”。这证明当前 SMTC 路径不是固定假数据，但事件订阅、能力回读、播放器切换和完整错误回归仍未完成。

### 2.4 Rust 插件加载

`native/winisland-native` 已使用 `libloading` 加载 DLL 并校验 `WinIsland_ModAbi()`。示例插件 `plugins/time-display/built/time-display.dll` 成功加载，ABI 值为 `0x00010002`。

这只是 ABI 入口验证，不代表旧版完整 `WinIslandHostApi`、生命周期、资源登记、场景 API、依赖图和回滚已经移植。

### 2.5 设置页面

当前设置页是真实 HTML 页面，主进程通过 `app.getPath("userData")` 保存 `settings.json`。已实现字段：

- `resident`
- `hideNative`
- `seconds`
- `fps`
- `topArcScale`

设置窗口进入时调整高度，返回灵动岛时恢复窗口高度。当前字段数量远少于 1.2.6c2，不能宣称设置系统等价完成。

### 2.6 构建和运行验证

以下检查已通过：

```powershell
npm run check
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR='https://npmmirror.com/mirrors/electron-builder-binaries/'
npx electron-builder --win portable --publish never
```

Portable 文件：`dist-release/WinIsland-1.2.7alpha.exe`。已启动运行约 4–5 秒并确认进程存活。解包目录中已确认存在 `ffmpeg.dll`、`resources/native-runtime/winisland-native.exe` 和 `resources/WinIsland.ico`。插件 DLL 未出现在主程序发布目录中。

## 3. 仍然必须完成的工作

下面是后续 AI 必须逐项完成的顺序。每项都要修改代码、增加检查、运行真实测试并更新 `docs/功能迁移对照表.md`。

### 第 1 项：SMTC 完整化

当前已有基础读取和命令。还要补：

1. 会话变化事件订阅，而不是只靠 500ms 轮询。
2. 能力查询和命令回读确认。
3. 当前会话切换、无会话、播放器退出、暂停和恢复测试。
4. 与原版 `Music` 状态字段对齐：控制能力、播放模式、封面、时间轴原因。
5. 不能对没有提供时间轴的播放器估造进度。

完成条件：真实 SMTC 播放器上可读取和控制，并且 UI 显示状态与回读状态一致。

### 第 2 项：WASAPI 音频回环

在 Rust 中实现 Windows 进程回环或系统支持的会话回环；优先使用 Windows 11/Build 20348+ 的进程回环接口。输出必须通过 IPC 传递 12 根峰值或 RMS 数据，并处理静音、进程退出、采集失败和设备切换。

禁止用随机值或周期动画模拟音频。若系统不支持进程回环，必须按原版规则降级并显示真实不可用状态。

完成条件：播放真实音频时 12 根竖条随音频变化；静音或采集失败时保持基线；采集线程不阻塞 UI。

### 第 3 项：歌词

迁移原版的歌曲识别、LRCLIB、网易云、QCloudMusicApi、本地导入、缓存、取消旧请求、重试和严格匹配逻辑。网络请求放入 worker；每个请求必须关联歌曲 key；旧歌曲响应必须丢弃。

匹配必须检查歌名、全部歌手、版本标记、专辑和时长；不能直接使用搜索结果第一项。没有真实播放位置时只能显示静态歌词并说明原因。

完成条件：模拟回归覆盖 LRC/YRC、纯文本、429/503、取消旧歌曲、缓存和不匹配拒绝；真实网易云和 LRCLIB 各完成一次观察。

### 第 4 项：Windows 通知

Rust 只读访问 Windows 通知数据，保留启动基线、去重、同事件合并、FIFO、最大事件数和通知收回。数据库路径、表结构和权限必须探测，缺失时返回明确能力状态。

完成条件：真实通知可以接收、去重、显示、收回；数据库不可用时主程序仍正常运行。

### 第 5 项：QQ 通知

使用公开 UIAutomation/IAccessible 接口读取 QQ 暴露的未读摘要和辅助功能消息。不能注入 QQ、修改 QQ 文件、读取凭据或解密协议。要记录来源、去重限制和不可见会话限制。

完成条件：真实 QQ 消息至少验证一条完整展示和收回；快速连续消息、QQ 最小化和不可访问节点要有明确结果。

### 第 6 项：完整设置和窗口行为

迁移 1.2.6c2 全部设置字段：常驻、隐藏原生横幅、通知停留、帧率、音乐源、播放器过滤、歌词源、FPS/Ping、顶部圆弧、缩放、宽高倍率、DPI 修正、贴顶、圆角、显示器选择、开机启动、插件管理和歌词导入/清除。

设置必须有真实读取、边界校验、即时预览、延迟保存、重启恢复和无效输入回退。窗口尺寸、屏幕坐标、鼠标命中和设置窗口尺寸必须同步。

完成条件：每个字段至少有一项保存/重启回归；DPI 100/125/150/200% 完成测试。

### 第 7 项：完整 `.wimod` 插件宿主

Rust 加载器要重建旧版 C ABI：`WinIslandHostApi`、`IWinIslandMod`、生命周期、资源 owner、依赖图、日志、启停、卸载和恢复。结构必须 `#[repr(C)]`，字符串使用 UTF-8，禁止 Rust 类型和 panic 跨 FFI。

旧插件 DLL 与新 Rust 插件都要能被识别。插件源码和构建产物必须继续分离；插件不得进入 Electron 主程序包。

完成条件：覆盖空字段、坏 JSON、缺 DLL、ABI 不兼容、缺依赖、循环依赖、重复启停、异常、级联关闭、替换恢复和批量卸载。

### 第 8 项：开放场景 API

把 `WiSceneApi` 迁移为 TypeScript 场景树，并支持节点创建、更新、删除、父子关系、z 顺序、样式、文本、图片、按钮、进度条、滑块、输入、自定义绘制、监听输入和 owner 回滚。

普通动画使用 DOM/CSS/GSAP；高频频谱、粒子和复杂绘制使用 Canvas/WebGL/WebGPU。绘制几何和命中测试必须使用同一份变换数据。

完成条件：节点 API 测试覆盖提交、撤销、父循环拒绝、NaN 拒绝、过期句柄和插件卸载后恢复。

### 第 9 项：灵动岛、动画、诊断和发布

迁移待机、音乐、展开、消息、音乐+消息、歌词、封面、频谱、按钮、圆弧滑块、焦点、键盘和鼠标穿透。使用 GSAP/Rive/Lottie/WebGL 增强动画，但状态机和尺寸只保留一份来源。

诊断必须记录版本、系统、DPI、渲染路径、FPS/Ping、媒体状态、通知和插件事件。需要重建原版 self-test、animation-test、mods-test 和场景测试。

完成条件：所有状态在真实应用中启动、切换、快速反向、拖动、退出；DPI 和多显示器完成测试；便携 EXE 通过依赖检查和安全扫描。

## 4. 构建命令

### TypeScript/Electron

```powershell
cd E:\aaAAx项目\底层重构2
npm install
npm run check
```

### Rust

```powershell
$env:RUSTUP_HOME='E:\aaAAx项目\底层重构2\tools\rust\rustup'
$env:CARGO_HOME='E:\aaAAx项目\底层重构2\tools\rust\cargo'
cargo check --manifest-path native/winisland-native/Cargo.toml
cargo build --release --manifest-path native/Cargo.toml
```

### 插件

```powershell
cargo build --release --manifest-path native/plugins/time-display/Cargo.toml
```

构建完成后手动复制 DLL 和 `mod.json` 到 `plugins/time-display/built/`。不要把插件复制到 `dist/`、`native-runtime/` 或 Electron Builder 的 `files` 列表。

### Portable EXE

```powershell
$env:ELECTRON_MIRROR='https://npmmirror.com/mirrors/electron/'
$env:ELECTRON_BUILDER_BINARIES_MIRROR='https://npmmirror.com/mirrors/electron-builder-binaries/'
npx electron-builder --win portable --publish never
```

如果网络可用，Builder 会下载 Electron、7-Zip 和 NSIS 辅助文件；无输出不等于死锁，应先等待并查看最终错误。若出现 `ETIMEDOUT 20.205.243.166:443`，优先检查镜像和代理，而不是修改业务代码。

## 5. EXE 缺少 ffmpeg.dll 的原因

用户曾看到“由于找不到 ffmpeg.dll，无法继续执行代码”。原因通常是：

1. 只复制了 `WinIsland.exe`，没有复制 `win-unpacked` 目录。
2. 使用了不完整的手工打包结果。
3. 安全软件隔离或删除了 Electron DLL。
4. 从目录中移动 EXE，破坏了同目录运行时依赖。

正确做法是运行 `dist-release/WinIsland-1.2.7alpha.exe`，或把整个 `dist-release/win-unpacked/` 目录一起复制。发布前必须检查 `ffmpeg.dll`、`libEGL.dll`、`libGLESv2.dll`、`resources/app.asar` 和 `resources/native-runtime/winisland-native.exe`。

## 6. 当前明确缺口

当前 capability 响应仍然是：

```json
{"smtc":true,"wasapi_loopback":false,"notifications":false,"uia":false}
```

SMTC 只是基础实现；WASAPI、通知、QQ、完整歌词、完整设置、完整插件 HostApi、场景 API、原版全部动画和诊断仍未完成。后续 AI 必须先读本文件、`docs/功能迁移对照表.md`、`docs/开发者文档.md`、`docs/插件开发文档.md` 和基线的开放场景文档，再开始修改。

## 7. 交接规则

- 修改后先 `npm run check` 或 `cargo check/build`，再做真实运行验证。
- 不要把占位接口、空数组、固定文本或截图当成通过。
- 不要修改原始 1.2.6c2 目录。
- 不要把插件源码或 DLL 混入主程序编译。
- 不要为了“看起来一样”删除真实错误状态。
- 若外部播放器或 Windows 没有提供数据，记录限制并保留明确降级状态。
- 只有九项全部有真实实现、测试和证据后，才可把 `migration-manifest.json` 的 `parityVerified` 改为 `true`。
