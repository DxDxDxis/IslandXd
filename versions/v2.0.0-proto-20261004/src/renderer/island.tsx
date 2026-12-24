/**
 * @file island.tsx
 * @description 灵动岛渲染入口：形态决定内容粒度，面板路由、通知停留与桥接兜底
 */

import { StrictMode, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';

import { useIslandRuntime, BRIDGE_UNAVAILABLE } from './hooks/useIslandRuntime';
import { useDominantColor } from './hooks/useDominantColor';
import { IslandShell } from './components/IslandShell';
import { CompactBar } from './components/CompactBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { PanelTabs } from './components/PanelTabs';
import { NowPanel } from './panels/NowPanel';
import { MusicPanel } from './panels/MusicPanel';
import { LyricsPanel } from './panels/LyricsPanel';
import { WeatherPanel } from './panels/WeatherPanel';
import { TimerPanel } from './panels/TimerPanel';
import { SystemPanel } from './panels/SystemPanel';
import { TransferPanel } from './panels/TransferPanel';
import { toLinkedDevice } from '../shared/devicelink';

import './styles.css';
import { ensureSpriteInjected } from './sprite';

function useClock(): string {
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);
  return `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}`;
}

const PANEL_LABEL: Record<string, string> = {
  now: '总览',
  music: '音乐',
  lyrics: '歌词',
  weather: '天气',
  timer: '计时',
  system: '系统',
  clipboard: '剪贴板',
};

function BridgeError(): JSX.Element {
  return (
    <div className="island-error">
      <span>{BRIDGE_UNAVAILABLE}</span>
    </div>
  );
}

function App(): JSX.Element {
  const runtime = useIslandRuntime();
  const snapshot = runtime.snapshot;
  const accent = useDominantColor(runtime.music?.artwork ?? null);
  const clock = useClock();

  const runtimeRef = useRef(runtime);
  runtimeRef.current = runtime;

  const noticeKey = runtime.notices.map((notice) => notice.id).join('|');
  const dwellMs = (runtime.settings?.notification.dwellSeconds ?? 4) * 1000;

  useEffect(() => {
    if (!noticeKey) return;
    const first = runtimeRef.current.notices[0];
    if (!first) return;
    const timer = setTimeout(() => runtimeRef.current.dismissNotice(first.id), dwellMs);
    return () => clearTimeout(timer);
  }, [noticeKey, dwellMs]);

  if (!runtime.bridgeReady) {
    return <BridgeError />;
  }

  if (!snapshot) {
    return <div className="island-boot" />;
  }

  const panel = snapshot.panel;
  const expanded = snapshot.morph === 'expanded';

  return (
    <IslandShell
      snapshot={snapshot}
      accent={accent.hex}
      onHoverChange={(hovered) => {
        window.winisland.island.setHover(hovered);
      }}
      onActivate={() => runtimeRef.current.activate()}
      onCyclePanel={(delta) => runtimeRef.current.cyclePanel(delta)}
    >
      <div className="island-body">
        {expanded && <PanelTabs active={panel} onSelect={runtime.setPanel} />}

        {expanded ? (
          <div className="island-content" key={panel}>
            <ErrorBoundary label={PANEL_LABEL[panel] ?? panel}>
              {panel === 'now' && (
                <NowPanel
                  music={runtime.music}
                  weather={runtime.weather}
                  notices={runtime.notices}
                  timer={runtime.timer}
                  onCommand={runtime.command}
                />
              )}
              {panel === 'music' && <MusicPanel session={runtime.music} onCommand={runtime.command} />}
              {panel === 'lyrics' && (
                <LyricsPanel
                  document={runtime.lyrics}
                  positionMs={runtime.music?.positionMs ?? 0}
                  onReload={runtime.reloadLyrics}
                />
              )}
              {panel === 'weather' && <WeatherPanel report={runtime.weather} onRefresh={runtime.refreshWeather} />}
              {panel === 'timer' && (
                <TimerPanel
                  state={runtime.timer}
                  onStart={runtime.startTimer}
                  onPause={runtime.pauseTimer}
                  onResume={runtime.resumeTimer}
                  onReset={runtime.resetTimer}
                  onSkip={runtime.skipTimer}
                />
              )}
              {panel === 'system' && (
                <SystemPanel
                  state={runtime.system}
                  performance={runtime.performance}
                  onVolume={runtime.setVolume}
                  onToggleMute={runtime.toggleMute}
                  onBrightness={runtime.setBrightness}
                />
              )}
              {panel === 'clipboard' && (
                <TransferPanel
                  entries={runtime.clipboard}
                  devices={(runtime.softbus?.peers ?? []).map((peer) =>
                    toLinkedDevice(
                      peer,
                      (runtime.softbus?.sessions ?? []).map((session) => session.deviceId),
                    ),
                  )}
                  linkingEnabled={runtime.settings?.softbus.enabled ?? false}
                  onWrite={runtime.writeClipboard}
                  onPin={runtime.pinClipboard}
                  onRemove={runtime.removeClipboard}
                  onClear={runtime.clearClipboard}
                  onSendText={runtime.sendToDevice}
                  onPickFile={runtime.pickFile}
                  onSendFile={runtime.sendFileToDevice}
                  onRefreshDevices={runtime.announce}
                  onRequestPair={runtime.requestPair}
                  onConfirmPair={runtime.confirmPair}
                />
              )}
            </ErrorBoundary>
          </div>
        ) : snapshot.morph === 'idle' ? (
          <ErrorBoundary label="灵动岛">
            <div className="idle-pill">
              {runtime.notices.length > 0 ? (
                <span className="idle-dot" data-alert="true" />
              ) : (
                <span className="idle-dot" />
              )}
              <span className="idle-clock">{clock}</span>
            </div>
          </ErrorBoundary>
        ) : (
          <ErrorBoundary label="灵动岛">
            <CompactBar
              music={runtime.music}
              weather={runtime.weather}
              notices={runtime.notices}
              timer={runtime.timer}
              clock={clock}
            />
          </ErrorBoundary>
        )}
      </div>
    </IslandShell>
  );
}

ensureSpriteInjected();

const container = document.getElementById('root');
if (container) {
  createRoot(container).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
