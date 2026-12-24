# WinIsland Plugin SDK

插件是声明式能力的 JavaScript 模块，宿主按最小授权构造可见 API。

## 清单

`sdk/templates/hello-plugin/manifest.json` 是最小可用清单。字段含义：

| 字段 | 说明 |
|---|---|
| id | 小写标识，插件目录名与之一致 |
| entry | 入口文件名，位于插件目录内 |
| capabilities | 插件**申请**的能力，宿主仍可只授予子集 |
| network.allowDomains | 仅 `https` 且需域名精确匹配或子域匹配 |
| minimumHostApiVersion | 高于宿主版本时插件进入隔离状态，不被加载 |

## 能力

`storage` `http` `notify` `settings.read` `settings.subscribe` `media.control` `window.morph`

未授予的能力在 `context.api` 上为 `null`，插件应在 `activate` 内做空值守卫。

## 生命周期

- `activate(context)`：授予能力后调用，抛错即标记为 `failed` 并保留错误信息。
- `deactivate()`：可选，卸载前调用。

宿主不会向插件暴露 `ipcRenderer`、`require` 或任意文件系统路径。
