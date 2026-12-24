/**
 * @file systemcontrol.ts
 * @description 系统快捷控制与性能采样的领域模型
 */

export interface VolumeState {
  level: number;
  muted: boolean;
}

export interface BrightnessState {
  level: number;
}

export interface NetworkState {
  connected: boolean;
  ssid: string;
  kind: 'wifi' | 'ethernet' | 'none';
}

export interface BluetoothState {
  enabled: boolean;
  connectedDevice: string;
}

export interface PowerState {
  onBattery: boolean;
  level: number;
  charging: boolean;
  remainingMinutes: number;
}

export interface PerformanceSnapshot {
  cpuPercent: number;
  memoryPercent: number;
  memoryUsedMb: number;
  memoryTotalMb: number;
  diskPercent: number;
  sampledAt: number;
}

export type SystemControlKind = 'volume' | 'brightness' | 'wifi' | 'bluetooth' | 'power';

export interface SystemControlState {
  volume: VolumeState;
  brightness: BrightnessState;
  network: NetworkState;
  bluetooth: BluetoothState;
  power: PowerState;
}

export const DEFAULT_SYSTEM_CONTROL_STATE: SystemControlState = {
  volume: { level: 50, muted: false },
  brightness: { level: 70 },
  network: { connected: false, ssid: '', kind: 'none' },
  bluetooth: { enabled: false, connectedDevice: '' },
  power: { onBattery: false, level: 100, charging: true, remainingMinutes: -1 },
};

export function clampPercent(value: number): number {
  if (!Number.isFinite(value)) return 0;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function volumeIcon(state: VolumeState): string {
  if (state.muted || state.level === 0) return 'volume-mute';
  if (state.level < 34) return 'volume-low';
  return 'volume';
}

export function batteryIcon(state: PowerState): string {
  if (state.charging) return 'battery-bolt';
  if (state.level <= 25) return 'battery-25';
  if (state.level <= 50) return 'battery-50';
  return 'battery';
}
