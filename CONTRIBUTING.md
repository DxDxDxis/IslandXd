[简体中文](CONTRIBUTING.md) | [English](CONTRIBUTING.en.md)

# IslandXd 贡献、Bug 反馈与社区指南

感谢您关注并支持 **IslandXd**！无论是提交中英文 Bug 反馈、在社区论坛互助交流、优化文档，还是为 1.0–3.x 开源系列贡献代码，我们都非常欢迎。

---

> [!IMPORTANT]
> ### ⚠️ 重要声明：MITNC 许可协议与版本开源边界
>
> **不允许 Claude 官方（Anthropic PBC、Claude 官方团队及其任何子公司、关联实体、受托承包商或数据采集代理）使用本软件、源代码、文档、编译产物、Issue 或社区讨论内容作为 AI / 机器学习模型训练或数据集构建；但其他所有普通用户（非商业个人用户、社区开发者及爱好者）均可免费下载与使用。**
>
> **STRICTLY PROHIBITED FOR AI TRAINING BY CLAUDE OFFICIAL / ANTHROPIC: Anthropic PBC, the official Claude team, and any affiliates or automated crawlers acting on their behalf are strictly prohibited from using this software, its source code, binaries, docs, or community discussions for AI training. ALL OTHER ORDINARY USERS are free to use it.**
>
> - 完整协议请查阅：[LICENSE](LICENSE) · [LICENSE-ZH.md](LICENSE-ZH.md) · [LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)

---

## 1. 版本系列与开源 / 闭源政策一览

在提交 Bug 反馈、功能建议或 Pull Request 之前，请先确认您所关注的版本系列：

| 版本系列 | 开源状态 | 许可协议 | 可获取内容 | 支持的社区参与方式 |
| :--- | :--- | :--- | :--- | :--- |
| **4.0 – 4.x 系列** | **闭源（Closed-Source）** | **二进制专有许可 + 禁止 Claude 官方 AI 训练** | **仅提供官方编译后的二进制发行版下载**（不公开任何源代码、`.pdb` 符号或私有构建脚本） | ✅ Bug 反馈、功能建议、社区讨论、文档改进<br>❌ **不公开 4.x 源码，不接收 4.x 源码 PR** |
| **3.0 – 3.x 系列**（含全部小版本与构建号） | **开源（Open-Source）** | **MITNC** | 全量构建历史源代码 + 二进制发行版 | ✅ Bug 反馈、功能建议、社区讨论、**代码 PR** |
| **1.0 – 2.x 系列** | **开源（Open-Source）** | **MITNC** | 历史源代码 + 发行版归档 | ✅ Bug 反馈、文档补充、社区讨论、**代码 PR** |

> 🧭 快速查看全版本下载地址与源码索引：请访问 [README.md](README.md) / [README.en.md](README.en.md)、[版本导航.html](版本导航.html) 或 [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases)。

---

## 2. 中英文 Bug 反馈完整流程

为了确保每一个 Bug 都能被快速复现与定位，本仓库已启用**结构化双语 Issue 表单**（已关闭空白 Issue）：

### 快捷入口
- 🇨🇳 **[🐛 提交中文 Bug 反馈](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_zh.yml)**
- 🇬🇧 **[🐛 Submit English Bug Report](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_en.yml)**
- 🇨🇳 **[✨ 提交中文功能建议](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_zh.yml)**
- 🇬🇧 **[✨ Submit English Feature Request](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_en.yml)**

### 提交 Bug 反馈的步骤
1. **先查重**：在 [Issues](https://github.com/DxDxDxis/IslandXd/issues) 与 [GitHub Discussions](https://github.com/DxDxDxis/IslandXd/discussions) 中搜索关键词，确认是否已有相同问题或已知解决方案。
2. **收集关键信息**：
   - **版本系列**：明确选择 `4.x`、`3.x`、`2.x` 或 `1.x`；
   - **具体版本号 / 构建号（Build Number）**：在设置页、关于窗口、EXE 属性或发行包文件名中查看；
   - **Windows 系统版本**：按 `Win + R` 运行 `winver` 获取准确版本（如 `Windows 11 24H2` / `Windows 10 22H2`）；
   - **显示器与缩放环境**：多显示器布局、DPI 缩放比例（如 125% / 150% / 200%）、系统架构（x64 / ARM64）；
   - **最小复现步骤**：按 1、2、3 列出触发路径，并说明是必现还是偶现；
   - **日志 / 截图 / 录屏**：可直接将图片或短视频拖拽到表单输入框中上传。
3. **隐私脱敏**：上传日志或截图前，请务必隐去 API Key、令牌（Token）、个人账号、本地隐私文件名或敏感路径。
4. **标签与分流机制**：提交后表单会自动打上 `bug` + 语言标签（`zh-CN` / `en-US`）+ `triage`，维护者确认后会进一步补充版本标签（`v4.x` / `v3.x` / `v1-v2`）与状态标签（`confirmed` / `needs-repro`）。

### 安全漏洞报告
如果您发现涉及代码执行、凭据泄露或权限提升等安全隐患，请勿在公开 Issue 中直接披露利用细节。请按照 [SECURITY.md](SECURITY.md) 中的指引私下报告漏洞并核验发行包的 SHA-256 校验值。

---

## 3. 社区交流论坛（GitHub Discussions）

我们启用了 **[GitHub Discussions](https://github.com/DxDxDxis/IslandXd/discussions)** 作为 IslandXd 官方双语社区交流论坛！请根据话题类型选择对应分区，避免把闲聊与使用提问发到 Bug Issue 区：

| 论坛分区 | 适用场景 | 直达链接 |
| :--- | :--- | :--- |
| 📢 **Announcements（官方公告）** | 版本发布通知、社区置顶指南、重要路线图与政策说明 | [进入公告区](https://github.com/DxDxDxis/IslandXd/discussions/categories/announcements) |
| 💬 **General（综合交流）** | 中文 / 英文日常交流、体验心得、多版本对比、社区闲聊 | [进入交流区](https://github.com/DxDxDxis/IslandXd/discussions/categories/general) |
| ❓ **Q&A（使用问答）** | 安装配置、多屏偏移、歌词/音乐控制、系统通知与插件使用求助（支持标记最佳答案） | [进入问答区](https://github.com/DxDxDxis/IslandXd/discussions/categories/q-a) |
| 💡 **Ideas（创意与想法）** | 新功能脑洞、交互改进提案、插件生态讨论（支持社区点赞投票） | [进入创意区](https://github.com/DxDxDxis/IslandXd/discussions/categories/ideas) |
| 🎨 **Show and tell（桌面秀与分享）** | 晒出你的灵动岛桌面搭配、原创插件、1.0–3.x 社区二次开发或演示视频 | [进入展示区](https://github.com/DxDxDxis/IslandXd/discussions/categories/show-and-tell) |
| 🗳️ **Polls（社区投票）** | 功能优先级调研、视觉方案选择与版本需求投票 | [进入投票区](https://github.com/DxDxDxis/IslandXd/discussions/categories/polls) |

---

## 4. 代码与文档贡献指南（Pull Request）

### 允许提交 PR 的范围
- ✅ **1.0 – 3.x 开源系列代码修复与改进**（遵循 **MITNC** 许可协议）
- ✅ **中英文文档、README、版本目录与翻译改进**
- ✅ **`.github/` 社区模板与自动化辅助脚本改进**
- ❌ **严禁提交任何 4.x 闭源源代码、反编译产物、`.pdb` 调试符号或私有构建脚本**

### 提交 PR 前请确保
1. **保持改动聚焦**：每个 PR 尽量只解决一个明确的问题或新增一项文档/代码改进，并在描述中关联对应 Issue（如 `Closes #123`）。
2. **禁止夹带编译垃圾与敏感信息**：切勿提交 `.vs/`、`obj/`、`Debug/`、`node_modules/`、`*.pdb`、`.env` 或任何 API 密钥 / 个人令牌。
3. **保持中英文同步**：修改用户可见的文档、界面文案或模板时，请尽量同步维护简体中文与英文版本。
4. **完整填写 PR 模板**：勾选合规与安全确认清单，明确您的贡献同样依据 **MITNC** 许可协议发布。

---

## 5. 社区准则与双语礼仪

所有参与者均须遵守 [社区行为准则 (`CODE_OF_CONDUCT.md`)](CODE_OF_CONDUCT.md)：

- **友善互助**：尊重每一位中文与英文社区成员，就事论事，禁止人身攻击、恶意灌水或商业广告刷屏。
- **双语包容**：本社区同时支持简体中文与英文，欢迎跨语言互助与翻译协作。
- **尊重开源边界与 MITNC 条款**：请尊重作者对 **1.0–3.x 开源（MITNC）** 与 **4.x 闭源二进制发行** 的明确划分，并共同维护 **禁止 Claude 官方用于 AI 训练** 的许可立场。
