# 分布式互联

WinIsland 通过一套与 OpenHarmony 分布式软总线发现层兼容的实现，接入鸿蒙生态。

## 协议对齐

以下常量与字段名取自 OpenHarmony 官方仓库 `openharmony/communication_dsoftbus`：

| 项目 | 取值 | 出处 |
| --- | --- | --- |
| 组播地址 | `ff02::1` | `coap_discover.c:43` |
| 端口 | `5684` | `coap_app.h:29` |
| 资源路径 | `device_discover` | `coap_client.h:26` |
| 设备类型 | `SMART_PHONE = 0x03` 等 | `softbus_common.h:648` |
| 能力位 | `pcCollaboration = 16` 等 | `softbus_common.h:477` |

发现报文为 JSON，字段与 `json_payload.h` 完全一致：

```
deviceId, devicename, type, typeEx, mode, deviceHash,
serviceData, extendServiceData, wlanIp, capabilityBitmap,
bType, bData, seqNo, coapUri
```

`capabilityBitmap` 是 `uint32` 数组，两端按位与求交集。

## 默认广播的能力

`pcCollaboration`、`castPlus`、`commShare`、`share`、`ddmpCapability`。

## 能力边界

已实现：设备发现、能力协商、PIN 配对、会话心跳、消息与字节投递。

未实现，且本项目不打算假装实现：

- **免密组网**。鸿蒙设备间的一拉即合依赖华为账号体系与 `deviceHash` 签名，
  该机制属于闭源的安全子系统。本项目改用 6 位配对码建立信任，
  因此首次连接需要在手机上输入一次配对码。
- **系统级分布式能力**。跨设备相机、应用流转、分布式文件系统等需要
  HarmonyOS 系统服务配合，桌面端无法提供。
- **蓝牙与 SLE 链路**。当前仅走 Wi-Fi。

## 排错

看不到设备时按此顺序检查：

1. 手机与电脑是否在同一 Wi-Fi，且未开启 AP 隔离。
2. 手机是否开启「设置 → 超级终端 → 允许被附近设备发现」。
3. 系统防火墙是否放行 UDP 5684。
4. 灵动岛「互联」面板点一次广播，观察设备是否在 12 秒内出现。
