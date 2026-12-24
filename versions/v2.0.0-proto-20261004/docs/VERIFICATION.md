# 验证状态与已知限制

本文说明本项目哪些部分经过验证、哪些没有。目的是避免把"类型检查通过"误当成"能跑"。

## 已验证

| 项目 | 结果 |
|---|---|
| 主进程类型检查（`tsconfig.node.json`） | 通过 |
| 渲染进程类型检查（`tsconfig.web.json`） | 通过 |
| 领域逻辑与持久化测试 | 76 项通过 |
| 仓库自校验（`scripts/verify-repo.ts`） | 48 项通过 |

测试覆盖：设置迁移与非法补丁拒绝、损坏文件恢复、形态状态机与面板循环、LRC 解析与歌词定位、天气码映射、番茄钟完整生命周期、剪贴板去重与置顶保护、系统图标选择、性能百分比钳制。

## 未验证

以下项目**没有**在真实 Windows 环境上执行过，属于未验证状态：

1. **真实构建**：未执行过 `electron-vite build`。开发环境缺少完整的原生依赖链，构建工具链未能跑通。
2. **真实启动**：未启动过 Electron 应用。Electron 是 Windows GUI 程序，开发环境为无显示的 Linux 容器，无法验证窗口渲染。
3. **UI 实际渲染效果**：弹簧过渡、主色调提取、面板切换动画、精灵图注入均未经过视觉验证。
4. **Windows 专有行为**：`setAlwaysOnTop('status')`、`setVisibleOnAllWorkspaces`、`setIgnoreMouseEvents` 在真实 Windows 上的表现未验证。
5. **原生 helper**：SMTC 媒体会话、音量/亮度/蓝牙/电源控制在没有 helper 时会降级为空状态。真实 helper 的接入未验证。
6. **天气接口**：Open-Meteo 请求未在联网环境下实测，仅做了请求构造与响应归一化的单元测试。

## 首次运行建议

按顺序做这几件事：

```bash
npm install
npm run typecheck
npm run test
npm run dev
```

若 `npm run dev` 遇到问题，优先检查：

- `ELECTRON_RENDERER_URL` 是否被正确注入（dev 模式靠它加载 dev server，未注入则回退到 `out/renderer/island.html`，此时需先 `npm run build`）。
- Electron 二进制是否下载成功（`--ignore-scripts` 安装会导致缺失，需重装）。
- Windows 上透明窗口需要开启硬件加速，否则 `transparent: true` 可能失效。

## 已修复的真实缺陷

以下缺陷是在自查中发现并修复的，记录在此以免回归：

1. **面板切换不重算窗口尺寸**：`setPanel` / `cyclePanel` 只广播快照而未调用 `applyBounds`，导致窗口尺寸停留在上一个面板，内容被裁切。核心交互路径上必然触发。
2. **通知停留计时被反复重置**：渲染层 `useEffect` 依赖整个 runtime 对象，性能采样每 2 秒推送就会重建该对象，清除并重建定时器，队首通知可能永不到期。已改为依赖通知 ID 序列与停留时长。
3. **悬浮态渲染完整面板**：紧凑形态高度仅约 100px，却渲染了总览面板的全部内容。已拆分出 `CompactBar`，按形态决定内容粒度。
4. **设置窗口未被创建**：`settings.tsx` 存在但没有任何窗口加载它，托盘"设置"项只是展开了灵动岛。已补 `settingsWindow.ts`。
5. **dev 模式拿不到 dev server 地址**：主进程只传了 `rendererFile`，未读 `ELECTRON_RENDERER_URL`。
6. **窗口尺寸与 DOM 尺寸可能不一致**：`clampToDisplay` 钳制后的尺寸未回传渲染层。已把实际尺寸纳入 `IslandSnapshot`，渲染层不再自行推导。
