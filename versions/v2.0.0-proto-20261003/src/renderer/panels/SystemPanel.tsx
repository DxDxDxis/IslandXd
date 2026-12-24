/**
 * @file SystemPanel.tsx
 * @description 系统控制面板：音量、亮度、网络与电源状态
 */

import { Icon, type IconName } from '../components/Icon';
import { batteryIcon, volumeIcon, type SystemControlState, type PerformanceSnapshot } from '../../shared/systemcontrol';

export interface SystemPanelProps {
  state: SystemControlState | null;
  performance: PerformanceSnapshot | null;
  onVolume(level: number): void;
  onToggleMute(): void;
  onBrightness(level: number): void;
}

export function SystemPanel({
  state,
  performance,
  onVolume,
  onToggleMute,
  onBrightness,
}: SystemPanelProps): JSX.Element {
  if (!state) {
    return (
      <div className="panel panel-empty">
        <Icon name="slider" size={26} />
        <p>系统状态不可用</p>
      </div>
    );
  }

  const rows: Array<{ icon: IconName; label: string; value: string }> = [
    {
      icon: state.network.kind === 'wifi' ? (state.network.connected ? 'wifi' : 'wifi-slash') : 'wifi-router',
      label: '网络',
      value: state.network.connected ? state.network.ssid || '已连接' : '未连接',
    },
    {
      icon: state.bluetooth.enabled ? 'bluetooth' : 'bluetooth',
      label: '蓝牙',
      value: state.bluetooth.enabled ? state.bluetooth.connectedDevice || '已开启' : '已关闭',
    },
    {
      icon: batteryIcon(state.power) as IconName,
      label: '电源',
      value: state.power.onBattery ? `${Math.round(state.power.level)}% 电池` : '接通电源',
    },
  ];

  return (
    <div className="panel panel-system">
      <div className="system-slider">
        <button type="button" className="icon-button" onClick={onToggleMute} aria-label="静音切换">
          <Icon name={volumeIcon(state.volume) as IconName} size={16} />
        </button>
        <input
          type="range"
          min={0}
          max={100}
          value={state.volume.muted ? 0 : state.volume.level}
          onChange={(event) => onVolume(Number(event.target.value))}
          aria-label="音量"
        />
        <span className="system-value">{state.volume.muted ? '静音' : `${state.volume.level}%`}</span>
      </div>

      <div className="system-slider">
        <Icon name="brightness" size={16} />
        <input
          type="range"
          min={0}
          max={100}
          value={state.brightness.level}
          onChange={(event) => onBrightness(Number(event.target.value))}
          aria-label="亮度"
        />
        <span className="system-value">{state.brightness.level}%</span>
      </div>

      <ul className="system-rows">
        {rows.map((row) => (
          <li key={row.label}>
            <Icon name={row.icon} size={14} />
            <span className="system-row-label">{row.label}</span>
            <span className="system-row-value">{row.value}</span>
          </li>
        ))}
      </ul>

      {performance && (
        <div className="system-perf">
          <span>
            <Icon name="chart" size={12} /> CPU {performance.cpuPercent}%
          </span>
          <span>
            <Icon name="memory" size={12} /> 内存 {performance.memoryPercent}%
          </span>
        </div>
      )}
    </div>
  );
}
