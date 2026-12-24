/**
 * @file SoftBusPanel.tsx
 * @description 分布式互联面板：本机身份、发现到的鸿蒙设备、能力位图与 PIN 配对
 */

import { useEffect, useMemo, useState } from 'react';

import { Icon, type IconName } from '../components/Icon';
import {
  CAPABILITY_LABELS,
  DEVICE_TYPE_LABELS,
  type CapabilityBit,
  type DeviceProfile,
  type SoftBusSession,
} from '../../shared/softbus';
import type { SoftBusSnapshot } from '../../shared/softbusView';

export interface SoftBusPanelProps {
  snapshot: SoftBusSnapshot | null;
  onAnnounce(): void;
  onRequestPair(deviceId: string): Promise<string | null>;
  onConfirmPair(deviceId: string, pin: string): Promise<boolean>;
  onUnpair(deviceId: string): void;
}

const STATE_LABELS: Record<SoftBusSession['state'], string> = {
  discovered: '已发现',
  pairing: '配对中',
  connected: '已连接',
  degraded: '信号弱',
  blocked: '已阻止',
};

const STATE_ICONS: Record<SoftBusSession['state'], IconName> = {
  discovered: 'search',
  pairing: 'lock',
  connected: 'check-circle',
  degraded: 'warning',
  blocked: 'close-circle',
};

function deviceIcon(type: DeviceProfile['type']): IconName {
  if (type === 'smartPhone') return 'phone';
  if (type === 'smartPad') return 'tablet';
  if (type === 'laptop' || type === 'desktopPc') return 'pc';
  if (type === 'smartWatch' || type === 'childrenWatch') return 'watch';
  if (type === 'smartTv') return 'tv';
  if (type === 'smartSpeaker') return 'volume';
  if (type === 'smartCar') return 'car';
  return 'device';
}

function capabilityLabel(name: string): string {
  return CAPABILITY_LABELS[name as CapabilityBit] ?? name;
}

function typeLabel(type: DeviceProfile['type']): string {
  return type === 'unknown' ? '未知设备' : DEVICE_TYPE_LABELS[type];
}

export function SoftBusPanel({
  snapshot,
  onAnnounce,
  onRequestPair,
  onConfirmPair,
  onUnpair,
}: SoftBusPanelProps): JSX.Element {
  const [pin, setPin] = useState('');
  const [active, setActive] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!snapshot) setActive(null);
  }, [snapshot]);

  const sessions = useMemo(() => {
    const map = new Map<string, SoftBusSession>();
    for (const session of snapshot?.sessions ?? []) map.set(session.deviceId, session);
    return map;
  }, [snapshot]);

  async function beginPair(deviceId: string): Promise<void> {
    setBusy(true);
    setNote(null);
    try {
      const issued = await onRequestPair(deviceId);
      if (!issued) {
        setNote('无法配对：设备不存在或没有共同能力');
        return;
      }
      setActive(deviceId);
      setPin('');
      setNote(`请在手机上输入配对码 ${issued}`);
    } finally {
      setBusy(false);
    }
  }

  async function submitPin(deviceId: string): Promise<void> {
    if (pin.length === 0) return;
    setBusy(true);
    try {
      const ok = await onConfirmPair(deviceId, pin);
      if (ok) {
        setNote('配对成功，已建立协同通道');
        setActive(null);
        setPin('');
      } else {
        setNote('配对码不正确，请重试');
      }
    } finally {
      setBusy(false);
    }
  }

  if (!snapshot) {
    return (
      <div className="panel softbus-panel">
        <div className="softbus-empty">正在启动分布式互联…</div>
      </div>
    );
  }

  return (
    <div className="panel softbus-panel">
      <div className="softbus-self">
        <Icon name="switch" size={16} />
        <div className="softbus-self-text">
          <div className="softbus-self-name">{snapshot.self.name || '本机'}</div>
          <div className="softbus-self-meta">
            {snapshot.self.address} · {snapshot.self.capabilities.length} 项能力
          </div>
        </div>
        <button type="button" className="ghost-button" onClick={onAnnounce}>
          广播
        </button>
      </div>

      {note && <div className="softbus-note">{note}</div>}

      <div className="softbus-list">
        {snapshot.peers.length === 0 && (
          <div className="softbus-empty">
            暂未发现设备
            <span className="softbus-hint">确保手机与电脑在同一 Wi-Fi，并已开启“允许被附近设备发现”</span>
          </div>
        )}

        {snapshot.peers.map((peer) => {
          const session = sessions.get(peer.deviceId);
          const state = session?.state ?? 'discovered';
          const paired = session?.paired ?? false;
          return (
            <div className="softbus-card" key={peer.deviceId} data-paired={paired}>
              <Icon name={deviceIcon(peer.type)} size={22} />
              <div className="softbus-card-body">
                <div className="softbus-card-title">
                  <span className="softbus-name">{peer.name}</span>
                  <span className="softbus-type">{typeLabel(peer.type)}</span>
                </div>
                <div className="softbus-card-meta">
                  {peer.address} · {Math.max(0, Math.round((Date.now() - peer.lastSeenAt) / 1000))} 秒前
                </div>
                <div className="softbus-tags">
                  {peer.capabilities.length === 0 && <span className="softbus-tag muted">无共同能力</span>}
                  {peer.capabilities.slice(0, 4).map((capability) => (
                    <span className="softbus-tag" key={capability}>
                      {capabilityLabel(capability)}
                    </span>
                  ))}
                  {peer.capabilities.length > 4 && (
                    <span className="softbus-tag muted">+{peer.capabilities.length - 4}</span>
                  )}
                </div>
              </div>
              <div className="softbus-card-actions">
                <span className="softbus-state" data-state={state}>
                  <Icon name={STATE_ICONS[state]} size={12} />
                  {STATE_LABELS[state]}
                </span>
                {paired ? (
                  <button
                    type="button"
                    className="ghost-button"
                    onClick={() => {
                      onUnpair(peer.deviceId);
                      setNote(null);
                    }}
                  >
                    断开
                  </button>
                ) : (
                  <button
                    type="button"
                    className="primary-button"
                    disabled={busy}
                    onClick={() => void beginPair(peer.deviceId)}
                  >
                    配对
                  </button>
                )}
              </div>

              {active === peer.deviceId && !paired && (
                <div className="softbus-pin">
                  <input
                    className="softbus-pin-input"
                    inputMode="numeric"
                    maxLength={6}
                    placeholder="6 位配对码"
                    value={pin}
                    onChange={(event) => setPin(event.target.value.replace(/\D/g, ''))}
                  />
                  <button
                    type="button"
                    className="primary-button"
                    disabled={busy || pin.length === 0}
                    onClick={() => void submitPin(peer.deviceId)}
                  >
                    确认
                  </button>
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
