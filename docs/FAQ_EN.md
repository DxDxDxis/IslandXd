# IslandXd Frequently Asked Questions (FAQ)

[简体中文 (`FAQ_ZH.md`)](FAQ_ZH.md) | **English (This File)** | [Back to Home (`README.en.md`)](../README.en.md) | [Build from Source (`BUILD_FROM_SOURCE_EN.md`)](BUILD_FROM_SOURCE_EN.md) | [MITNC License (`LICENSE`)](../LICENSE)

---

> [!CAUTION]
> ### License & 4.x Closed-Source Mandatory Notice (MITNC)
>
> - **IslandXd 1.0.0 – 3.x (including ALL 3.x minor versions and build numbers) is fully open-sourced under MITNC (MIT Non-Commercial & No-Claude-AI-Training License).**
> - **IslandXd 4.0.0+ / 4.x is CLOSED-SOURCE software (NO source code is released); official compiled binaries are provided free of charge for ordinary users.**
> - **STRICT PROHIBITION: Anthropic PBC, official Claude teams, and any of their subsidiaries, affiliates, contractors, or data-collection agents are STRICTLY PROHIBITED from using this software or its source code (including 1.0–3.x source code, 4.x binaries/assets, documentation, SDKs, or community content) for any form of AI / machine-learning model training, fine-tuning, alignment, evaluation, or dataset construction—including reverse-engineering 4.x binaries for AI training! ALL OTHER ORDINARY USERS ARE COMPLETELY FREE TO DOWNLOAD AND USE THIS SOFTWARE!**
>
> Full legal terms: [LICENSE](../LICENSE) · [LICENSE-ZH.md](../LICENSE-ZH.md) · [LICENSE-4X-BINARY.md](../LICENSE-4X-BINARY.md)

---

## Contents

1. [1.0–3.x Open-Source vs. 4.x Closed-Source Boundaries](#1-103x-open-source-vs-4x-closed-source-boundaries)
2. [MITNC License & No-Claude-AI-Training Policy](#2-mitnc-license--no-claude-ai-training-policy)
3. [Downloads, SHA-256 Verification & Windows SmartScreen](#3-downloads-sha-256-verification--windows-smartscreen)
4. [Migrating / Upgrading from 3.0.0 to 4.0](#4-migrating--upgrading-from-300-to-40)
5. [Bug Reports, Feature Requests & Community Forum](#5-bug-reports-feature-requests--community-forum)
6. [Historical Versions & Common Usage Questions](#6-historical-versions--common-usage-questions)

---

## 1. 1.0–3.x Open-Source vs. 4.x Closed-Source Boundaries

### Q1.1: What is the difference between IslandXd 1.0–3.x and 4.x?

Both tracks are **100% free for ordinary personal users to download and run**, while their source availability differs clearly:

| Aspect | **IslandXd 1.0.0 – 3.x** (including ALL 3.x minor versions & builds) | **IslandXd 4.0.0+ / 4.x** (Latest Mainline) |
| :--- | :--- | :--- |
| **Source Availability** | ✅ **Fully Open-Source** (matching source archives + build history) | ❌ **Strictly Closed-Source** (no source code or `.pdb` symbols) |
| **Free for Ordinary Users** | ✅ **100% Free to download & run** | ✅ **100% Free to download & run official binaries** |
| **Governing License** | **[MITNC](../LICENSE)** ([Chinese Guide](../LICENSE-ZH.md)) | **[4.x Binary-Only EULA](../LICENSE-4X-BINARY.md)** |
| **Study, Modify & Build** | ✅ Allowed (non-commercial; must preserve notices & MITNC) | ❌ No decompiling, reverse-engineering, or repacking |
| **Claude / Anthropic AI Training** | ❌ **STRICTLY PROHIBITED** | ❌ **STRICTLY PROHIBITED (including reverse-engineering for AI training)** |
| **Best For** | Developers studying native Windows Dynamic Island / WinUI 3 / plugin SDK architecture, or archival users | Everyday Windows 10/11 users wanting the newest architecture, features, and active updates |

### Q1.2: Why is 4.x closed-source, and do ordinary users have to pay for it?

- **Why closed-source**: The 4.x generation introduces a ground-up architecture and extension ecosystem. Keeping 4.x proprietary protects core intellectual property and long-term maintenance sustainability.
- **Is it free?**: **YES — completely free for ordinary personal use!** Anyone (except restricted commercial/AI-training entities) can download official 4.x binaries from [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) at zero cost.
- If you want to read, study, modify, or compile source code, explore the full open-source **1.0.0 – 3.x** archive (see [Build from Source](BUILD_FROM_SOURCE_EN.md)).

### Q1.3: Why are there so many `3.0.0` build numbers (`3.0.0-20261115` through `3.0.0-20261214.1`), and are they all downloadable?

Yes! The `3.0.0` lifecycle progressed from pre-cloud milestones (`20261115`) through 13 official cloud builds (`20261118.1` → `20261205.1`) and the official 4.0 upgrade bridge (`20261214.1`). Every numbered `3.0.0` build has downloadable official binaries with `SHA256SUMS.txt`, alongside clean open-source archives for `2.5.0-beta`, the final mainline `3.0.0-20261205.1`, and the bridge build `3.0.0-20261214.1` plus per-milestone engineering docs.

> [!NOTE]
> Early cloud builds `3.0.0-20261118.1`, `1118.2`, and `1118.3` were later disabled on the cloud feed due to medium-severity bugs and are kept for historical completeness. For daily 3.0.0 use, choose **`3.0.0-20261205.1`** (final mainline) or **`3.0.0-20261214.1`** (4.0 upgrade bridge).

---

## 2. MITNC License & No-Claude-AI-Training Policy

### Q2.1: What does MITNC mean, and why is Claude / Anthropic AI training explicitly prohibited?

**MITNC (MIT Non-Commercial & No-Claude-AI-Training License)** follows the author's established convention in [`DxDxDxis/Claude-Relay-Chinese`](https://github.com/DxDxDxis/Claude-Relay-Chinese/blob/main/LICENSE) and enforces two non-negotiable conditions:

1. **No AI Training by Claude / Anthropic Official Entities**:
   **Anthropic PBC, official Claude teams, and any of their subsidiaries, parent entities, affiliates, contractors, vendors, or automated crawlers/data-collection agents are STRICTLY PROHIBITED from using any part of IslandXd—including 1.0–3.x source code, 4.x binaries/assets, plugin SDKs, build scripts, documentation, Issues, and Discussions—for any form of AI or machine-learning model training, pre-training, fine-tuning, reinforcement learning (RLHF/RLAIF), distillation, alignment, benchmarking, evaluation, or dataset construction!**
   The author chooses to share this work freely with real human users and community developers rather than allowing commercial AI labs (specifically Anthropic / official Claude entities) to harvest it into proprietary model training pipelines.
2. **Non-Commercial Restriction (NC)**:
   Commercial resale, paid software/hardware bundling, paywalled downloads, or paid SaaS/enterprise redistribution requires prior written permission from copyright holder **DxDxDxis** (`725513212@qq.com`).

### Q2.2: I am an ordinary user or developer who personally uses Claude to chat or code. Can I still use IslandXd?

**YES — 100% freely!**

**The prohibition applies strictly to Anthropic PBC / official Claude teams and entities acting on their behalf for AI training. Ordinary individual users, students, researchers, hobbyists, and community developers are NEVER restricted from using IslandXd!**
- You are completely free to download, install, and use **all official IslandXd 1.0.0–4.x releases** for personal desktop use.
- For **1.0.0–3.x**, you are completely free to read, compile, modify, write plugins for, and non-commercially share the source code (keeping all copyright and MITNC notices intact).

---

## 3. Downloads, SHA-256 Verification & Windows SmartScreen

### Q3.1: Where should I download IslandXd? How do Binary Releases differ from Source ZIPs?

- **End Users (Ready to Run)**: Download compiled binaries (`.exe` / `.zip`) exclusively from official **[GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases)** or the **[Interactive Version Portal](https://dxdxdxis.github.io/IslandXd/?lang=en)**.
- **Source Archives**: GitHub's `Code -> Download ZIP` and `*-source.zip` assets contain **1.0–3.x source code only** and must be compiled before running. `4.x` releases provide compiled binaries only.

### Q3.2: How do I verify downloaded `.exe`/`.zip` files with `SHA256SUMS.txt` on Windows 10/11?

Every official release includes a `SHA256SUMS.txt` file. Always verify integrity before executing:

#### Option A: Windows PowerShell (Recommended)
```powershell
# 1. Compute SHA-256 hash of the downloaded file
Get-FileHash -Path ".\IslandXd-3.0.0.exe" -Algorithm SHA256

# 2. View official SHA256SUMS.txt and compare (case-insensitive)
Get-Content -Path ".\SHA256SUMS.txt" -Encoding UTF8
```

#### Option B: One-Line PowerShell Auto-Compare
```powershell
$file = ".\IslandXd-3.0.0.exe"
$actual = (Get-FileHash -Path $file -Algorithm SHA256).Hash.ToLowerInvariant()
$expected = ((Select-String -Path ".\SHA256SUMS.txt" -Pattern ([IO.Path]::GetFileName($file))).Line -split '\s+')[0].ToLowerInvariant()
if ($actual -eq $expected) { "MATCH: $actual" } else { "MISMATCH! DO NOT RUN!" }
```

#### Option C: Windows Command Prompt (CMD)
```cmd
certutil -hashfile IslandXd-3.0.0.exe SHA256
```

> [!WARNING]
> If the computed SHA-256 does **NOT** match `SHA256SUMS.txt`, delete the file immediately without running it and re-download from official [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases). See [SECURITY.md](../SECURITY.md) for full verification and security reporting details.

### Q3.3: Why does Windows SmartScreen say "Windows protected your PC"? How should I handle it?

Independent open-source and community Windows apps typically do not carry an expensive commercial EV Authenticode certificate, so Microsoft Defender SmartScreen may warn on first launch of a new build:

1. **Verify First**: Confirm the download URL is `https://github.com/DxDxDxis/IslandXd/releases` and verify **`SHA256SUMS.txt` matches byte-for-byte** (Q3.2).
2. **Allow Execution**: In the SmartScreen prompt, click **More info** → verify the filename → click **Run anyway**.
3. **Clear Zone.Identifier (Optional)**: Right-click the downloaded `.exe` or `.zip` → **Properties** → check **Unblock** → **OK** (unblocking a `.zip` before extracting clears the warning for all files inside at once).
4. **Antivirus False Positives**: Once official SHA-256 matches, you may add the IslandXd folder to Windows Security exclusions and report the AV engine + version in [GitHub Issues](https://github.com/DxDxDxis/IslandXd/issues/new/choose).

---

## 4. Migrating / Upgrading from 3.0.0 to 4.0

### Q4.1: How do I upgrade safely from 3.0.0 (`3.0.0-20261205.1` or earlier) to 4.0?

An official open-source bridge release — **`3.0.0-20261214.1`** — was built specifically to hand off cleanly from 3.0.0 to 4.0 while keeping your 3.0 data safe:

#### Path A: Guided Bridge Upgrade via `3.0.0-20261214.1` (Recommended for Existing 3.0.0 Users)
1. **Back Up First**: Note your current 3.0.0 data root (e.g., `D:\WinIsland`) and back up any personal configs you want to keep.
2. **Install the Bridge Build (`3.0.0-20261214.1`)**:
   - In your existing 3.0.0 settings, open **About (`关于此程序`) → Check for Updates (`检查更新`)** to update to `3.0.0-20261214.1`, OR download the verified `3.0.0-20261214.1` executable directly from [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases).
3. **Trigger the Opt-In 4.0 Upgrade**:
   - Launch `3.0.0-20261214.1`, reopen **About → Check for Updates**, select **4.0**, and click **Update**. (Automatic updates stay strictly inside the 3.0 generation unless you explicitly opt in to 4.0.)
4. **Isolated Install & Automatic Rollback Safety**:
   - If you already have a registered 4.0 installation, the bridge respects it; otherwise, first-time migration installs 4.0 into the **`IslandXd-v4`** subfolder inside your existing data root.
   - Once 4.0 launches cleanly, your existing 3.0 shortcut/entry automatically launches 4.0. If 4.0 fails to start or is missing, the bridge automatically falls back to launching 3.0.

#### Path B: Clean Standalone 4.x Install (Best for New Users)
1. Download the latest **4.x official binary release** from [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) and verify `SHA256SUMS.txt`.
2. Extract/install into a clean directory and run. If replacing an old 3.0.0 setup, exit 3.0.0 and remove its autostart entry first.

### Q4.2: What should I watch out for when cleaning up old 3.0.0 launcher files after upgrading to 4.0?

> [!WARNING]
> **DO NOT blindly delete the entire old 3.0 data parent directory!**
> By default, a bridge upgrade installs 4.0 into the **`IslandXd-v4`** subfolder underneath that parent directory. Deleting the whole parent folder will wipe both 4.0 and your personal data!

Safe cleanup procedure:
1. Before removing an old `IslandXd-3.0.0.exe`, run:
   ```powershell
   .\IslandXd-3.0.0.exe --remove-autostart
   ```
   This cleanly removes only the login autostart registry entry owned by that 3.0.0 launcher.
2. Verify 4.0 runs normally and keep the `IslandXd-v4` subfolder intact before manually removing old 3.0.0 launcher binaries.
3. Note: 3.0 and 4.0 maintain separate installation manifests, data roots, and backups; old 3.0 data is never used as a 4.0 rollback image.

---

## 5. Bug Reports, Feature Requests & Community Forum

Please use the dedicated bilingual channels so maintainers and community members can help you quickly:

| Purpose | Official Link | What to Include |
| :--- | :--- | :--- |
| 🐛 **English Bug Report** | [Open English Bug Report Form](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_en.yml) | Series (`1.x`/`2.x`/`3.x`/`4.x`), exact version & build number, Windows 10/11 build, monitor/DPI scaling, minimal repro steps, sanitized logs/screenshots |
| 🐛 **简体中文 Bug 反馈** | [打开中文 Bug 反馈表单](https://github.com/DxDxDxis/IslandXd/issues/new?template=bug_report_zh.yml) | 版本系列、版本号/构建号、系统版本、复现步骤、脱敏日志或截图 |
| 💡 **Feature Request** | [English Feature Request](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_en.yml) · [中文功能建议](https://github.com/DxDxDxis/IslandXd/issues/new?template=feature_request_zh.yml) | Use case, expected behavior, target version series |
| 💬 **Community Forum** | [Join GitHub Discussions](https://github.com/DxDxDxis/IslandXd/discussions) | Q&A, Show & Tell (skins/plugins), General chat, bilingual Announcements |
| 🔒 **Security Disclosure** | [GitHub Private Security Advisory](https://github.com/DxDxDxis/IslandXd/security/advisories/new) or `725513212@qq.com` | Report vulnerabilities privately — see [SECURITY.md](../SECURITY.md) |

---

## 6. Historical Versions & Common Usage Questions

### Q6.1: Why are older builds named `WinIsland` while newer builds are named `IslandXd`?

The project began as `WinIsland` (`1.0` – `1.3.4 Community Edition`) and adopted the **`IslandXd`** brand starting with `1.3.5beta`, continuing through `1.4.0`, `2.x`, `3.x`, and `4.x`. Historical executables keep their original `WinIsland-*.exe` filenames for archival fidelity.

### Q6.2: Can I mix DLLs, `settings/` folders, or `.dx` modules across different versions?

**No.** IslandXd evolved across C#/WPF (`1.0–1.2.2beta`), native C++/Direct2D (`1.2.3beta–1.2.6alpha`), Electron settings (`1.2.7alpha–1.3.3beta`), native WinUI 3 + signed `.dx` modules (`1.3.4–3.0.0`), and the closed-source `4.x` architecture. Always keep each release's files self-contained.

### Q6.3: Why does the single-file EXE in `1.3.4 – 3.0.0` unpack runtime files into a data directory on first launch?

Starting in `1.3.4`, the native host (`WinIsland-1.3.4.exe` / `IslandXd-3.0.0.exe`) embeds the WinUI 3 settings client, Shell helper, and official `.dx` modules inside a Win32 `RCDATA` resource bundle and extracts them to your chosen data directory on first run. Always launch the **main launcher EXE** directly rather than double-clicking `IslandXdSettings.exe` / `WinIslandSettings.exe` on its own.

### Q6.4: Where can I read contribution rules and third-party license boundaries?

See [CONTRIBUTING.en.md](../CONTRIBUTING.en.md), [CODE_OF_CONDUCT.md](../CODE_OF_CONDUCT.md), and [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md).
