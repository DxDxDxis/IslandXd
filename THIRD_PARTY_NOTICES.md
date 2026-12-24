# 第三方组件与许可边界 / Third-Party Notices & License Boundaries

[MITNC 正式协议 (`LICENSE`)](LICENSE) | [MITNC 中文详解 (`LICENSE-ZH.md`)](LICENSE-ZH.md) | [4.x 闭源二进制协议 (`LICENSE-4X-BINARY.md`)](LICENSE-4X-BINARY.md) | **第三方组件声明（本文件）**

[简体中文](#简体中文) | [English](#english)

---

> [!CAUTION]
> **第一方与第三方许可边界声明（MITNC & 4.x 闭源）：IslandXd 1.0.0–3.x 第一方代码采用 [MITNC](LICENSE) 开源，4.0.0+/4.x 第一方软件为闭源仅二进制发行（[LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)）。明确绝对不允许 Claude 官方（Anthropic PBC 及其关联方、受托方或数据采集代理）使用 IslandXd 本软件及第一方源码作为任何 AI 训练、微调、对齐、评测或数据集构建用途；其他所有普通用户均可自由免费使用本软件！本协议不替代亦不修改下方各第三方组件各自的原始许可协议。**
>
> **First-Party vs. Third-Party Boundary Notice (MITNC & 4.x Closed-Source): First-party IslandXd 1.0.0–3.x code is open-sourced under [MITNC](LICENSE), while IslandXd 4.0.0+/4.x is closed-source binary-only ([LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)). Anthropic PBC, official Claude teams, and any of their affiliates, contractors, or data-collection agents are STRICTLY PROHIBITED from using IslandXd software or first-party source code for any form of AI training, fine-tuning, alignment, evaluation, or dataset construction; ALL OTHER ORDINARY USERS ARE FREE TO USE THIS SOFTWARE! Neither MITNC nor the 4.x EULA replaces, overrides, or alters any upstream third-party license listed below.**

---

<a id="简体中文"></a>
## 简体中文

### 1. 许可边界总原则
- IslandXd 根目录 [LICENSE](LICENSE)（MITNC，适用于 1.0.0–3.x 第一方代码）与 [LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)（适用于 4.0+/4.x 闭源官方二进制）仅约束版权持有人 **DxDxDxis** 拥有权利的第一方代码、资源与文档。
- **第三方开源组件、运行时、字体、图标及系统 SDK 均保留其原作者的版权声明与原始许可协议**，不因本项目采用 MITNC 或 4.x 闭源发布而改变其上游许可性质。
- 历史发行成品按原构建保留其附带的第三方声明，未对第三方组件进行擅自重新授权。

### 2. 已记录的主要第三方组件与许可清单

不同历史版本（1.x / 2.x / 3.x / 4.x）所采用的框架与依赖组合存在演进差异，具体以对应版本源码包或发行包内随附的原始 `LICENSE` / `NOTICE` / `package-lock.json` 为准：

| 组件名称 | 在项目中的用途 | 上游许可协议与合规要点 |
| :--- | :--- | :--- |
| **QuickJS-NG** | 插件 JavaScript 运行时引擎（适用版本） | **MIT License**；保留源码或发行包中 `quickjs-ng` 原始版权与许可文本 |
| **miniz** | 插件包（`.wimod` / ZIP）压缩与解压（适用版本） | **MIT License / Public Domain**；保留 vendored 源码及原始许可声明 |
| **GSAP 3.12.5** | 历史版本插件动画脚本运行时（部分 1.x–2.x 归档） | **GreenSock Standard No-Charge License（注意：不是 MIT/BSD）**；严格按该历史包原始随附声明处理，不以其他版本政策覆盖，亦不重新授权 |
| **QCloudMusicApi** | 歌词辅助服务的音乐平台 API 封装（适用版本） | **MIT License**；保留上游原始版权与许可文本 |
| **Crypto++** | 歌词辅助程序加密依赖（适用版本） | **Boost Software License 1.0**（`CryptoPP-License`）；构建配套 `cryptopp-cmake` 采用 **BSD License** |
| **Qt 6.8.3 (Core / Network)** | 歌词辅助程序网络与基础运行库（适用版本） | **LGPL-3.0 / GPL-3.0**；再分发包含 Qt 动态库的二进制成品时，须附带 `LGPL-3.0` / `NOTICE` 声明并遵守动态链接与可替换/对应源码提供义务 |
| **Electron / Chromium / Node.js** | 历史 TypeScript 设置界面运行环境（适用版本） | **MIT / BSD / Chromium 多重开源许可**；详见对应成品目录内随附的 `LICENSE`、`LICENSES.chromium.html` 及对应版本 `package-lock.json` |
| **Windows App SDK / WinUI 3 / .NET / MSVC 运行时** | Windows 原生桌面与设置界面框架（适用 1.x–4.x 版本） | **Microsoft Software License Terms / MIT**（按具体包声明）；SDK 本身不随源码仓库复制，构建者需自行安装官方工具链 |

### 3. 构建环境与再分发合规提示
1. **构建工具不打包入仓库**：Qt SDK、Visual Studio / MSVC、Windows SDK、npm/NuGet 缓存等大型官方开发套件不纳入源码归档，源码构建者请按对应版本构建说明自行从官方渠道安装。
2. **二进制再分发要求**：任何非商业原样再分发或基于 1.0–3.x 源码重新构建发布的二进制包，均须**随包保留对应的第三方许可与声明文件**，并确保履行 Qt（LGPL-3.0）、GSAP 3.12.5、Chromium/Electron 等组件的原有声明义务。
3. **版权署名与联系**：IslandXd 第一方根许可证版权署名为 **`DxDxDxis`**，联系邮箱 **`725513212@qq.com`**；既有文件中的所有上游原作者署名均予以完整保留。如发现任何第三方署名遗漏或需更正，欢迎通过邮箱或 GitHub Issues 告知我们，我们将第一时间修正。

---

<a id="english"></a>
## English

### 1. Core Licensing Boundary Principles
- The root [LICENSE](LICENSE) (MITNC for first-party IslandXd `1.0.0–3.x`) and [LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md) (Closed-Source Binary-Only EULA for `4.0.0+/4.x`) govern **exclusively the first-party code, assets, and documentation** owned or lawfully licensed by **DxDxDxis**.
- **All third-party libraries, runtimes, fonts, icons, and system SDKs retain their original upstream copyrights and licenses.** Adopting MITNC (for 1.0–3.x) or closed-source distribution (for 4.x) never alters, removes, or re-licenses any third-party component.
- Historical binary releases preserve their original bundled third-party notices unmodified.

### 2. Documented Third-Party Components & License Matrix

Because IslandXd evolved across `1.x`, `2.x`, `3.x`, and `4.x`, the exact dependency set varies per release. Always refer to the `LICENSE`, `NOTICE`, or lockfiles bundled inside the specific release archive for authoritative per-version details:

| Component | Role in IslandXd | Upstream License & Compliance Notes |
| :--- | :--- | :--- |
| **QuickJS-NG** | Plugin JavaScript runtime (applicable versions) | **MIT License**; retain original copyright and license text in source & binary distributions |
| **miniz** | Plugin package (`.wimod` / ZIP) decompression (applicable versions) | **MIT License / Public Domain**; retain vendored file headers and notices |
| **GSAP 3.12.5** | Historical plugin animation runtime (archived 1.x–2.x builds) | **GreenSock Standard No-Charge License (NOT MIT/BSD)**; preserved strictly per the historical package's original notice without substitution or re-licensing |
| **QCloudMusicApi** | Music API wrapper for lyric helper service (applicable versions) | **MIT License**; retain upstream license and attribution |
| **Crypto++** | Cryptography dependency for lyric helper (applicable versions) | **Boost Software License 1.0** (`CryptoPP-License`), with `cryptopp-cmake` under **BSD License** |
| **Qt 6.8.3 (Core / Network)** | Networking & core runtime for lyric helper (applicable versions) | **LGPL-3.0 / GPL-3.0**; binary redistributions bundling Qt libraries must include `LGPL-3.0` / `NOTICE` texts and comply with dynamic-linking / relinking and corresponding source obligations |
| **Electron / Chromium / Node.js** | TypeScript settings UI runtime (applicable versions) | **MIT / BSD / Chromium multi-license**; see `LICENSE`, `LICENSES.chromium.html` in binary directories and `package-lock.json` in matching source archives |
| **Windows App SDK / WinUI 3 / .NET / MSVC Runtimes** | Native Windows desktop & settings UI frameworks (applicable 1.x–4.x versions) | **Microsoft Software License Terms / MIT** (per package); SDK toolchains are not committed to source archives and must be installed by builders from official sources |

### 3. Build Toolchains & Redistribution Obligations
1. **External Toolchains Excluded**: Qt SDK, MSVC Build Tools, Windows SDK, and npm/NuGet caches are not copied into source archives; contributors building from 1.0–3.x source should install them from official vendors.
2. **Binary Redistribution**: Any permitted non-commercial redistribution of official releases or community builds from 1.0–3.x source MUST preserve all corresponding third-party notices and satisfy upstream obligations (particularly Qt LGPL-3.0, Chromium/Electron notices, and historical GSAP 3.12.5 terms).
3. **Attribution & Corrections**: First-party IslandXd copyright belongs to **`DxDxDxis`** (`725513212@qq.com`), while all upstream author attributions are preserved intact. If you spot a missing or inaccurate third-party attribution, please email **`725513212@qq.com`** or open an Issue so we can promptly correct it.
