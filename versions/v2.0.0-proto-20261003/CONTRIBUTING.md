# 贡献指南

## 提交前

```bash
npm run typecheck
npm run test
npm run verify
```

三项全绿才可提交。CI 在 Windows 上跑 Node 20 与 22 两个版本。

## 代码约定

- 每行不超过 120 字符（校验脚本在 160 处报警）。
- 公开函数与类型带 JSDoc，说明意图而非复述代码。
- 新增 IPC 通道时同步改 `shared/ipc-contract.ts`、主进程注册器与 preload 暴露。
- 新增设置字段时同步改 schema、默认值、迁移链与校验。

## 禁止

- 提交 `out/`、`dist/`、`node_modules/` 或任何二进制产物。
- 关闭 `contextIsolation` 或 `sandbox`。
- 在 preload 里外泄 `ipcRenderer`、`require` 或文件系统路径。
- 把历史版本的 exe/dll 当作源码提交。

## 报告问题

提供版本、Node 版本、Windows 版本、DPI 与显示器配置、最短复现步骤、已脱敏日志。
