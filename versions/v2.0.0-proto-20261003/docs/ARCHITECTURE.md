# 架构说明

## 分层

```text
shared  ← 无运行时依赖的类型契约，三方共享
  ↑
main    ← 领域服务与系统边界
  ↑
preload ← contextBridge 白名单
  ↑
renderer← React 视图
```

依赖方向单向向下。`shared/` 不 import Electron、不 import React，因此可以被主进程、preload、渲染进程与插件 SDK 同时引用而不产生循环。

## IPC 契约

`shared/ipc-contract.ts` 定义三张映射表：

- `IpcRequestMap`：通道 → 请求类型
- `IpcResponseMap`：通道 → 响应类型
- `IpcEventMap`：事件通道 → 载荷类型

主进程注册器 `HandlerRegistry` 由 `IpcChannel` 索引，preload 调用器由同一张表推导。新增通道时三处同时编辑，遗漏任何一处都会编译失败。

## 形态状态机

```text
idle ──→ compact ──→ expanded
  │         │            │
  └──→ notification ←────┘
```

`ISLAND_MORPH_TRANSITIONS` 声明合法迁移。`idle → expanded` 被显式禁止，避免浮层在没有用户意图的情况下突然放大。尺寸由 `metricsFor(morph, layout)` 推导，渲染层只消费快照。

## 快照与事件

窗口服务持有权威状态并产生 `IslandSnapshot`（含自增 `revision`）。渲染层以快照为唯一渲染依据，不自行推断形态。这消除了主进程与渲染层状态不一致这类最难复现的 bug。

## 设置

```text
读取 → migrate(版本链) → normalize(补默认值) → validate
写入 → validate → 临时文件 → renameSync 原子替换 → 通知订阅者
```

- 迁移是显式函数链，不做隐式猜测。
- 校验失败保留上一个有效值，错误写入 `lastIssues()`。
- 文件损坏时回退默认值并留下诊断记录，不崩溃。

## 插件

```text
discover → validate manifest → quarantined | discovered
                                     ↓ grant(capabilities)
                                  granted
                                     ↓ start()
                        activate() → running | failed
```

- 能力是**申请**与**授予**两件事，宿主可只授予清单声明的子集。
- 未授予的能力在 `context.api` 上是 `null`，插件需做空值守卫。
- `http` 受 `network.allowDomains` 约束，仅 `https`，域名精确或子域匹配。
- `activate` 抛错即标记 `failed` 并保留错误信息，不影响宿主与其他插件。

## 降级策略

SMTC 原生 helper 通过 `createRequire` 动态解析。缺失时 `resolveSmtcBridge()` 返回 `null`，媒体服务降级为空会话而不是启动失败。这条原则适用于所有可选原生依赖。
