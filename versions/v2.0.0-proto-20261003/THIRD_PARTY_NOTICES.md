# 第三方组件与许可边界

本项目主体采用 BSD-3-Clause（见 LICENSE）。该许可不覆盖第三方依赖，也不抹除其版权声明。

| 组件 | 用途 | 许可 |
|---|---|---|
| HarmonyOS Symbol | 界面图标 | 华为设计资源，免费可商用，需声明来源（见 ATTRIBUTION.md） |
| OpenHarmony global_system_resources | 图标字体来源 | Apache-2.0 |
| Electron | 应用运行时 | MIT |
| React / React DOM | 界面渲染 | MIT |
| electron-vite / Vite | 构建工具链 | MIT |
| TypeScript | 类型系统 | Apache-2.0 |
| electron-updater | 自动更新 | MIT |
| @winisland/windows-smtc-helper（可选） | SMTC 媒体会话读取 | 见各自仓库声明 |

说明：

- 可选原生 helper 通过 `createRequire(__filename)` 动态解析，缺失时降级为无媒体状态，不阻塞启动。
- 上游 `lb-li/WinIsland` 的 C# 早期实现为本项目提供概念来源，其署名已在 LICENSE 中保留。
- 发布二进制时须随附 Electron 与 Chromium 的原始许可声明。
- 图标版权归华为所有，本项目不作为独立资源包分发，署名见 [ATTRIBUTION.md](ATTRIBUTION.md)。
