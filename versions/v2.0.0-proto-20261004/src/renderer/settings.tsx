/**
 * @file settings.tsx
 * @description 设置窗口渲染入口：分区设置、即时生效与恢复默认
 */

import { StrictMode, useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { useIslandRuntime, BRIDGE_UNAVAILABLE } from './hooks/useIslandRuntime';
import { Icon } from './components/Icon';
import { ISLAND_PANELS, type IslandPanel } from '../shared/island-state';
import type { DisplayInfo } from '../shared/display';
import './styles.css';
import { ensureSpriteInjected } from './sprite';

type SectionId =
  | 'appearance'
  | 'music'
  | 'notification'
  | 'weather'
  | 'timer'
  | 'clipboard'
  | 'softbus';

const APP_VERSION = '2.0.0';

type SectionIcon = 'slider' | 'music-note' | 'bell' | 'cloud' | 'timer' | 'clipboard' | 'switch';

const SECTIONS: Array<{ id: SectionId; label: string; icon: SectionIcon }> = [
  { id: 'appearance', label: '外观', icon: 'slider' },
  { id: 'music', label: '音乐', icon: 'music-note' },
  { id: 'notification', label: '通知', icon: 'bell' },
  { id: 'weather', label: '天气', icon: 'cloud' },
  { id: 'timer', label: '计时', icon: 'timer' },
  { id: 'clipboard', label: '剪贴板', icon: 'clipboard' },
  { id: 'softbus', label: '分布式互联', icon: 'switch' },
];

const PANEL_LABEL: Record<IslandPanel, string> = {
  now: '总览',
  music: '音乐',
  lyrics: '歌词',
  weather: '天气',
  timer: '计时',
  system: '系统',
  clipboard: '中转',
};

function SettingsApp(): JSX.Element {
  const state = useIslandRuntime();
  const [section, setSection] = useState<SectionId>('appearance');
  const [displays, setDisplays] = useState<DisplayInfo[]>([]);
  const settings = state.settings;

  useEffect(() => {
    let alive = true;
    void window.winisland.app
      .displays()
      .then((list) => {
        if (alive) setDisplays(list);
      })
      .catch(() => {
        if (alive) setDisplays([]);
      });
    return () => {
      alive = false;
    };
  }, []);

  if (!state.bridgeReady) {
    return <div className="settings-boot">{BRIDGE_UNAVAILABLE}</div>;
  }

  if (!settings) {
    return <div className="settings-boot">载入中…</div>;
  }

  const { appearance, music, notification, weather, timer, clipboard } = settings;
  const patch = state.patchSettings;

  return (
    <div className="settings-shell">
      <aside className="settings-nav">
        <div className="settings-brand">
          <Icon name="house-fill" size={16} />
          <span>WinIsland</span>
        </div>
        {SECTIONS.map((item) => (
          <button
            key={item.id}
            type="button"
            data-active={item.id === section}
            onClick={() => setSection(item.id)}
          >
            <Icon name={item.icon} size={14} />
            <span>{item.label}</span>
          </button>
        ))}
        <div className="settings-version">{APP_VERSION}</div>
      </aside>

      <main className="settings-main">
        {section === 'appearance' && (
          <section>
            <h2>外观</h2>
            <label>
              默认面板
              <select
                value={appearance.defaultPanel}
                onChange={(event) =>
                  patch({ appearance: { defaultPanel: event.target.value as IslandPanel } })
                }
              >
                {ISLAND_PANELS.map((panel) => (
                  <option key={panel} value={panel}>
                    {PANEL_LABEL[panel]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              缩放
              <input
                type="range"
                min={1}
                max={3}
                step={0.1}
                value={appearance.layout.zoom}
                onChange={(event) => patch({ appearance: { layout: { zoom: Number(event.target.value) } } })}
              />
              <span className="settings-value">{appearance.layout.zoom.toFixed(1)}×</span>
            </label>
            <label>
              不透明度
              <input
                type="range"
                min={10}
                max={100}
                step={1}
                value={appearance.layout.opacity}
                onChange={(event) => patch({ appearance: { layout: { opacity: Number(event.target.value) } } })}
              />
              <span className="settings-value">{appearance.layout.opacity}%</span>
            </label>
            <label>
              所在显示器
              <select
                value={appearance.layout.monitorDevice}
                onChange={(event) =>
                  patch({ appearance: { layout: { monitorDevice: event.target.value } } })
                }
              >
                <option value="">主显示器</option>
                {displays.map((display) => (
                  <option key={display.id} value={display.id}>
                    {display.label}
                    {display.primary ? ' · 主屏' : ''}
                  </option>
                ))}
              </select>
            </label>
            <label>
              贴合顶部
              <input
                type="checkbox"
                checked={appearance.layout.topAttach}
                onChange={(event) => patch({ appearance: { layout: { topAttach: event.target.checked } } })}
              />
            </label>
            <label>
              降低动画
              <input
                type="checkbox"
                checked={appearance.layout.reduceMotion}
                onChange={(event) => patch({ appearance: { layout: { reduceMotion: event.target.checked } } })}
              />
            </label>
          </section>
        )}

        {section === 'music' && (
          <section>
            <h2>音乐与歌词</h2>
            <label>
              启用音乐
              <input type="checkbox" checked={music.enabled} onChange={(e) => patch({ music: { enabled: e.target.checked } })} />
            </label>
            <label>
              显示歌词
              <input
                type="checkbox"
                checked={music.showLyrics}
                onChange={(e) => patch({ music: { showLyrics: e.target.checked } })}
              />
            </label>
            <label>
              歌词来源
              <select
                value={music.lyricProvider}
                onChange={(e) => patch({ music: { lyricProvider: e.target.value as typeof music.lyricProvider } })}
              >
                <option value="lrclib">LRCLIB</option>
                <option value="netease">网易云</option>
                <option value="disabled">关闭</option>
              </select>
            </label>
            <label>
              歌词 API
              <input
                type="url"
                spellCheck={false}
                value={music.lyricApiBase}
                onChange={(e) => patch({ music: { lyricApiBase: e.target.value } })}
              />
            </label>
            <p className="settings-hint">API 必须为 https 地址，且不得包含用户名与密码。</p>
          </section>
        )}

        {section === 'notification' && (
          <section>
            <h2>通知</h2>
            <label>
              启用通知
              <input
                type="checkbox"
                checked={notification.enabled}
                onChange={(e) => patch({ notification: { enabled: e.target.checked } })}
              />
            </label>
            <label>
              停留秒数
              <input
                type="number"
                min={1}
                max={30}
                value={notification.dwellSeconds}
                onChange={(e) => patch({ notification: { dwellSeconds: Number(e.target.value) } })}
              />
            </label>
            <label>
              最多保留
              <input
                type="number"
                min={8}
                max={256}
                value={notification.maxRetained}
                onChange={(e) => patch({ notification: { maxRetained: Number(e.target.value) } })}
              />
            </label>
            <label>
              隐藏系统横幅
              <input
                type="checkbox"
                checked={notification.hideNativeBanner}
                onChange={(e) => patch({ notification: { hideNativeBanner: e.target.checked } })}
              />
            </label>
          </section>
        )}

        {section === 'weather' && (
          <section>
            <h2>天气</h2>
            <label>
              启用天气
              <input
                type="checkbox"
                checked={weather.enabled}
                onChange={(e) => patch({ weather: { enabled: e.target.checked } })}
              />
            </label>
            <label>
              位置名称
              <input
                type="text"
                value={weather.location.name}
                onChange={(e) => patch({ weather: { location: { ...weather.location, name: e.target.value } } })}
              />
            </label>
            <label>
              纬度
              <input
                type="number"
                step={0.0001}
                value={weather.location.latitude}
                onChange={(e) =>
                  patch({ weather: { location: { ...weather.location, latitude: Number(e.target.value) } } })
                }
              />
            </label>
            <label>
              经度
              <input
                type="number"
                step={0.0001}
                value={weather.location.longitude}
                onChange={(e) =>
                  patch({ weather: { location: { ...weather.location, longitude: Number(e.target.value) } } })
                }
              />
            </label>
            <label>
              刷新间隔（分钟）
              <input
                type="number"
                min={5}
                max={240}
                value={weather.autoRefreshMinutes}
                onChange={(e) => patch({ weather: { autoRefreshMinutes: Number(e.target.value) } })}
              />
            </label>
            <button type="button" className="primary" onClick={state.refreshWeather}>
              立即刷新
            </button>
          </section>
        )}

        {section === 'timer' && (
          <section>
            <h2>计时与番茄钟</h2>
            <label>
              专注分钟
              <input
                type="number"
                min={1}
                max={180}
                value={timer.pomodoroMinutes}
                onChange={(e) => patch({ timer: { pomodoroMinutes: Number(e.target.value) } })}
              />
            </label>
            <label>
              短休分钟
              <input
                type="number"
                min={1}
                max={60}
                value={timer.shortBreakMinutes}
                onChange={(e) => patch({ timer: { shortBreakMinutes: Number(e.target.value) } })}
              />
            </label>
            <label>
              长休分钟
              <input
                type="number"
                min={1}
                max={120}
                value={timer.longBreakMinutes}
                onChange={(e) => patch({ timer: { longBreakMinutes: Number(e.target.value) } })}
              />
            </label>
            <label>
              长休周期
              <input
                type="number"
                min={2}
                max={12}
                value={timer.cyclesBeforeLongBreak}
                onChange={(e) => patch({ timer: { cyclesBeforeLongBreak: Number(e.target.value) } })}
              />
            </label>
            <label>
              久坐提醒
              <input
                type="checkbox"
                checked={timer.breakReminderEnabled}
                onChange={(e) => patch({ timer: { breakReminderEnabled: e.target.checked } })}
              />
            </label>
            <label>
              提醒间隔（分钟）
              <input
                type="number"
                min={5}
                max={240}
                value={timer.breakReminderIntervalMinutes}
                onChange={(e) => patch({ timer: { breakReminderIntervalMinutes: Number(e.target.value) } })}
              />
            </label>
          </section>
        )}

        {section === 'softbus' && (
          <section>
            <h2>分布式互联</h2>
            <p className="settings-note">
              以 CoAP over IPv6 组播发现同一局域网内的设备，协议与 OpenHarmony 分布式软总线的发现层保持一致。
            </p>
            <label>
              启用互联
              <input
                type="checkbox"
                checked={state.settings?.softbus.enabled ?? true}
                onChange={(e) => patch({ softbus: { enabled: e.target.checked } })}
              />
            </label>
            <label>
              本机名称
              <input
                type="text"
                spellCheck={false}
                placeholder="留空则使用主机名"
                value={state.settings?.softbus.deviceName ?? ''}
                onChange={(e) => patch({ softbus: { deviceName: e.target.value } })}
              />
            </label>
            <div className="settings-note">
              广播能力：{(state.settings?.softbus.advertiseCapabilities ?? []).length} 项
            </div>
            <div className="settings-note">
              设备信任通过 6 位配对码建立，不复用华为账号体系，因此无法做到免密的“一拉即合”。
            </div>
          </section>
        )}

        {section === 'clipboard' && (
          <section>
            <h2>剪贴板</h2>
            <label>
              记录剪贴板
              <input
                type="checkbox"
                checked={clipboard.enabled}
                onChange={(e) => patch({ clipboard: { enabled: e.target.checked } })}
              />
            </label>
            <label>
              最多保留
              <input
                type="number"
                min={10}
                max={1000}
                value={clipboard.maxEntries}
                onChange={(e) => patch({ clipboard: { maxEntries: Number(e.target.value) } })}
              />
            </label>
            <button type="button" className="ghost-button" onClick={state.clearClipboard}>
              清空未置顶记录
            </button>
          </section>
        )}

        <footer className="settings-footer">
          <button type="button" className="primary" onClick={state.resetSettings}>
            恢复默认设置
          </button>
          <span className="settings-note">所有改动即时生效并原子写入本地配置</span>
        </footer>
      </main>
    </div>
  );
}

ensureSpriteInjected();

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <StrictMode>
      <SettingsApp />
    </StrictMode>,
  );
}
