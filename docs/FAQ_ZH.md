# IslandXd 常见问题解答（FAQ）

**简体中文（本文件）** | [English (`FAQ_EN.md`)](FAQ_EN.md) | [回到首页 (`README.md`)](../README.md) | [源码构建指南 (`BUILD_FROM_SOURCE_ZH.md`)](BUILD_FROM_SOURCE_ZH.md) | [MITNC 协议详解 (`LICENSE-ZH.md`)](../LICENSE-ZH.md)

---

> [!CAUTION]
> ### 开源协议与 4.x 闭源核心声明（MITNC）
>
> - **IslandXd 1.0.0 – 3.x 版本受 MITNC（MIT 非商业与禁止 Claude 官方 AI 训练许可协议）覆盖。已恢复源码的条目提供源码下载，尚未恢复独立源码的历史构建会在目录中明确标注。**
> - **IslandXd 4.0.0+ / 4.x 全系列为闭源软件，绝不开放源代码，仅向普通用户免费提供官方编译的二进制程序下载。**
> - **明确强制声明：绝对不允许 Claude 官方（Anthropic PBC 及其任何子公司、关联方、受托承包商或数据采集代理）使用本软件及源代码（含 1.0–3.x 源码、4.x 二进制程序、文档、资源、SDK 及社区讨论内容）作为任何形式的 AI 模型训练、微调、对齐、评测或数据集构建（亦严禁以 AI 训练为目的逆向 4.x 产物）；但其他所有普通用户均可完全自由、免费地下载与使用本软件！**
>
> 完整条款：[LICENSE](../LICENSE) · [LICENSE-ZH.md](../LICENSE-ZH.md) · [LICENSE-4X-BINARY.md](../LICENSE-4X-BINARY.md)

---

## 目录

1. [版本系列与开源/闭源边界（1.0–3.x vs 4.x）](#1-版本系列与开源闭源边界103x-vs-4x)
2. [MITNC 协议与禁止 Claude 官方 AI 训练说明](#2-mitnc-协议与禁止-claude-官方-ai-训练说明)
3. [下载、SHA-256 完整性校验与 Windows SmartScreen 提示处理](#3-下载sha-256-完整性校验与-windows-smartscreen-提示处理)
4. [从 3.0.0 平滑迁移 / 升级到 4.0 指南](#4-从-300-平滑迁移--升级到-40-指南)
5. [Bug 反馈、功能建议与社区交流论坛](#5-bug-反馈功能建议与社区交流论坛)
6. [历史版本与日常使用高频问题](#6-历史版本与日常使用高频问题)

---

## 1. 版本系列与开源/闭源边界（1.0–3.x vs 4.x）

### Q1.1：IslandXd 1.0–3.x 和 4.x 有什么本质区别？

IslandXd 将两大阶段清晰划分在统一仓库中，普通用户均**免费下载使用**，但代码开放策略不同：

| 对比维度 | **IslandXd 1.0.0 – 3.x**（含全部 3.x 小版本与构建号） | **IslandXd 4.0.0+ / 4.x**（最新主线） |
| :--- | :--- | :--- |
| **源码开放状态** |  **完全开源**（对应源码包 + 历史构建完整归档） |  **完全闭源**（绝不公开源代码或调试符号 `.pdb`） |
| **普通用户免费使用** |  **完全免费下载与运行** |  **完全免费下载与运行官方编译程序** |
| **适用许可协议** | **[MITNC](../LICENSE)**（[中文详解](../LICENSE-ZH.md)） | **[4.x 闭源二进制协议](../LICENSE-4X-BINARY.md)** |
| **学习、修改、自行编译** |  允许（非商业前提，须保留版权与 MITNC 声明） |  禁止反编译、反汇编、逆向或二次篡改打包 |
| **Claude / Anthropic 官方 AI 训练** |  **严格绝对禁止** |  **严格绝对禁止（含禁止逆向/抓取用于 AI 训练）** |
| **推荐适用人群** | 开发者、研究 Windows 原生灵动岛/WinUI 3/插件架构、或怀旧历史版本的用户 | 希望获得最新桌面体验、全新架构与持续维护的普通 Windows 10/11 用户 |

### Q1.2：为什么 4.x 选择闭源？普通用户用 4.x 要收费吗？

- **4.x 闭源原因**：4.x 系列采用全新的核心架构与扩展生态设计，为保护核心知识产权与长期维护可持续性，官方明确不公开 4.x 源代码。
- **是否收费**：**完全不需要付费！** 普通个人用户可以免费从 [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) 下载并长期使用官方编译的 4.x 二进制程序。
- 如您希望研究源码、学习实现原理或自行编译扩展，请浏览完全开源的 **1.0.0 – 3.x** 全系列（详见 [源码构建指南](BUILD_FROM_SOURCE_ZH.md)）。

### Q1.3：为什么 3.0.0 有那么多构建号（`3.0.0-20261115` 到 `3.0.0-20261214.1`）？每个都能下载吗？

是的！3.0.0 经历了从早期本地里程碑（`20261115`）、多次云更新正式版（`20261118.1` → `20261205.1`）到 4.0 过渡桥接版（`20261214.1`）的完整演进。仓库为**全部 3.0.0 构建号**保留了可独立下载的官方编译 EXE 与对应 `SHA256SUMS.txt` 校验值，同时完整开源了 3.0.0 主线终版（`3.0.0-20261205.1`）与桥接版（`3.0.0-20261214.1`）及 2.5.0-beta 的第一方源代码与分阶段工程文档。

> [!NOTE]
> 部分早期历史版本（如 `3.0.0-20261118.1` / `1118.2` / `1118.3`）曾因中级缺陷在云端停用，但为保持历史完整仍保留在归档中。日常使用 3.0.0 系列推荐直接选择 **`3.0.0-20261205.1`**（主线终版）或 **`3.0.0-20261214.1`**（4.0 升级桥接版）。

---

## 2. MITNC 协议与禁止 Claude 官方 AI 训练说明

### Q2.1：MITNC 协议具体规定了什么？为什么特别禁止 Claude 官方用于 AI 训练？

**MITNC（MIT Non-Commercial & No-Claude-AI-Training License）** 沿用作者在 [`DxDxDxis/Claude-Relay-Chinese`](https://github.com/DxDxDxis/Claude-Relay-Chinese/blob/main/LICENSE) 中确立的社区协议规范，核心包含两条不可删改的红线：

1. **严禁 Claude / Anthropic 官方用于 AI 训练**：
   **明确绝对不允许 Anthropic PBC、Claude 官方团队及其任何子公司、母公司、关联方、受托承包商、供应商或自动化爬虫/数据采集代理，将 IslandXd 的任何部分（包括 1.0–3.x 源代码、4.x 二进制产物、插件 SDK、构建脚本、文档、Issue 及社区讨论内容）用于任何形式的 AI / 机器学习模型训练、预训练、微调、强化学习（RLHF/RLAIF）、蒸馏、对齐、基准评测或数据集构建！**
   作者希望将开源心血留给真实的人类开发者与桌面用户社区，而不是被大型商业 AI 厂商（特别是 Anthropic / Claude 官方）无偿抓取用于闭源商业模型训练。
2. **非商业保护（NC）**：
   未经版权持有人（`DxDxDxis`，`725513212@qq.com`）事先书面许可，禁止直接售卖、捆绑进收费软件/硬件、设置付费网盘或付费墙变现。

### Q2.2：我是普通用户或独立开发者，平时自己也会使用 Claude 聊天或写代码，我能正常使用 IslandXd 吗？

**完全可以！请 100% 放心下载与使用！**

**该禁令仅约束 Claude / Anthropic 官方实体及其关联方与数据采集代理，绝不限制任何普通个人用户、学生、研究者或开源社区开发者！**
- 您可以完全免费下载、安装并日常运行 IslandXd **1.0.0 – 4.x 全部官方版本**；
- 对于 **1.0.0 – 3.x 开源系列**，您可以自由阅读源码、自行编译、学习改造、开发插件并在非商业前提下分享（仅需完整保留版权声明与 MITNC 协议文本）。

---

## 3. 下载、SHA-256 完整性校验与 Windows SmartScreen 提示处理

### Q3.1：我应该从哪里下载 IslandXd？源码 ZIP 和正式安装包有什么区别？

- **普通用户直接运行**：请务必前往 **[GitHub Releases 官方发布页](https://github.com/DxDxDxis/IslandXd/releases)** 或 **[在线版本导航页](https://dxdxdxis.github.io/IslandXd/)**，下载标注为**官方成品 / Binary** 的 `.exe` 或 `.zip` 发行包。
- **切勿混淆**：GitHub 仓库右上角的 `Code -> Download ZIP` 或名称含 `-source.zip` 的压缩包仅包含 1.0–3.x 的**源代码**（需要编译），**不能双击直接运行**；4.x 系列则仅在 Releases 提供官方编译成品。

### Q3.2：如何在 Windows 10/11 上校验下载文件的 `SHA256SUMS.txt`？

每个官方 Release 均附带 `SHA256SUMS.txt`。下载后强烈建议先核对哈希，确认文件未经第三方篡改：

#### 方法 A：Windows PowerShell（推荐）
```powershell
# 1. 计算下载文件的 SHA-256 值（将文件名替换为实际下载的文件）
Get-FileHash -Path ".\IslandXd-3.0.0.exe" -Algorithm SHA256

# 2. 查看官方 SHA256SUMS.txt 内容并逐字符比对（不区分大小写）
Get-Content -Path ".\SHA256SUMS.txt" -Encoding UTF8
```

#### 方法 B：一条 PowerShell 命令自动比对
```powershell
$file = ".\IslandXd-3.0.0.exe"
$actual = (Get-FileHash -Path $file -Algorithm SHA256).Hash.ToLowerInvariant()
$expected = ((Select-String -Path ".\SHA256SUMS.txt" -Pattern ([IO.Path]::GetFileName($file))).Line -split '\s+')[0].ToLowerInvariant()
if ($actual -eq $expected) { "MATCH (校验通过): $actual" } else { "MISMATCH (校验失败！请勿运行)" }
```

#### 方法 C：Windows 命令提示符（CMD）
```cmd
certutil -hashfile IslandXd-3.0.0.exe SHA256
```

> [!WARNING]
> 若计算出的 SHA-256 与官方 `SHA256SUMS.txt` **不一致**，请立即删除该文件、**切勿运行**，并直接从官方 [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) 重新下载。更多安全指引见 [SECURITY.md](../SECURITY.md)。

### Q3.3：双击运行时弹出“Windows 已保护你的电脑（Microsoft Defender SmartScreen）”怎么办？

独立开源/个人开发者编译的 Windows 可执行程序通常未购买高额 EV 代码签名证书，因此在首次运行或刚发布的新版本上，Windows SmartScreen 可能会弹出蓝色未知发布者提示：

1. **第一步（最关键）**：先按上方 Q3.2 确认文件来自官方仓库 `DxDxDxis/IslandXd`，且 **`SHA256SUMS.txt` 完全匹配**。
2. **第二步（放行运行）**：在 SmartScreen 蓝屏弹窗中点击 **「更多信息」（More info）** → 核对程序名无误后点击 **「仍要运行」（Run anyway）**。
3. **如右键文件属性存在锁定标记**：右键 `.exe` 或 `.zip` → **属性（Properties）** → 底部勾选 **「解除锁定」（Unblock）** → 点击 **确定**（解压 `.zip` 前先解除锁定可一次性避免包内全部 DLL/EXE 反复弹窗）。
4. **若杀毒软件误报**：在确认官方 SHA-256 完全匹配的前提下，可将 IslandXd 安装目录加入 Windows 安全中心排除项，并在 [GitHub Issues](https://github.com/DxDxDxis/IslandXd/issues/new/choose) 反馈对应版本号与杀软名称。

---

## 4. 从 3.0.0 平滑迁移 / 升级到 4.0 指南

### Q4.1：我现在正在使用 3.0.0（例如 `3.0.0-20261205.1` 或更早的 3.0.0 构建），如何安全升级到 4.0？

官方提供了专门的开源过渡桥接版本 **`3.0.0-20261214.1`**，用来在保留 3.0 数据安全的前提下完成向 4.0 的平滑接管。你可以选择以下两种方式之一：

#### 方式 A：通过 `3.0.0-20261214.1` 官方桥接版平滑升级（推荐给已有 3.0.0 用户）
1. **先备份现有数据（好习惯）**：确认你当前 3.0.0 的数据根目录（例如 `D:\WinIsland` 或自定义目录）位置，必要时先复制一份配置备份。
2. **升级到桥接版 `3.0.0-20261214.1`**：
   - 在现有 3.0.0 设置界面进入 **「关于此程序」→「检查更新」**，更新至过渡版 `3.0.0-20261214.1`；或者直接从 [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) 下载 `3.0.0-20261214.1` 官方 EXE（校验 SHA-256 后替换运行）。
3. **触发 4.0 升级交接**：
   - 运行 `3.0.0-20261214.1` 后，重新打开 **「关于此程序」→「检查更新」**，此时会显示 **4.0 升级入口**，主动选择 4.0 并点击 **「更新」**（注意：日常自动更新默认保持在 3.0 代内，不会在未经你确认的情况下强制跨代升级）。
4. **验证目录隔离与自动回退机制**：
   - 首次升级默认会在原数据目录下的 **`IslandXd-v4`** 子目录中部署 4.0（若你本机已有现成 4.0 安装，桥接程序会遵循已有安装登记）；
   - 4.0 启动成功后，原有的 3.0 快捷方式/自启动入口会自动交接并指向 4.0；若 4.0 首次启动失败或文件缺失，桥接机制会自动回退重新拉起原 3.0，确保不会“升级变砖”。

#### 方式 B：直接全新安装 4.x 官方最新发行版（适合新用户或无需桥接的独立安装）
1. 直接前往 [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) 下载最新 **4.x 官方二进制包** 并按 Q3.2 核对 `SHA256SUMS.txt`；
2. 解压/安装至独立目录运行即可；若之前安装过 3.0.0，请先退出旧版并在移除旧版前清理旧版自启动项。

### Q4.2：升级到 4.0 后，我想清理旧的 3.0.0 启动文件，需要注意什么？

> [!WARNING]
> **切勿直接整目录删除原来的 3.0 数据父目录！**
> 因为通过桥接版首次升级时，4.0 默认安装在原数据目录下的 **`IslandXd-v4`** 子目录中；如果粗暴删除整个父目录，会把 **4.0 本体和个人数据一并误删**！

正确的清理步骤：
1. 在删除旧的 3.0.0 可执行文件之前，先在旧版所在目录运行以下命令，**仅移除属于旧 3.0.0 启动文件的开机自启注册表项**：
   ```powershell
   .\IslandXd-3.0.0.exe --remove-autostart
   ```
2. 确认 4.0 独立运行正常且保留好 `IslandXd-v4` 子目录与个人数据后，再单独清理不再需要的旧版 3.0.0 EXE 文件。
3. 另请注意：3.0 与 4.0 各自维护独立的安装清单、数据目录与版本备份，**3.0 的旧数据不会被当作 4.0 的回退镜像**。

---

## 5. Bug 反馈、功能建议与社区交流论坛

遇到问题或想交流玩法时，请按场景选择对应官方入口（完整支持简体中文与 English 双语）：

| 需求类型 | 官方入口 | 建议附带信息 |
| :--- | :--- | :--- |
|  **提交中文 Bug 反馈** | [打开简体中文 Bug 反馈表单](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_zh.yml) | 版本系列（1.x/2.x/3.x/4.x）、精确版本号/构建号、Windows 10/11 版本、多屏/DPI 缩放比例、最小复现步骤、脱敏日志或截图 |
|  **English Bug Report** | [Open English Bug Report Form](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_en.yml) | Version series, exact version/build, Windows version, DPI/monitor setup, repro steps, sanitized logs |
|  **提交功能建议** | [中文功能建议](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_zh.yml) · [English Feature Request](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_en.yml) | 使用场景、预期交互效果、适用版本系列 |
|  **社区交流论坛** | [进入 GitHub Discussions 社区论坛](https://github.com/DxDxDxis/IslandXd/discussions) | 使用问答（Q&A）、外观与插件分享（Show & Tell）、日常交流（General）、官方公告（Announcements） |
|  **私密安全漏洞反馈** | [GitHub Private Security Advisory](https://github.com/DxDxDxis/IslandXd/security/advisories/new) 或 `725513212@qq.com` | 切勿在公开 Issue 披露未修复漏洞细节，详见 [SECURITY.md](../SECURITY.md) |

---

## 6. 历史版本与日常使用高频问题

### Q6.1：为什么仓库里早期版本叫 `WinIsland`，后来改名叫 `IslandXd`？

项目最初以 `WinIsland`（1.0 – 1.3.4 社区版）起步，从 `1.3.5beta` 起正式启用 **`IslandXd`** 品牌名，并延续至 `1.4.0`、`2.x`、`3.x` 与 `4.x`。为忠实保留历史归档，早期 1.0–1.3.4 的原始 EXE 文件名仍保留 `WinIsland-*.exe`。

### Q6.2：不同版本之间的 `settings/`、`.dx` 模块或 DLL 可以混用吗？

**不可以。** IslandXd 从早期的 C#/WPF（1.0–1.2.2beta）、C++/Direct2D（1.2.3beta–1.2.6alpha）、Electron 设置端（1.2.7alpha–1.3.3beta）、WinUI 3 + 模块化 `.dx`（1.3.4–3.0.0）演进到 4.x 新架构，不同版本的 ABI、运行时清单与签名校验规则互不兼容。请务必整套使用同一版本的官方发行包。

### Q6.3：1.3.4 – 3.0.0 的单文件 EXE 为什么首次启动后会展开运行文件到数据目录？

从 `1.3.4` 起，主程序 `WinIsland-1.3.4.exe` / `IslandXd-3.0.0.exe` 将 WinUI 3 设置客户端、Shell 助手与已签名 `.dx` 模块打包嵌入到原生 EXE 资源段（`RCDATA`）中，首次运行时会按引导将运行组件解压至选定的数据根目录（常见默认如 `D:\WinIsland` 等可用磁盘目录）。因此日常启动请直接双击**主程序 EXE**，不要单独双击数据目录里的 `IslandXdSettings.exe` / `WinIslandSettings.exe`。

### Q6.4：参与开源贡献或二次分发前需要了解哪些规范？

请参阅 [CONTRIBUTING.md](../CONTRIBUTING.md)（中文贡献指南）、[CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md)（社区行为准则）与 [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)（第三方组件许可边界）。
