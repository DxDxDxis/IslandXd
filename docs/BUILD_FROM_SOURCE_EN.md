# Building IslandXd 1.0 – 3.x from Source

[简体中文 (`BUILD_FROM_SOURCE_ZH.md`)](BUILD_FROM_SOURCE_ZH.md) | **English (This File)** | [Back to Home (`README.en.md`)](../README.en.md) | [FAQ (`FAQ_EN.md`)](FAQ_EN.md) | [MITNC License (`LICENSE`)](../LICENSE)

---

> [!CAUTION]
> ### Open-Source Scope & MITNC Compliance Notice
>
> - **This guide covers ONLY the open-source IslandXd `1.0.0 – 3.x` first-party source trees (including `2.5.0-beta`, `3.0.0-20261205.1` mainline, and the `3.0.0-20261214.1` upgrade bridge).**
> - **IslandXd `4.0.0+ / 4.x` is CLOSED-SOURCE software; its source code is proprietary and NOT included in this repository.**
> - **STRICT PROHIBITION: Anthropic PBC, official Claude teams, and any of their subsidiaries, affiliates, contractors, or data-collection agents are STRICTLY PROHIBITED from using this software or its source code for any form of AI / machine-learning model training, fine-tuning, alignment, evaluation, or dataset construction. ALL OTHER ORDINARY USERS ARE COMPLETELY FREE TO DOWNLOAD, STUDY, COMPILE, MODIFY, AND SHARE 1.0–3.x SOURCE CODE FOR NON-COMMERCIAL PURPOSES!**
>
> Full legal terms: [LICENSE](../LICENSE) · [LICENSE-ZH.md](../LICENSE-ZH.md) · [THIRD_PARTY_NOTICES.md](../THIRD_PARTY_NOTICES.md)

---

## 1. Architecture Eras & Required Toolchains

IslandXd evolved across four distinct tech stacks from `1.0` to `3.x`. Check which era your chosen source archive belongs to before installing dependencies:

| Era | Versions | Stack | Required Windows x64 Toolchain |
| :--- | :--- | :--- | :--- |
| **Era A — C# / WPF Prototypes** | `1.0` – `1.2.2beta` | C# / .NET / WPF | Windows 10/11, PowerShell 5.1+, .NET Framework 4.8 / .NET SDK (per `build.ps1`) |
| **Era B — Pure Native C++20 + Qt Lyric Helper** | `1.2.3beta` – `1.2.6alpha-c2` | C++20 / Win32 / Direct2D / QuickJS-NG / miniz / Qt 6.8.3 (`lyric-helper`) | Visual Studio 2022 (MSVC x64 + Windows 11 SDK); CMake + NMake + Qt 6.8.3 if rebuilding `lyric-helper` |
| **Era C — C++20 Host + Electron Settings** | `1.2.7alpha` – `1.3.3beta` (plus `2.0.0` Electron/React track) | C++20 host + TypeScript / Electron (`44.x` / `33.x`) | Visual Studio 2022 (MSVC x64 + Windows 11 SDK), Node.js 20/22 LTS & npm, Python 3.10+ |
| **Era D — C++20 Host + Native WinUI 3 + `.dx` Modules** | `1.3.2alpha-winUI` / `1.3.4` – `2.5.0-beta` – **`3.0.0-20261205.1`** / **`3.0.0-20261214.1`** | C++20 Win32/D2D host + C++/WinRT WinUI 3 settings + Shell/Dock + 9 official `.dx` modules | Visual Studio 2022 Build Tools (**MSVC v143 x64** + **Windows 11 SDK `10.0.22621+`**), Python 3.10+, PowerShell 5.1 / 7+; full WinUI 3 rebuild also requires Windows App SDK & `cppwinrt` |

> [!TIP]
> **Use an ASCII-Only Build Path**: MSVC, NMake, `rc.exe`, and CMake can fail on non-ASCII characters or spaces in directory names. Extract source archives into a short ASCII path such as `C:\dev\IslandXd-3.0.0`.

---

## 2. Recommended Mainline Build: `2.5.0-beta` & `3.0.0` (C++20 + WinUI 3)

### 2.1 Prerequisites
1. **Download Clean Source**: Grab the verified `*-source.zip` for your target build (e.g., `3.0.0-20261205.1` mainline or `3.0.0-20261214.1` bridge) from [GitHub Releases](https://github.com/DxDxDxis/IslandXd/releases) and verify its digest against `SHA256SUMS.txt`.
2. **Install Visual Studio 2022 (or Build Tools)** with the **Desktop development with C++** workload:
   - MSVC v143 x64/x86 C++ build tools (`VC\Auxiliary\Build\vcvars64.bat`)
   - Windows 11 SDK (**`10.0.22621.0` or newer**)
   - CMake / MSBuild tools
3. **Install Python 3.10+** on `PATH` (used by `tools/generate_version.py`, `settings-winui/prepare.py`, and `tools/verify-release-v3.py`).
4. **Tool Path Parameter (`-BuildTools`)**:
   - `source/build.ps1` auto-detects Visual Studio via `vswhere.exe`. If installed in a custom location, pass `-BuildTools "C:\Program Files\Microsoft Visual Studio\2022\BuildTools"`. (Any reference to `E:\WinIslandBuildTools` inside legacy script defaults was the author's local machine path—override it with your own path.)

### 2.2 Fast Native C++ Host Rebuild (Reusing Prebuilt WinUI 3 & Signed `.dx` Runtime)

When modifying or studying the C++20 host (`source/`), QuickJS-NG plugin runtime, media/notification hooks, hotkeys, or upgrade bridge, you can rebuild the standalone host EXE while embedding an existing `release/` runtime bundle (WinUI 3 settings + Shell + signed modules):

```powershell
# Move to your ASCII source directory (e.g., 3.0.0-20261205.1 or 3.0.0-20261214.1)
Set-Location C:\dev\IslandXd-3.0.0

# 1. Optional: point explicitly to your Visual Studio Build Tools root
$vsRoot = "C:\Program Files\Microsoft Visual Studio\2022\BuildTools"

# 2. Build the C++20 native host into an isolated output directory
& .\source\build.ps1 `
    -BuildTools $vsRoot `
    -RuntimeDirectory (Join-Path $PWD 'release') `
    -OutputDirectory (Join-Path $PWD 'local-rebuild')
```

- Pass `-IncludeTests` to also compile local native test fixtures.
- For the **`3.0.0-20261214.1` bridge build**, after rebuilding the launcher and updater cleaner (`local-rebuild\obj\updater\IslandXd-UpdateCleanup.exe`), you can run the bundled static verification script:
  ```powershell
  python -B .\tools\verify-release-v3.py --report .\verification\local-check.json
  ```

### 2.3 Rebuilding the WinUI 3 Settings Client (`settings-winui/`)

Clean source archives strip multi-gigabyte reproducible caches (`dependency-cache/`, `settings-winui/build/`, and auto-generated C++/WinRT headers under `settings-winui/generated/`). To rebuild `IslandXdSettings.exe` from scratch:

1. Provision the official **Windows App SDK** NuGet headers/libs (`appsdk`) and app-local runtime files (`framework`) under `dependency-cache\winui\` per `settings-winui/prepare.py`.
2. Run the WinUI 3 build script (regenerates C++/WinRT projections, compiles with MSVC C++20, and embeds the merged manifest via `mt.exe`):
   ```powershell
   & .\settings-winui\build.ps1 -Configuration Release -BuildTools $vsRoot
   ```
3. Output binary: `settings-winui\build\Release\IslandXdSettings.exe`.

### 2.4 Full `build-release.ps1` & Official `.dx` Module Signing Boundary

> [!IMPORTANT]
> **Official private signing keys are NEVER included in the open-source repository!**
> Running full `build-release.ps1` builds the Shell helper (`tools/build-shell-helper.ps1`), official `.dx` modules (`tools/build-official-modules.py`), WinUI 3 settings client, and C++ host.
> - Official `.dx` signatures rely on the author's private ECDSA P-256 key stored outside the repository.
> - For local development, reuse the already-signed `.dx` modules from the matching official release package, or sign custom experimental modules with your own local test key—never overwrite official signed releases or impersonate official signatures.

---

## 3. Building Historical Eras (`1.x – 2.x`)

### 3.1 `1.2.7alpha – 1.3.3beta` (C++20 Host + Electron/TypeScript Settings)
Requires **Visual Studio 2022 (MSVC x64)** and **Node.js 20/22 LTS**:

```powershell
# 1. Build the Electron + TypeScript settings app (online npm restore)
Push-Location .\settings-electron
npm ci
npm run build
node package.cjs
Pop-Location

# 2. Build the native C++20 host
& .\source\build.ps1 -OutputDirectory (Join-Path $PWD 'local-build')
```
> Note: Historical `build-release.ps1` scripts set `ELECTRON_SKIP_BINARY_DOWNLOAD=1` for an offline `dependency-cache/`. On a clean machine, run standard online `npm ci` first.

### 3.2 `2.0.0` Standalone Electron + React + TypeScript Track (`20261003` / `20261004`)
```powershell
npm ci
npm run build
# Package installer (check exact script name in that version's package.json)
npm run dist
```

### 3.3 `1.2.3beta – 1.2.6alpha-c2` (Native C++20 + Qt 6 Lyric Helper)
- **Host**: Install MSVC x64 + Windows SDK and execute the version's `build.ps1` (`cl.exe` + `rc.exe`, compiling `src/` plus vendored `quickjs-ng` / `miniz`).
- **Lyric Helper (`lyric-helper`, starting in `1.2.4beta_2`)**: Install **Qt 6.8.x (MSVC x64)** and **CMake**, then run `build-qcloud.ps1` from an ASCII staging path with `-BuildTools`, `-QtRoot`, and `-CMake`.

### 3.4 `1.0 – 1.2.2beta` (Early C# / WPF Builds)
- Run the root `build.ps1` in an environment with .NET / MSBuild / `csc` to generate the standalone executable under `artifacts/`.

---

## 4. MITNC & Third-Party Redistribution Checklist

Before publishing any non-commercial fork, plugin, or community build derived from `1.0.0 – 3.x`:

1. **Preserve MITNC Intact**: Keep [`LICENSE`](../LICENSE) verbatim in every copy or release—including the copyright notice, non-commercial restriction, and **bold No-Claude-AI-Training prohibition**.
2. **Honor Third-Party Licenses**: Include [`THIRD_PARTY_NOTICES.md`](../THIRD_PARTY_NOTICES.md) and upstream license files with binary distributions—especially **Qt 6.8.3 LGPL-3.0 obligations**, the historical **GSAP 3.12.5** notice, QuickJS-NG, miniz, and Chromium/Electron notices.
3. **Zero Secrets or Debug Leakage**: Never commit `.pdb` files, local logs, absolute personal paths, API tokens, or private keys (GitHub Secret Scanning Push Protection is enabled on this repository).
4. **Respect the 4.x Closed-Source Boundary**: Open-source PRs apply strictly to `1.0.0 – 3.x` and repository docs/tooling; 4.x is closed-source.

See [CONTRIBUTING.en.md](../CONTRIBUTING.en.md) for pull request guidelines.
