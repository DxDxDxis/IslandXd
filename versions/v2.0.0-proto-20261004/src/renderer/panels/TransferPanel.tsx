/**
 * @file TransferPanel.tsx
 * @description 中转面板：剪贴板、文件与跨设备投递共用同一个入口
 * @description 互联不是独立功能，而是「投递目标」这一层属性。
 *              设备按厂商自动归类显示，界面上不设任何厂商专属按钮。
 * @description 选定目标后，剪贴板条目与文件共用同一条投递路径。
 */

import { useMemo, useState } from 'react';

import { Icon, type IconName } from '../components/Icon';
import { PinPad } from '../components/PinPad';
import type { ClipboardEntry } from '../../shared/clipboard';
import { isPinComplete } from '../../shared/softbus';
import {
  describeChannel,
  describeCapabilities,
  profileFor,
  type LinkCapability,
  type LinkedDevice,
} from '../../shared/devicelink';

export interface TransferPanelProps {
  entries: ClipboardEntry[];
  devices: LinkedDevice[];
  onWrite(content: string): void;
  onPin(id: string): void;
  onRemove(id: string): void;
  onClear(): void;
  onSendText(deviceId: string, content: string): void;
  onPickFile(): void;
  onSendFile(deviceId: string): void;
  onRefreshDevices(): void;
  onRequestPair(deviceId: string): void;
  onConfirmPair(deviceId: string, pin: string): void;
  linkingEnabled: boolean;
}

const KIND_ICON: Record<ClipboardEntry['kind'], IconName> = {
  text: 'doc',
  url: 'wifi',
  image: 'camera',
  file: 'folder',
};

const DEVICE_ICON: Record<string, IconName> = {
  phone: 'phone',
  tablet: 'tablet',
  laptop: 'laptop',
  desktop: 'pc',
  watch: 'watch',
  tv: 'tv',
  speaker: 'speaker',
  unknown: 'switch',
};

function deviceIcon(device: LinkedDevice): IconName {
  return DEVICE_ICON[device.kind] ?? DEVICE_ICON.unknown ?? 'switch';
}

export function TransferPanel({
  entries,
  devices,
  onWrite,
  onPin,
  onRemove,
  onClear,
  onSendText,
  onPickFile,
  onSendFile,
  onRefreshDevices,
  onRequestPair,
  onConfirmPair,
  linkingEnabled,
}: TransferPanelProps): JSX.Element {
  const [target, setTarget] = useState<string | null>(null);
  const [pairing, setPairing] = useState<string | null>(null);
  const [pin, setPin] = useState('');

  const paired = useMemo(() => devices.filter((device) => device.connected), [devices]);
  const nearby = useMemo(() => devices.filter((device) => !device.connected), [devices]);

  const active = useMemo(
    () => paired.find((device) => device.id === target) ?? paired[0] ?? null,
    [paired, target],
  );

  const canReceiveText = active
    ? active.capabilities.includes('clipboardSync') || active.capabilities.includes('fileTransfer')
    : false;

  return (
    <div className="panel panel-transfer">
      <div className="transfer-head">
        <span>剪贴板 · {entries.length} 条</span>
        <button type="button" className="ghost-button" onClick={onClear}>
          清空未置顶
        </button>
      </div>

      {entries.length === 0 ? (
        <div className="transfer-empty">
          <Icon name="clipboard" size={22} />
          <span>复制任何内容后会自动出现在这里</span>
        </div>
      ) : (
        <ul className="clipboard-list">
          {entries.slice(0, 8).map((entry) => (
            <li key={entry.id} data-pinned={entry.pinned}>
              <button type="button" className="clipboard-item" onClick={() => onWrite(entry.content)}>
                <Icon name={KIND_ICON[entry.kind]} size={14} />
                <span className="clipboard-preview">{entry.preview}</span>
              </button>
              {active && canReceiveText && (
                <button
                  type="button"
                  className="icon-button"
                  aria-label="发送到设备"
                  onClick={() => onSendText(active.id, entry.content)}
                >
                  <Icon name="paperplane" size={13} />
                </button>
              )}
              <button
                type="button"
                className="icon-button"
                onClick={() => onPin(entry.id)}
                aria-label={entry.pinned ? '取消置顶' : '置顶'}
              >
                <Icon name={entry.pinned ? 'star-fill' : 'star'} size={13} />
              </button>
              <button type="button" className="icon-button" onClick={() => onRemove(entry.id)} aria-label="删除">
                <Icon name="xmark" size={13} />
              </button>
            </li>
          ))}
        </ul>
      )}

      <div className="transfer-targets">
        <div className="transfer-targets-head">
          <span>投递目标</span>
          <button type="button" className="icon-button" onClick={onRefreshDevices} aria-label="重新发现">
            <Icon name="arrow-clockwise" size={13} />
          </button>
        </div>

        {!linkingEnabled && <p className="transfer-hint">互联已在设置中关闭</p>}

        {linkingEnabled && paired.length === 0 && nearby.length === 0 && (
          <p className="transfer-hint">未发现设备 · 与手机连同一网络后自动出现</p>
        )}

        {paired.map((device) => {
          const profile = profileFor(device.vendor);
          return (
            <button
              type="button"
              key={device.id}
              className="transfer-device"
              data-active={active?.id === device.id}
              onClick={() => setTarget(device.id)}
            >
              <Icon name={deviceIcon(device)} size={15} />
              <span className="transfer-device-name">{device.name}</span>
              <span className="transfer-device-vendor">{profile.label}</span>
              <span className="transfer-device-channel">{describeChannel(device.channel)}</span>
              <span className="transfer-device-caps">
                {describeCapabilities(device.capabilities as LinkCapability[]).join(' · ')}
              </span>
            </button>
          );
        })}

        {nearby.length > 0 && (
          <div className="transfer-nearby">
            <span>附近未配对</span>
            {nearby.map((device) => (
              <div className="transfer-nearby-row" key={device.id}>
                <button
                  type="button"
                  className="transfer-nearby-item"
                  onClick={() => {
                    setPairing(device.id);
                    setPin('');
                    onRequestPair(device.id);
                  }}
                >
                  <Icon name={deviceIcon(device)} size={13} />
                  <span>{device.name}</span>
                  <em>{profileFor(device.vendor).label}</em>
                </button>
                {pairing === device.id && (
                  <div className="transfer-pair">
                    <PinPad value={pin} onChange={setPin} />
                    <button
                      type="button"
                      className="primary-button"
                      disabled={!isPinComplete(pin)}
                      onClick={() => {
                        onConfirmPair(device.id, pin);
                        setPairing(null);
                        setPin('');
                      }}
                    >
                      配对
                    </button>
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </div>

      {active && (
        <div className="transfer-actions">
          <button type="button" className="primary-button" onClick={onPickFile}>
            选择文件
          </button>
          <button type="button" className="ghost-button" onClick={() => onSendFile(active.id)}>
            发送到 {active.name}
          </button>
        </div>
      )}
    </div>
  );
}
