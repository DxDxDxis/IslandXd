/**
 * @file systemControlService.ts
 * @description 系统快捷控制与性能采样
 * @description 原生 helper 为可选依赖，缺失时回退到安全默认值而不是抛错
 */

import { createRequire } from 'node:module';
import { cpus, freemem, totalmem } from 'node:os';
import {
  DEFAULT_SYSTEM_CONTROL_STATE,
  clampPercent,
  type PerformanceSnapshot,
  type SystemControlState,
} from '../../shared/systemcontrol';
import type { IpcEventChannel, IpcEventMap } from '../../shared/ipc-contract';

export interface BroadcastTarget {
  send(channel: IpcEventChannel, payload: IpcEventMap[IpcEventChannel]): void;
}

export interface SystemControlService {
  state(): SystemControlState;
  setVolume(level: number): boolean;
  toggleMute(): boolean;
  setBrightness(level: number): boolean;
  performance(): PerformanceSnapshot;
  start(): void;
  dispose(): void;
}

export interface NativeSystemBridge {
  setVolume?(level: number): void;
  getVolume?(): number;
  setMuted?(muted: boolean): void;
  getMuted?(): boolean;
  setBrightness?(level: number): void;
  getBrightness?(): number;
  getNetwork?(): { connected: boolean; ssid: string; kind: 'wifi' | 'ethernet' | 'none' };
  getBluetooth?(): { enabled: boolean; connectedDevice: string };
  getPower?(): { onBattery: boolean; level: number; charging: boolean; remainingMinutes: number };
}

export interface SystemControlServiceOptions {
  target: BroadcastTarget;
  bridge?: NativeSystemBridge | null;
  sampleMs?: number;
}

const requireOptional = createRequire(__filename);

function resolveBridge(): NativeSystemBridge | null {
  try {
    const loaded = requireOptional('@winisland/windows-system-helper') as NativeSystemBridge | undefined;
    return loaded && typeof loaded === 'object' ? loaded : null;
  } catch {
    return null;
  }
}

function sampleCpu(): number {
  const list = cpus();
  if (list.length === 0) return 0;
  let idle = 0;
  let total = 0;
  for (const cpu of list) {
    idle += cpu.times.idle;
    total += cpu.times.user + cpu.times.nice + cpu.times.sys + cpu.times.idle + cpu.times.irq;
  }
  if (total === 0) return 0;
  return clampPercent((1 - idle / total) * 100);
}

export function createSystemControlService(options: SystemControlServiceOptions): SystemControlService {
  const { target } = options;
  const bridge = options.bridge === undefined ? resolveBridge() : options.bridge;
  const sampleMs = options.sampleMs ?? 5000;

  const state: SystemControlState = {
    ...DEFAULT_SYSTEM_CONTROL_STATE,
    volume: { ...DEFAULT_SYSTEM_CONTROL_STATE.volume },
    brightness: { ...DEFAULT_SYSTEM_CONTROL_STATE.brightness },
    network: { ...DEFAULT_SYSTEM_CONTROL_STATE.network },
    bluetooth: { ...DEFAULT_SYSTEM_CONTROL_STATE.bluetooth },
    power: { ...DEFAULT_SYSTEM_CONTROL_STATE.power },
  };

  try {
    if (bridge?.getVolume) state.volume.level = clampPercent(bridge.getVolume());
    if (bridge?.getMuted) state.volume.muted = bridge.getMuted();
    if (bridge?.getBrightness) state.brightness.level = clampPercent(bridge.getBrightness());
  } catch {
    /* keep defaults when the bridge is unusable at construction time */
  }

  let timer: NodeJS.Timeout | null = null;
  let lastSnapshot: PerformanceSnapshot = {
    cpuPercent: 0,
    memoryPercent: 0,
    memoryUsedMb: 0,
    memoryTotalMb: 0,
    diskPercent: 0,
    sampledAt: 0,
  };

  function publish(): void {
    target.send('system:changed', { ...state });
  }

  function sample(): PerformanceSnapshot {
    const totalMb = Math.round(totalmem() / 1048576);
    const usedMb = Math.round((totalmem() - freemem()) / 1048576);
    lastSnapshot = {
      cpuPercent: sampleCpu(),
      memoryPercent: totalMb === 0 ? 0 : clampPercent((usedMb / totalMb) * 100),
      memoryUsedMb: usedMb,
      memoryTotalMb: totalMb,
      diskPercent: 0,
      sampledAt: Date.now(),
    };
    return { ...lastSnapshot };
  }

  function probe<T>(read: () => T, fallback: T): T {
    try {
      return read();
    } catch {
      return fallback;
    }
  }

  function refreshState(): void {
    if (bridge?.getNetwork) {
      state.network = { ...state.network, ...probe(() => bridge.getNetwork?.() ?? state.network, state.network) };
    }
    if (bridge?.getBluetooth) {
      state.bluetooth = {
        ...state.bluetooth,
        ...probe(() => bridge.getBluetooth?.() ?? state.bluetooth, state.bluetooth),
      };
    }
    if (bridge?.getPower) {
      state.power = { ...state.power, ...probe(() => bridge.getPower?.() ?? state.power, state.power) };
    }
    publish();
  }

  return {
    state: () => ({
      volume: { ...state.volume },
      brightness: { ...state.brightness },
      network: { ...state.network },
      bluetooth: { ...state.bluetooth },
      power: { ...state.power },
    }),
    setVolume(level: number): boolean {
      const safe = clampPercent(level);
      state.volume.level = safe;
      if (safe > 0) state.volume.muted = false;
      try {
        bridge?.setVolume?.(safe);
      } catch {
        return false;
      }
      publish();
      return true;
    },
    toggleMute(): boolean {
      state.volume.muted = !state.volume.muted;
      try {
        bridge?.setMuted?.(state.volume.muted);
      } catch {
        return false;
      }
      publish();
      return true;
    },
    setBrightness(level: number): boolean {
      const safe = clampPercent(level);
      state.brightness.level = safe;
      try {
        bridge?.setBrightness?.(safe);
      } catch {
        return false;
      }
      publish();
      return true;
    },
    performance: sample,
    start(): void {
      if (timer) return;
      refreshState();
      timer = setInterval(() => {
        try {
          refreshState();
        } catch {
          /* a failing probe must not kill the sampling loop */
        }
        try {
          target.send('performance:changed', sample());
        } catch {
          /* broadcast failures are non fatal */
        }
      }, sampleMs);
      timer.unref?.();
    },
    dispose(): void {
      if (timer) {
        clearInterval(timer);
        timer = null;
      }
    },
  };
}
