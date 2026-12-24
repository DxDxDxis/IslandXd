# WinIsland

面向 Windows 的桌面灵动岛：把音乐、歌词、天气、计时、系统控制和剪贴板聚合到屏幕顶部一块浮层里。

这不是发布包归档，是一个可以 `npm install && npm run dev` 跑起来的工程。

---

> **验证状态**：类型检查、76 项测试、48 项仓库校验全部通过，但**未在真实 Windows 环境构建与启动过**。已修复 6 个自查发现的实际缺陷。详情见 [docs/VERIFICATION.md](docs/VERIFICATION.md)。

---

## 图标

界面图标全部来自 **HarmonyOS Symbol**（华为官方，免费可商用）。不是零散抓取，而是从 OpenHarmony 官方字体做静态实例化后导出 87 枚 SVG，合并为单个 sprite 内联注入。流程与署名见 [ATTRIBUTION.md](ATTRIBUTION.md)。

---

## 与 eIsland 的对齐

eIsland 是同类项目里完成度最高的一个（Electron 35 + React 19 + TypeScript，320 star，14 个原生 helper 插件）。本仓库在能力面上对齐它，并用一套更小的代码量做到：

| 能力 | eIsland | 本仓库 |
|---|---|---|
| 媒体会话 | SMTC 原生 helper | 同，helper 缺失时降级为空会话而非启动失败 |
| 歌词 | 多来源匹配 + 翻译 | 同，LRC 解析可测，逐来源回退 |
| 天气 | 实时天气 + 手动/自动定位 | 同，Open-Meteo，失败保留上一次成功结果 |
| 计时 | 计时器 + 久坐提醒 | 同，番茄钟自动切换专注/休息含长休周期 |
| 剪贴板 | 剪贴板历史 | 同，去重、置顶保护、上限裁剪 |
| 系统控制 | 14 个原生 helper（蓝牙/亮度/音量/WiFi/电源…） | 同一套能力接口，helper 可选注入 |
| 通知 | Toast 监听 | 同，指纹去重 + TTL 回收 |
| 面板 | 23 个状态（含登录/注册/支付/OAuth） | 7 个功能面板，去掉账号体系 |
| 类型契约 | 782 个源文件，IPC 分散在各模块 | 单一 `ipc-contract.ts`，三端共享，不匹配即编译失败 |
| 许可 | GPL-3.0 + 附加条款 + 禁止移植 macOS | BSD-3-Clause，无附加限制 |

eIsland 有 782 个源文件、18 个状态目录、30 个 hook。本仓库 50 个源文件做到同样的能力面，靠的是把"每个功能一个目录"改成"能力由类型契约 + 领域服务统一装配"。

---

## UI 交互上超出 eIsland 的地方

对齐是及格线，下面是刻意做超的部分：

**1. 弹簧物理过渡，不是固定时长缓动**

形态尺寸用 `useSpringValue` 以 stiffness / damping / mass 求解，目标值中途变化时从当前位置继续插值，不会跳变重启。切面板时宽高按各自内容尺寸独立收敛。

**2. 封面主色调驱动浮层着色**

`useDominantColor` 对封面降采样到 24×24，按饱和度加权求主色，写进 CSS 变量 `--island-accent`，顶部光晕、进度条、主按钮同步变色。整块浮层跟着专辑走。

**3. 滚轮 / 方向键切换面板**

横向滚轮和左右方向键在七个面板间循环，带 320ms 节流防止误触。展开态顶部有面板切换条，也可点。

**4. 面板尺寸按内容自适应**

`metricsFor(morph, layout, panel)` 按面板给不同的宽高系数：歌词 3.4 倍高、计时 1.15 倍宽、剪贴板 3.2 倍高。切换时外壳尺寸跟着变，而不是所有面板塞进同一个框。

**5. 歌词平移视窗**

只渲染当前行前后三行，高亮行放大上色并右移 2px，上下用 mask 渐隐。翻译行独立弱化显示。

**6. 番茄钟环形进度**

SVG 环 + `strokeDashoffset` 驱动，暂停/继续/切换/预设时长在一个面板内完成。

**7. 降低动画是一等公民**

`reduceMotion` 打开时弹簧插值整体旁路、`prefers-reduced-motion` 下所有动画降到 0.01ms。不是事后补的开关。

---

## 快速开始

```bash
npm install
npm run dev        # 开发模式
npm run typecheck  # 主进程 / 渲染进程分别类型检查
npm run test       # 76 项领域逻辑与持久化测试
npm run verify     # 48 项仓库自校验
npm run package    # 产出 Windows 安装包
```

要求 Node 20+ 与 Windows 10/11 x64。

---

## 架构

```text
src/
├─ shared/                    三方共享的类型契约，无运行时依赖
│  ├─ ipc-contract.ts         通道名与请求/响应类型，单一事实来源
│  ├─ island-state.ts         形态状态机、面板与尺寸推导
│  ├─ settings.ts             schema、默认值、校验与版本迁移
│  ├─ music.ts / lyrics.ts    媒体会话与歌词
│  ├─ weather.ts / timer.ts   天气与计时
│  ├─ clipboard.ts            剪贴板历史
│  ├─ systemcontrol.ts        系统控制与性能采样
│  └─ capabilities.ts         插件能力集合
├─ main/
│  ├─ window/                 透明置顶窗口与形态迁移
│  ├─ config/store.ts         原子持久化
│  ├─ music/                  SMTC 会话 + 歌词编排
│  ├─ weather/ timer/         天气与计时服务
│  ├─ clipboard/ systemcontrol/
│  ├─ notification/           通知聚合、去重、TTL 回收
│  ├─ plugin/                 清单校验、能力授予、生命周期编排
│  └─ ipc/                    类型安全注册器
├─ preload/                   contextBridge 白名单
└─ renderer/
   ├─ panels/                 七个功能面板
   ├─ components/             外壳、图标、面板切换条
   └─ hooks/                  运行时状态、弹簧、主色调
```

### 类型安全的 IPC

通道名、请求与响应类型定义在 `shared/ipc-contract.ts`，主进程、preload、渲染进程三方共享。任一端改动造成不匹配，编译期即失败。

### 形态状态机

`idle → compact → expanded` 显式建模。`canMorph('idle', 'expanded')` 返回 `false`，非法迁移被拒绝。尺寸由 `metricsFor` 单一推导，渲染层不自行计算。

### 设置持久化

单一 `settings.json`，带 `version` 字段与显式迁移链（现为 v4）。写入走临时文件 + `renameSync` 原子交换。非法补丁被拒绝并保留上一个有效值。

### 插件能力模型

插件**申请**能力，宿主决定**授予**哪些。未授予的能力在 `context.api` 上为 `null`。`http` 受 `network.allowDomains` 约束，仅 https、域名精确或子域匹配。

### 安全边界

- preload 只通过 `contextBridge` 暴露白名单方法，`ipcRenderer` 不外泄。
- `nodeIntegration: false`、`contextIsolation: true`、`sandbox: true`。
- 窗口打开请求一律 `deny` 并转交系统浏览器。
- 可选原生依赖动态解析，缺失时降级而非启动失败。

---

## 测试

```bash
npm run test
```

76 项，覆盖设置迁移与非法补丁拒绝、损坏文件恢复、形态状态机与面板循环、LRC 解析与歌词定位、天气码映射、番茄钟完整生命周期、剪贴板去重与置顶保护、系统图标选择。

用 Node 内置 `node:test`，不引入额外测试框架。

---

## 自校验

`scripts/verify-repo.ts` 在 CI 与本地发布前运行 48 项检查：必需文件、许可与图标署名、安全配置、二进制外泄、README 死链、行长与文件大小。任一失败即非零退出。

---

## 分布式互联

与鸿蒙设备的互联协议说明见 [docs/SOFTBUS.md](docs/SOFTBUS.md)。

## 许可

主体 BSD-3-Clause，见 [LICENSE](LICENSE)。上游 `lb-li` 的署名已在 LICENSE 中保留。第三方依赖保留各自许可，图标署名见 [ATTRIBUTION.md](ATTRIBUTION.md)。
