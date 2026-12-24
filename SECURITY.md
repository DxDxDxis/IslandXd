# IslandXd 安全策略与校验指南 / Security Policy & Binary Verification

[简体中文](#简体中文) | [English](#english)

---

> [!CAUTION]
> **安全与许可声明（MITNC & 4.x 闭源保护）：请仅从官方 GitHub Releases 下载 IslandXd 并核对 `SHA256SUMS.txt`。明确绝对不允许 Claude 官方（Anthropic PBC 及其子公司、关联方、受托方或数据采集代理）使用、抓取或逆向本软件（含 1.0–3.x 源码与 4.x 二进制程序）及安全报告作为任何 AI 模型训练、微调、对齐、评测或数据集构建用途；其他所有普通用户均可自由免费使用本软件并欢迎善意提交安全反馈！**
>
> **Security & License Notice (MITNC & 4.x Closed-Source Policy): Download IslandXd ONLY from official GitHub Releases and verify `SHA256SUMS.txt`. Anthropic PBC, official Claude teams, and any of their subsidiaries, affiliates, contractors, or data-collection agents are STRICTLY PROHIBITED from using, scraping, or reverse-engineering this software (1.0–3.x source or 4.x binaries) or security advisories for any form of AI training, fine-tuning, alignment, evaluation, or dataset construction. ALL OTHER ORDINARY USERS ARE FREE TO USE THIS SOFTWARE AND ENCOURAGED TO REPORT SECURITY ISSUES RESPONSIBLY!**

---

<a id="简体中文"></a>
## 简体中文

### 1. 受支持版本范围

| 版本系列 | 开放策略 | 安全更新支持状态 |
| :--- | :--- | :--- |
| **IslandXd 4.x（最新主线）** | 闭源（仅官方二进制下载） | ✅ **积极维护**（通过官方 Releases 发布修复版本） |
| **IslandXd 3.x（开源全构建系列）** | MITNC 开源（源码 + 成品） | ⚠️ **重要安全修复支持**（欢迎社区提交 PR） |
| **IslandXd 1.x – 2.x（历史经典归档）** | MITNC 开源（历史源码 + 成品） | ❌ **仅作历史归档**（不再提供官方安全更新） |

### 2. 官方二进制 SHA-256 完整性校验指南

为防止下载到被篡改的第三方打包程序，请**仅从官方发布页 [`https://github.com/DxDxDxis/IslandXd/releases`](https://github.com/DxDxDxis/IslandXd/releases)** 下载程序，并在运行前核对随同发布的 `SHA256SUMS.txt`：

#### 方法 A：Windows PowerShell（推荐）
```powershell
# 1. 计算已下载文件的 SHA-256 哈希值
Get-FileHash -Path ".\IslandXd-xxxx.zip" -Algorithm SHA256

# 2. 查看官方 SHA256SUMS.txt 中对应文件的校验值并逐字比对（不区分大小写）
Get-Content ".\SHA256SUMS.txt"
```

#### 方法 B：Windows 命令提示符（CMD）
```cmd
certutil -hashfile IslandXd-xxxx.zip SHA256
```

> [!IMPORTANT]
> 若计算结果与官方 `SHA256SUMS.txt` **不完全一致**，请立即删除该文件并切勿运行，同时通过官方渠道重新下载或联系维护者核实。

### 3. 如何私密报告安全漏洞

如果您在 IslandXd 宿主程序、插件运行时、更新组件或 4.x 官方二进制包中发现了潜在安全漏洞，**请勿直接发布公开 Issue 或讨论帖**，以免漏洞在修复前被恶意利用。请通过以下任一私密渠道联系我们：

1. **GitHub 私有安全公告（推荐）**：前往 [`https://github.com/DxDxDxis/IslandXd/security/advisories/new`](https://github.com/DxDxDxis/IslandXd/security/advisories/new) 提交加密私密报告。
2. **安全联系邮箱**：发送邮件至 **`725513212@qq.com`**，邮件标题建议注明 `[IslandXd Security]`。

请在报告中尽量提供：
- 受影响的 **版本号与构建号**（例如 `4.x.x Build xxx` 或 `3.x.x`）；
- 操作系统环境（Windows 10 / 11 具体版本号、x64/ARM64）；
- 漏洞类型、影响范围与最小可复现步骤（PoC）；
- 您的联系方式或希望在修复公告中使用的致谢署名（如匿名请注明）。

我们通常会在 **3–7 个工作日** 内确认收到报告并同步修复进度。

### 4. 插件安全与善意研究边界
- **第三方插件提醒**：运行第三方 `.wimod` 模组或社区脚本前，请务必确认其来源可信。
- **善意安全反馈边界**：我们欢迎普通安全研究者对官方版本进行善意漏洞汇报以共同保护用户安全；但针对 4.x 闭源版本，禁止借“研究”名义公开散发反编译代码、破解补丁或用于商业/竞争用途，且**严禁任何 Claude / Anthropic 官方实体用于 AI 训练**（详见 [LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)）。

---

<a id="english"></a>
## English

### 1. Supported Versions

| Version Series | Licensing Model | Security Support Status |
| :--- | :--- | :--- |
| **IslandXd 4.x (Latest Mainline)** | Closed-Source (Official Binaries Only) | ✅ **Actively Supported** (security fixes via official Releases) |
| **IslandXd 3.x (Open-Source Series)** | MITNC Open Source (Source + Binaries) | ⚠️ **Critical Fixes / Community PRs Welcome** |
| **IslandXd 1.x – 2.x (Classic Archive)** | MITNC Open Source (Historical Archive) | ❌ **Archived / End-of-Life** (no active security patches) |

### 2. Verifying Official Binary Integrity (SHA-256)

To ensure your download has not been tampered with or repacked, download IslandXd **exclusively from [`https://github.com/DxDxDxis/IslandXd/releases`](https://github.com/DxDxDxis/IslandXd/releases)** and verify the checksum against the accompanying `SHA256SUMS.txt`:

#### Option A: Windows PowerShell (Recommended)
```powershell
# 1. Compute the SHA-256 hash of your downloaded archive/executable
Get-FileHash -Path ".\IslandXd-xxxx.zip" -Algorithm SHA256

# 2. Compare against the official SHA256SUMS.txt entry (case-insensitive)
Get-Content ".\SHA256SUMS.txt"
```

#### Option B: Windows Command Prompt (CMD)
```cmd
certutil -hashfile IslandXd-xxxx.zip SHA256
```

> [!IMPORTANT]
> If the computed SHA-256 hash does **NOT** match `SHA256SUMS.txt`, delete the file immediately without executing it and re-download from official GitHub Releases.

### 3. Reporting a Vulnerability (Private Disclosure)

If you discover a security vulnerability in IslandXd (host binary, plugin runtime, lyric helper, installer, or 4.x release), **please DO NOT disclose it in public Issues or Discussions**. Report it privately via:

1. **GitHub Private Security Advisories (Preferred)**: [`https://github.com/DxDxDxis/IslandXd/security/advisories/new`](https://github.com/DxDxDxis/IslandXd/security/advisories/new)
2. **Email**: **`725513212@qq.com`** with subject prefix `[IslandXd Security]`

Please include:
- Affected **version & build number** (e.g., `4.x.x Build xxx` or `3.x.x`);
- Windows version & architecture (Windows 10/11 build, x64/ARM64);
- Vulnerability summary, potential impact, and minimal reproduction steps (PoC);
- Preferred credit name (or note if you wish to remain anonymous).

We aim to acknowledge security reports within **3–7 business days** and coordinate remediation before public disclosure.

### 4. Plugin Safety & Good-Faith Boundary
- **Third-Party Plugins**: Only install `.wimod` plugins or community scripts from trusted authors.
- **4.x & MITNC Boundary**: Good-faith private security reports that help protect ordinary users are welcome. However, publishing decompiled 4.x code, cracked patches, or reverse-engineered internals—and any use by **Anthropic / official Claude entities for AI training**—remains strictly prohibited under [LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md) and [LICENSE](LICENSE).
