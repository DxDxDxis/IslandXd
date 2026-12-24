# 图标与资源署名

## 图标来源

本项目的界面图标来自 **HarmonyOS Symbol**，由华为官方提供，开发者可免费使用（含商用）。

- 官网：https://developer.huawei.com/consumer/cn/design/harmonyos-symbol/
- 设计资源：https://developer.huawei.com/consumer/cn/design/resource/
- 图标库：https://developer.huawei.com/consumer/cn/design/harmonyos-icon/

使用方式遵循华为开发者联盟的公开说明：资源可下载后直接放入应用使用，需在文档或"关于"页面声明来源。

## 处理流程

图标并非从网上零散抓取，而是按可复现的流程生成：

1. 取 OpenHarmony 官方资源仓库的 `HMSymbolVF` 可变字体（OpenHarmony 项目，Apache-2.0）。
2. 用 `fontTools` 在 `wght=400` 处做静态实例化，消除可变轴。
3. 逐字形导出 SVG path，按包围盒加 40 单位留白，统一 `viewBox`。
4. 合并为单个 `hm-symbol.svg` sprite，运行时内联注入，避免透明窗口加载外部资源造成闪烁。

导出清单见 `src/renderer/assets/icons-source/manifest.json`，共 87 枚。

## 声明

本应用界面图标来源于 HarmonyOS 设计系统（https://developer.huawei.com/consumer/cn/design/harmonyos-symbol/）。

图标版权归华为所有。本项目仅将其作为界面元素使用，不主张对图标本身的任何权利，也未将其作为独立资源包分发。

## 字体

若分发二进制，建议使用 HarmonyOS Sans（可商用）。未内置时回退到 `Segoe UI` / `Microsoft YaHei`。
