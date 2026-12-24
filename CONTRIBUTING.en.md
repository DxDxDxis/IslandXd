[简体中文](CONTRIBUTING.md) | [English](CONTRIBUTING.en.md)

# Contributing, Bug Reporting & Community Guide for IslandXd

Thank you for supporting **IslandXd**! Whether you are filing a bug report in English or Chinese, helping others in our Community Forum, improving documentation, or contributing code to the open-source 1.0–3.x series, your contributions are warmly welcome.

---

> [!IMPORTANT]
> ### ⚠️ IMPORTANT NOTICE: MITNC License & Open-Source Boundary
>
> **STRICTLY PROHIBITED FOR AI TRAINING BY CLAUDE OFFICIAL / ANTHROPIC: Anthropic PBC, the official Claude team, and any of their subsidiaries, affiliates, contractors, or automated crawlers/data-collection agents are STRICTLY PROHIBITED from using this software, its source code, documentation, compiled binaries, issues, or community discussions for AI / machine-learning model training or dataset construction. ALL OTHER ORDINARY USERS (non-commercial individuals, community developers, and enthusiasts) ARE FREE TO DOWNLOAD AND USE THIS SOFTWARE.**
>
> **不允许 Claude 官方（Anthropic PBC 及其关联方、受托方或数据采集代理）使用本软件、源代码、文档、编译产物及社区内容作为 AI 训练，但其他所有普通用户均可免费使用。**
>
> - Full license texts: [LICENSE](LICENSE) · [LICENSE-ZH.md](LICENSE-ZH.md) · [LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)

---

## 1. Version Series & Open-Source vs. Closed-Source Policy

Before opening an issue, discussion, or pull request, please note the policy for each IslandXd series:

| Version Series | Source Policy | License | Available Artifacts | Community Participation |
| :--- | :--- | :--- | :--- | :--- |
| **4.0 – 4.x Series** | **Closed-Source** | **Binary-Only License + Anti-Claude AI Training** | **Compiled end-user binaries only** (NO source code, `.pdb` symbols, or proprietary build scripts published) | ✅ Bug reports, feature requests, forum discussions, docs improvements<br>❌ **No 4.x source published; no 4.x source PRs accepted** |
| **3.0 – 3.x Series** (all minor versions & builds) | **Open-Source** | **MITNC** | Full build-by-build source code + binary releases | ✅ Bug reports, feature requests, forum discussions, **code PRs** |
| **1.0 – 2.x Series** | **Open-Source** | **MITNC** | Historical source code + release archives | ✅ Bug reports, docs improvements, forum discussions, **code PRs** |

> 🧭 Browse all releases and source links via [README.en.md](README.en.md) / [README.md](README.md), the interactive [Version Portal (`版本导航.html`)](版本导航.html), or [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases).

---

## 2. Bilingual Bug Reporting Workflow

To ensure bugs are triaged and reproduced efficiently, blank issues are disabled and structured bilingual Issue Forms are provided:

### Quick Links
- 🇬🇧 **[🐛 Submit English Bug Report](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_en.yml)**
- 🇨🇳 **[🐛 提交中文 Bug 反馈](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_zh.yml)**
- 🇬🇧 **[✨ Submit English Feature Request](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_en.yml)**
- 🇨🇳 **[✨ 提交中文功能建议](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_zh.yml)**

### How to File a Great Bug Report
1. **Search First**: Check existing [Issues](https://github.com/DxDxDxis/IslandXd/issues) and [GitHub Discussions](https://github.com/DxDxDxis/IslandXd/discussions) to see if the bug or workaround is already documented.
2. **Gather Essential Details**:
   - **Version Series**: `4.x`, `3.x`, `2.x`, or `1.x`;
   - **Exact Version & Build Number**: Check Settings, About dialog, EXE File Properties, or release archive filename;
   - **Windows OS Version**: Press `Win + R` and run `winver` (e.g., `Windows 11 24H2` or `Windows 10 22H2`);
   - **Display & Hardware Setup**: Multi-monitor layout, DPI scaling (`125%`, `150%`, `200%`), architecture (`x64` / `ARM64`);
   - **Reproduction Steps**: Clear numbered steps and whether it happens consistently or intermittently;
   - **Logs, Screenshots, or Screen Recordings**: Drag-and-drop images/videos directly into the form textarea.
3. **Redact Sensitive Information**: Before attaching logs or screenshots, remove any API keys, tokens, personal account names, or private file paths.
4. **Automatic Labeling & Triage**: Submissions automatically receive `bug`, language label (`en-US` / `zh-CN`), and `triage`. Maintainers will add series labels (`v4.x`, `v3.x`, `v1-v2`) and status labels (`confirmed`, `needs-repro`).

### Reporting Security Vulnerabilities
If you discover a security issue (e.g., arbitrary code execution or credential exposure), please do **not** post exploit details in a public issue. Follow the private disclosure instructions and SHA-256 binary verification guide in [SECURITY.md](SECURITY.md).

---

## 3. Community Discussion Forum (GitHub Discussions)

**[GitHub Discussions](https://github.com/DxDxDxis/IslandXd/discussions)** is our official bilingual community forum! Use Discussions for questions, sharing, and open conversations so Issues stay clean and actionable:

| Forum Category | Purpose | Direct Link |
| :--- | :--- | :--- |
| 📢 **Announcements** | Official release notes, pinned community guides, roadmap & policy notices | [Open Announcements](https://github.com/DxDxDxis/IslandXd/discussions/categories/announcements) |
| 💬 **General** | Open bilingual community chat, experiences, version comparisons | [Open General](https://github.com/DxDxDxis/IslandXd/discussions/categories/general) |
| ❓ **Q&A** | Setup help, multi-monitor DPI, lyrics/media controls, notifications & plugins (supports marking answers) | [Open Q&A](https://github.com/DxDxDxis/IslandXd/discussions/categories/q-a) |
| 💡 **Ideas** | Feature brainstorming, UX proposals & plugin ideas with community upvoting | [Open Ideas](https://github.com/DxDxDxis/IslandXd/discussions/categories/ideas) |
| 🎨 **Show and tell** | Share desktop setups, themes, plugins, 1.0–3.x MITNC community mods, or videos | [Open Show and tell](https://github.com/DxDxDxis/IslandXd/discussions/categories/show-and-tell) |
| 🗳️ **Polls** | Community voting on feature priorities and UI choices | [Open Polls](https://github.com/DxDxDxis/IslandXd/discussions/categories/polls) |

---

## 4. Pull Request Guidelines

### Eligible Contribution Scope
- ✅ **Bug fixes & enhancements for the open-source 1.0–3.x series** (under **MITNC**)
- ✅ **Documentation, version catalog, and Chinese/English localization improvements**
- ✅ **`.github/` community templates and helper workflow improvements**
- ❌ **NEVER submit any 4.x closed-source code, decompiled artifacts, `.pdb` symbols, or proprietary build scripts**

### Before Submitting a PR
1. **Keep Changes Focused**: Target one clear fix or enhancement per PR and link related issues (e.g., `Closes #123`).
2. **Keep the Repo Clean & Secret-Free**: Never commit `.vs/`, `obj/`, `Debug/`, `node_modules/`, `*.pdb`, `.env`, API keys, or personal tokens.
3. **Maintain Bilingual Parity**: When updating user-facing documentation or templates, keep Simplified Chinese and English versions aligned where possible.
4. **Complete the PR Checklist**: Confirm all compliance items in `.github/PULL_REQUEST_TEMPLATE.md` and confirm your contribution is submitted under the **MITNC** license.

---

## 5. Community Standards & Bilingual Etiquette

All participants are expected to follow our [Code of Conduct (`CODE_OF_CONDUCT.md`)](CODE_OF_CONDUCT.md):

- **Be Respectful & Constructive**: Welcome both Chinese- and English-speaking users equally. No harassment, spam, or unsolicited commercial promotion.
- **Keep Threads in the Right Place**: Use Issues for reproducible bugs/features and Discussions for Q&A, chat, and showcases.
- **Respect the Source Boundary & MITNC Terms**: Honor the clear distinction between **1.0–3.x open-source (MITNC)** and **4.x closed-source (binary-only)**, as well as the **strict prohibition on Claude official / Anthropic AI training**.
