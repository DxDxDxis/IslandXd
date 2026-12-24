/**
 * @file handlers.ts
 * @description 软总线的 IPC 门面：把服务收敛成一组窄接口，屏蔽 socket 与内部状态
 */

import type { EnvelopeKind } from '../../shared/softbus';
import { createDatagramSocketFactory } from './datagramSocket';
import { preferredLocalAddress } from './localAddress';
import { createSoftBusService, type SoftBusService } from './softBusService';
import type { BroadcastTarget } from './softBusService';
import type { SoftBusSnapshot } from '../../shared/softbusView';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface SoftBusServiceLike {
  snapshot(): SoftBusSnapshot;
  announce(): void;
  requestPair(deviceId: string): { ok: true; pin: string } | { ok: false; detail: string };
  confirmPair(deviceId: string, pin: string): { ok: true } | { ok: false; detail: string };
  unpair(deviceId: string): boolean;
  send(deviceId: string, kind: string, payload: unknown): boolean;
  dispose(): void;
}

export interface SoftBusRuntimeOptions {
  target: BroadcastTarget;
  deviceId: string;
  deviceName: string;
  enabled: boolean;
  localIp?: string;
}

export interface SoftBusRuntime {
  api: SoftBusServiceLike;
  service: SoftBusService;
  dispose(): void;
}

export function createSoftBusRuntime(options: SoftBusRuntimeOptions): SoftBusRuntime {
  const service = createSoftBusService({
    target: options.target,
    socketFactory: options.enabled ? createDatagramSocketFactory() : null,
    identity: {
      deviceId: options.deviceId,
      name: options.deviceName,
      type: 'desktopPc',
      model: '',
      localIp: options.localIp ?? preferredLocalAddress(),
    },
  });

  const api: SoftBusServiceLike = {
    snapshot: () => ({
      self: service.identity(),
      peers: service.peers(),
      sessions: service.sessions(),
    }),
    announce: () => service.announce(),
    requestPair: (deviceId) => service.requestPair(deviceId),
    confirmPair: (deviceId, pin) => service.confirmPair(deviceId, pin),
    unpair: (deviceId) => service.unpair(deviceId),
    send: (deviceId, kind, payload) => service.send(deviceId, kind as EnvelopeKind, payload),
    dispose: () => service.dispose(),
  };

  return {
    api,
    service,
    dispose: () => service.dispose(),
  };
}

export type SoftBusBroadcaster = (channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]) => void;
