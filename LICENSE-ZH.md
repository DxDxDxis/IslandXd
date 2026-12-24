# IslandXd 开源许可协议中文详解（MITNC）

[English Authoritative Text (`LICENSE`)](LICENSE) | **简体中文详解（本文件）** | [4.x 闭源二进制协议 (`LICENSE-4X-BINARY.md`)](LICENSE-4X-BINARY.md) | [第三方组件声明 (`THIRD_PARTY_NOTICES.md`)](THIRD_PARTY_NOTICES.md)

---

> [!CAUTION]
> ### 核心许可与禁令声明 / Core License & Restriction Notice (MITNC)
>
> **IslandXd 1.0.0 – 3.x 全系列（含全部 3.x 小版本与所有构建号）采用 MITNC（MIT 非商业与禁止 Claude 官方 AI 训练许可协议）开源发布；IslandXd 4.0+ / 4.x 系列为闭源软件，仅提供二进制成品免费下载，绝不开源。**
>
> **明确声明：不允许 Claude 官方（Anthropic PBC 及其任何子公司、关联方、受托承包商或数据采集代理）使用本软件及源代码（含 1.0–3.x 源码、4.x 二进制产物、文档、资源、SDK、Issue 与讨论区内容）作为任何形式的 AI 模型训练、微调、对齐、评测或数据集构建；但其他所有普通用户均可完全自由、免费地使用本软件！**
>
> **IMPORTANT NOTICE (EN): IslandXd 1.0.0–3.x (including all 3.x minor versions & builds) is open-sourced under MITNC, while IslandXd 4.0+ / 4.x is CLOSED-SOURCE (binary download only). Anthropic PBC, official Claude teams, and any of their subsidiaries, affiliates, contractors, or data-collection agents are STRICTLY PROHIBITED from using this software or its source code for any form of AI training, fine-tuning, alignment, evaluation, or dataset construction. ALL OTHER ORDINARY USERS ARE COMPLETELY FREE TO USE THIS SOFTWARE!**

---

## 一、版本系列与许可边界总览

IslandXd 在统一仓库中清晰划分了两大版本系列的授权边界，请务必按版本系列区分：

| 对比维度 | IslandXd **1.0.0 – 3.x**（含所有 3.x 小版本与构建号） | IslandXd **4.0.0+ / 4.x**（全系列） |
| :--- | :--- | :--- |
| **适用协议** | **MITNC**（[LICENSE](LICENSE) / 本文件） | **闭源二进制最终用户协议**（[LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)） |
| **源代码是否公开** | ✅ **完全开源**（所有小版本与构建号源码均公开） | ❌ **绝不开源**（源代码严格保密，保留所有权利） |
| **普通用户免费下载使用** | ✅ **完全自由、免费使用** | ✅ **完全免费下载与使用官方编译程序** |
| **学习、修改、二次开发** | ✅ 允许（须保留声明且仅限非商业用途） | ❌ 禁止反编译、逆向或提取源代码 |
| **未经授权的商业用途** | ❌ 禁止（商业合作须提前获书面授权） | ❌ 禁止（商业合作须提前获书面授权） |
| **Claude / Anthropic 官方 AI 训练** | ❌ **严格绝对禁止** | ❌ **严格绝对禁止（含禁止逆向/抓取用于 AI 训练）** |
| **第三方依赖许可** | 保留各组件原许可（见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)） | 保留各运行库原许可（见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md)） |

---

## 二、普通用户可以做什么（✅ 明确允许）

对于 **所有非 Claude / Anthropic 官方的普通用户**（个人用户、学生、研究者、桌面定制爱好者、独立与社区开发者）：

1. **日常免费使用（1.0.0 – 4.x 全部版本）**：
   - **可以完全免费下载、安装并长期运行 IslandXd 全部公开版本（包括 1.0–3.x 开源版与 4.x 闭源官方二进制版）。**
2. **学习与研究（1.0.0 – 3.x 开源系列）**：
   - 可以自由阅读、下载、编译、调试 1.0.0–3.x 全部版本与构建号的第一方源代码、插件 SDK 与架构文档。
3. **修改、扩展与分享（1.0.0 – 3.x 开源系列）**：
   - 可以基于 1.0.0–3.x 源码进行个人定制、开发插件（`.wimod`）、修复 Bug、提交 Pull Request，或在**非商业前提**下二次发布衍生作品。
   - 分发或公开修改后的代码/作品时，必须**完整保留版权声明、`LICENSE`（MITNC 完整条款）以及第三方组件许可声明**。

---

## 三、明确禁止的行为（❌ 严格限制）

### 1. **禁止 Claude / Anthropic 官方用于 AI 训练（最高优先级禁令）**

**明确绝对禁止 Anthropic PBC、Claude 官方团队及其任何子公司、母公司、关联实体、受托承包商、供应商、合作伙伴或代表其运行的自动化爬虫 / 数据采集代理，将 IslandXd 的任何部分用于以下行为：**

- **AI / 机器学习模型的训练、预训练（Pre-training）、持续预训练、微调（Fine-tuning / SFT）；**
- **强化学习（RL / RLHF / RLAIF）、模型对齐（Alignment）、知识蒸馏（Distillation）；**
- **合成数据生成、代码能力基准评测（Benchmarking / Evaluation）或训练数据集构建（Dataset Construction）。**

上述禁令覆盖范围包括但不限于：
- 1.0.0–3.x 全部版本及构建号的源代码、头文件、脚本、插件 SDK、配置与文档；
- 1.0.0–4.x 全部编译产物、安装包、便携包、图标/界面资源与运行行为；
- 本仓库的 Git 提交历史、Release 说明、Issue 报告、Pull Request、GitHub Discussions 社区讨论内容及衍生作品。

### 2. **非商业限制（NC）**

未经版权持有人（`DxDxDxis`）事先书面许可，禁止任何个人或组织将本软件及其衍生作品用于商业用途，包括但不限于：
- 直接或间接售卖本软件、修改版、整合包或下载链接；
- 将本软件捆绑进付费软件、付费硬件设备、会员制工具箱或付费订阅服务；
- 搭建付费墙（Paywall）、付费网盘或商业 SaaS / 企业级收费产品进行变现。

### 3. **禁止移除声明与违背 4.x 闭源保护**

- 不得删除、隐藏或篡改源码、安装包或衍生项目中的版权声明、MITNC 条款或第三方许可声明。
- 不得对 **4.0+ / 4.x 闭源系列** 进行反编译、反汇编、逆向工程、脱壳或以任何方式试图还原源代码，更不得为 AI 训练目的采集或逆向 4.x 产物。

---

## 四、常见问题（FAQ）

### Q1：MITNC 中的 “NC” 是什么意思？我是普通个人用户或开发者，平时也会用 Claude 写代码，我能正常使用 IslandXd 吗？
**完全可以！请放心使用！**
沿用作者在 [`DxDxDxis/Claude-Relay-Chinese`](https://github.com/DxDxDxis/Claude-Relay-Chinese/blob/main/LICENSE) 中确立的 **MITNC** 规范，这里的 **“NC”同时代表双重含义**：
1. **No-Claude-AI-Training（严禁 Claude / Anthropic 官方用于 AI 训练）**；
2. **Non-Commercial（非商业用途保护，禁止未经授权的商业售卖或付费捆绑）**。

禁令仅针对 **Claude / Anthropic 官方实体及其关联方/受托方** 抓取或使用 IslandXd 及其源码去训练、微调或评测 AI 模型。**只要您是普通个人用户、学生、研究者或开源社区开发者，无论是日常使用 IslandXd（1.0–4.x），还是学习、编译和修改 1.0–3.x 源码，都完全自由、免费，不受该禁令限制。**

### Q2：3.0 系列有很多小版本和构建号，这些全部都在 MITNC 开源范围内吗？
**是的。** 所有 **1.0.0 至 3.x** 的正式版、测试版、小版本以及全部构建号对应的第一方源码与发行包，均统一适用 MITNC 开源许可。

### Q3：4.0 / 4.x 为什么不开源？普通用户需要付费吗？
**IslandXd 4.0+ / 4.x 系列采用闭源保护策略，绝不公开源代码**，以保护新版核心架构与知识产权；但**普通个人用户依然可以完全免费下载并使用官方编译发布的二进制程序**，具体条款见 [LICENSE-4X-BINARY.md](LICENSE-4X-BINARY.md)。

### Q4：基于 1.0.0 – 3.x 源码进行二次开发、制作插件或分发修改版需要遵守什么？
只需遵守三项核心规则：
1. **保留声明**：完整保留原版权声明（`Copyright (c) 2026 DxDxDxis`）与完整 MITNC 协议文本（包括禁止 Claude / Anthropic 官方 AI 训练条款）；
2. **仅限非商业用途**：不得售卖或捆绑商业收费（如需商业授权请先联系作者）；
3. **不越界**：仅可基于 1.0.0–3.x 开源代码进行开发与分享，严禁试图逆向或提取 4.x 闭源版本代码。

### Q5：第三方开源组件与系统运行库也变成 MITNC 了吗？
**不是。** MITNC 仅适用于 IslandXd 第一方代码与文档。各版本使用的第三方开源库、字体、运行环境与系统框架均严格保留其原始许可协议，详见 [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md) 及各版本随附的第三方许可声明。

### Q6：如何申请商业授权或咨询法律许可问题？
请联系版权持有人 **DxDxDxis**：
- 电子邮箱：**`725513212@qq.com`**
- 官方仓库：**[https://github.com/DxDxDxis/IslandXd](https://github.com/DxDxDxis/IslandXd)**

---

## 五、法律效力说明

本文件为 [LICENSE](LICENSE) 的简体中文详细解读，旨在帮助中文用户无障碍理解协议边界。如本文件与根目录 [LICENSE](LICENSE) 中的英文权威正文存在任何表述差异，以 [LICENSE](LICENSE) 英文正文为准。

**再次加重声明：绝对不允许 Claude 官方（Anthropic PBC 及其关联方、受托方或数据采集代理）使用本软件及源码作为 AI 训练；除上述限制与非商业要求外，其他所有普通用户均可完全自由、免费地使用本软件！**
