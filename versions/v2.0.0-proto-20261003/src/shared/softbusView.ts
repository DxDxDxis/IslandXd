/**
 * @file softbusView.ts
 * @description 渲染层可见的软总线快照：不含 socket 句柄，只包含设备、会话与消息
 */

import type { DeviceProfile, Envelope, SoftBusSession } from './softbus';

export interface SoftBusSnapshot {
  self: DeviceProfile;
  peers: DeviceProfile[];
  sessions: SoftBusSession[];
}

export type SoftBusEnvelope = Envelope;
