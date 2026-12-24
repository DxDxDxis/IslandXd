# IslandXd 1.0 – 3.x 源码构建与开发指南

**简体中文（本文件）** | [English (`BUILD_FROM_SOURCE_EN.md`)](BUILD_FROM_SOURCE_EN.md) | [回到首页 (`README.md`)](../README.md) | [常见问题 (`FAQ_ZH.md`)](FAQ_ZH.md) | [MITNC 协议 (`LICENSE`)](../LICENSE)

---

> [!CAUTION]
> ### 源码构建许可与边界声明（MITNC & 4.x 闭源）
>
> - **本指南仅适用于完全开源的 IslandXd `1.0.0 – 3.x` 全系列第一方源代码（含 `2.5.0-beta`、`3.0.0-20261205.1` 主线与 `3.0.0-20261214.1` 过渡桥接版）。**
> - **IslandXd `4.0.0+ / 4.x` 为闭源软件，绝不公开源代码，也不在本构建指南覆盖范围内。**
> - **明确强制声明：绝对不允许 Claude 官方（Anthropic PBC 及其任何子公司、关联方、受托承包商或数据采集代理）使用本软件及源代码作为任何形式的 AI 模型训练、微调、对齐、评测或数据集构建；但其他所有普通用户均可完全自由、免费地下载、学习、编译、修改并在非商业前提下分享 1.0–3.x 源代码！**
>
> 完整条款：[LICENSE](../LICENSE) · [LICENSE-ZH.md](../LICENSE-ZH.md) · [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)

---

## 1. 架构时代与工具链总览

IslandXd 在 `1.0` 到 `3.x` 演进过程中经历了四个主要技术栈阶段。请先确认你下载的源码包所属版本，再准备对应工具链：

| 架构时代 | 代表版本范围 | 核心技术栈 | 必需构建工具链（Windows x64） |
| :--- | :--- | :--- | :--- |
| **时代 A：轻量 C# / WPF 原型** | `1.0` – `1.2.2beta` | C# / .NET / WPF | Windows 10/11、PowerShell 5.1+、.NET Framework 4.8 / .NET SDK（视版本 `build.ps1`） |
| **时代 B：纯原生 C++20 + Qt 歌词助手** | `1.2.3beta` – `1.2.6alpha-c2` | C++20 / Win32 / Direct2D / QuickJS-NG / miniz / Qt 6.8.3 (`lyric-helper`) | Visual Studio 2022（MSVC x64 + Windows 11 SDK）、CMake + NMake + Qt 6.8.3（仅重编歌词助手时需 Qt） |
| **时代 C：C++20 宿主 + Electron 设置端** | `1.2.7alpha` – `1.3.3beta`（含 `2.0.0` Electron/React 分支） | C++20 宿主 + TypeScript / Electron（44.x / 33.x） | Visual Studio 2022（MSVC x64 + Windows 11 SDK）、Node.js 20/22+ & npm、Python 3.10+ |
| **时代 D：C++20 宿主 + 原生 WinUI 3 + `.dx` 模块** | `1.3.2alpha-winUI` / `1.3.4` – `2.5.0-beta` – **`3.0.0-20261205.1`** / **`3.0.0-20261214.1`** | C++20 Win32/D2D 宿主 + C++/WinRT WinUI 3 设置客户端 + Shell/Dock + 9 个官方 `.dx` 原生模块 | Visual Studio 2022 Build Tools（**MSVC v143 x64** + **Windows 11 SDK `10.0.22621+`**）、Python 3.10+、PowerShell 5.1 / 7+；完整重建 WinUI 3 需 Windows App SDK 运行时与 `cppwinrt` |

> [!TIP]
> **路径编码提醒**：由于 MSVC / NMake / `rc.exe` / CMake 对非 ASCII（中文）或带空格的路径可能出现兼容问题，强烈建议将源码包解压至**纯英文短路径**（例如 `C:\dev\IslandXd-3.0.0`）后再执行构建。

---

## 2. 推荐主线构建：IslandXd `2.5.0-beta` & `3.0.0`（C++20 + WinUI 3）

### 2.1 准备工作
1. **获取官方干净源码包**：前往 [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) 下载对应版本的 `*-source.zip`（如 `3.0.0-20261205.1` 主线终版或 `3.0.0-20261214.1` 桥接版），并先对照 `SHA256SUMS.txt` 校验。
2. **安装 Visual Studio 2022（或 Build Tools）**：勾选 **「使用 C++ 的桌面开发」**，确保包含：
   - MSVC v143 - VS 2022 C++ x64/x86 生成工具（含 `VC\Auxiliary\Build\vcvars64.bat`）
   - Windows 11 SDK（**`10.0.22621.0` 或更高版本**）
   - CMake / MSBuild 工具
3. **安装 Python 3.10+**（加入系统 `PATH`），供 `tools/generate_version.py`、`settings-winui/prepare.py`、`tools/verify-release-v3.py` 等脚本调用。
4. **了解 `-BuildTools` 参数**：
   - 脚本默认会通过 `vswhere.exe` 自动探测 Visual Studio 安装目录；若你将工具链安装在自定义路径，可通过 `-BuildTools "C:\Program Files\Microsoft Visual Studio\2022\BuildTools"` 显式指定（原脚本示例中的 `E:\WinIslandBuildTools` 仅为原作者本机路径，请替换为你自己的实际路径）。

### 2.2 快速重编 C++ 宿主程序（复用原版 WinUI 3 与已签名 `.dx` 模块）

如果你只需要修改、调试或学习 `source/` 下的 C++20 灵动岛主宿主、QuickJS-NG 插件运行时、媒体/通知/快捷键或桥接逻辑，可复用原发行包中的 `release/` 运行时目录（含 WinUI 3 设置端、Shell 与已签名模块），数分钟即可完成独立输出：

```powershell
# 进入解压后的纯英文源码根目录（以 3.0.0-20261205.1 或 3.0.0-20261214.1 为例）
Set-Location C:\dev\IslandXd-3.0.0

# 1. 可选：指定本机 VS BuildTools 路径（留空则由 vswhere 自动检测）
$vsRoot = "C:\Program Files\Microsoft Visual Studio\2022\BuildTools"

# 2. 编译 C++20 原生宿主（输出到独立目录，避免覆盖官方原包）
& .\source\build.ps1 `
    -BuildTools $vsRoot `
    -RuntimeDirectory (Join-Path $PWD 'release') `
    -OutputDirectory (Join-Path $PWD 'local-rebuild')
```

- 如需同时编译测试夹具（如媒体测试程序），可附加 `-IncludeTests`。
- 对于 **`3.0.0-20261214.1` 桥接版**，编译完成后可将 `local-rebuild\IslandXd-3.0.0.exe` 与 `local-rebuild\obj\updater\IslandXd-UpdateCleanup.exe` 用于本地验证，并运行静态自检脚本：
  ```powershell
  python -B .\tools\verify-release-v3.py --report .\verification\local-check.json
  ```

### 2.3 单独构建 WinUI 3 设置客户端（`settings-winui/`）

干净开源包已剔除大型可重建缓存（如 `dependency-cache/`、`settings-winui/build/` 与自动生成的 C++/WinRT 投影头文件 `settings-winui/generated/`）。如需从零重编 `IslandXdSettings.exe`：

1. 按 `settings-winui/prepare.py` 中的依赖说明准备官方 **Windows App SDK** NuGet 包（`appsdk` 头文件/库与 `framework` 运行时文件，放入 `dependency-cache\winui\`）。
2. 运行 WinUI 3 构建脚本（自动生成 C++/WinRT 投影并调用 MSVC + `mt.exe` 合并清单）：
   ```powershell
   & .\settings-winui\build.ps1 -Configuration Release -BuildTools $vsRoot
   ```
3. 产物位于 `settings-winui\build\Release\IslandXdSettings.exe`。

### 2.4 关于完整 `build-release.ps1` 与官方 `.dx` 模块签名边界

> [!IMPORTANT]
> **官方私钥绝不包含在开源仓库中！**
> 根目录的 `build-release.ps1` 会依次构建 Shell 助手（`tools/build-shell-helper.ps1`）、官方 `.dx` 原生模块（`tools/build-official-modules.py`）、WinUI 3 设置端与 C++ 主程序。
> - 官方模块签名使用的是作者本地隔离保存的 ECDSA P-256 私钥，**不在开源源码中**；
> - 开源包中可配合官方发行包内已签名的 9 个 `.dx` 模块进行宿主复建与调试；
> - 如需社区二次开发并重签自定义模块，请使用你自己生成的本地开发测试密钥，**切勿冒充官方签名或覆盖官方原包**。

---

## 3. 历史版本构建：`1.x – 2.x`（Electron / Qt / C# WPF）

### 3.1 `1.2.7alpha – 1.3.3beta`（C++20 宿主 + Electron/TypeScript 设置端）
需要 **Visual Studio 2022（MSVC x64）** + **Node.js（建议 LTS 20/22）**：

```powershell
# 1. 构建 Electron + TypeScript 设置界面（首次需联网下载 npm/Electron 依赖）
Push-Location .\settings-electron
npm ci
npm run build
node package.cjs
Pop-Location

# 2. 构建 C++20 原生主宿主
& .\source\build.ps1 -OutputDirectory (Join-Path $PWD 'local-build')
```
> 注：早期 `build-release.ps1` 中若设有 `$env:ELECTRON_SKIP_BINARY_DOWNLOAD='1'` 与离线 `dependency-cache/`，在外网机器首次构建时请改用常规 `npm ci` 在线拉取依赖。

### 3.2 `2.0.0` Electron + React + TypeScript 独立分支（`20261003` / `20261004`）
```powershell
npm ci
npm run build
# 打包 Windows 安装程序（具体脚本名以该版本 package.json 为准）
npm run dist
```

### 3.3 `1.2.3beta – 1.2.6alpha-c2`（纯原生 C++20 + Qt 6 歌词助手）
- **主程序**：安装 MSVC x64 + Windows SDK 后直接运行对应目录的 `build.ps1`（使用 `cl.exe` + `rc.exe` 编译 `src/` 及 vendored `quickjs-ng` / `miniz`）。
- **歌词助手（`lyric-helper`，`1.2.4beta_2` 起）**：需提前安装 **Qt 6.8.x（MSVC x64）** 与 **CMake**，并在纯 ASCII 暂存路径下运行 `build-qcloud.ps1`（传入本机 `-BuildTools`、`-QtRoot` 与 `-CMake` 参数）。

### 3.4 `1.0 – 1.2.2beta`（早期 C# / WPF 单文件架构）
- 进入对应源码目录，使用已安装的 .NET / MSBuild / `csc` 环境运行根目录的 `build.ps1` 即可在 `artifacts/` 下生成独立 EXE。

---

## 4. 开源合规与二次发布清单（MITNC + 第三方组件）

基于 `1.0.0 – 3.x` 源码完成二次开发或非商业社区构建时，必须遵守以下清单：

1. **保留 MITNC 协议**：在任何代码分支、衍生仓库或编译分发包中完整保留根目录 [`LICENSE`](../LICENSE)（含版权声明、非商业条款及**加粗禁止 Claude / Anthropic 官方 AI 训练条款**）。
2. **保留第三方组件声明**：分发包含第三方依赖的二进制成品时，务必附带 [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) 及对应组件的原始许可文本（尤其是 **Qt 6.8.3 的 LGPL-3.0 义务**、**GSAP 3.12.5 历史声明**、QuickJS-NG、miniz、Electron/Chromium 声明）。
3. **禁止泄露敏感凭据**：提交 PR 前请确认未误提交本机日志、`.pdb`、个人路径、API Token 或私钥（本仓库已启用 GitHub Secret Scanning Push Protection）。
4. **绝不越界 4.x**：仅限针对 `1.0.0 – 3.x` 开源代码提交 Issue/PR；4.x 为闭源产品，不接受源码 PR。

更多协作规则请参阅 [CONTRIBUTING.md](../CONTRIBUTING.md)。
