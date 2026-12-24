# 给后续 AI：Rust 重写 WinIsland 插件的工作说明

你正在 `E:\aaAAx项目\底层重构2` 继续开发。只读基线是 `E:\aaAAx项目\WinIsland-社区版-大更新\release\1.2.6alpha-c2-open-scene`，禁止修改基线目录。产品版本是 `1.2.7alpha`。

## 现有可编译产物

- `native-runtime/winisland-native.exe`：Rust 原生能力进程。
- `plugins/time-display/built/time-display.dll`：独立 Rust 插件示例。
- `plugins/time-display/built/mod.json`：插件清单。

Rust 工具链安装在 `tools/rust`，使用：

```powershell
$env:RUSTUP_HOME='E:\aaAAx项目\底层重构2\tools\rust\rustup'
$env:CARGO_HOME='E:\aaAAx项目\底层重构2\tools\rust\cargo'
```

## 你必须保持的结构

主程序源码在 `src/`；原生能力源码在 `native/winisland-native/`；插件源码在 `native/plugins/<id>/`；插件构建产物在 `plugins/<id>/built/`。插件不能加入 Electron `files`，不能复制到 `native-runtime`，不能静态链接进主程序。

## 迁移顺序

1. 在 Rust 原生进程中实现 capability 查询。
2. 实现 SMTC 并增加真实播放器回归。
3. 实现 WASAPI 进程回环和 12 通道峰值输出。
4. 实现通知数据库和 QQ UIAutomation 读取。
5. 在 TypeScript 中实现设置、歌词和场景状态模型。
6. 实现插件扫描、签名/哈希、依赖图和生命周期。
7. 将旧 `WiSceneApi` 映射到 TypeScript 场景树。
8. 使用 GSAP/Rive/WebGL 增加动画，再与原版截图和状态导出逐项比较。

## ABI 规则

继续使用 `0x00010002`。Rust FFI 结构必须 `#[repr(C)]`，带 `size/version`，字符串为 NUL 结尾 UTF-8，禁止 panic 穿过 FFI。每个插件都必须有独立 `mod.json`、独立日志和独立构建命令。

## 当前限制

当前原生进程只提供版本和能力探测，能力值仍为 false；示例插件只验证导出入口。因此不能宣称功能等价完成。每接入一个能力，都要更新测试、文档和迁移清单，并提供失败时的明确错误，不得返回伪造媒体或通知数据。
