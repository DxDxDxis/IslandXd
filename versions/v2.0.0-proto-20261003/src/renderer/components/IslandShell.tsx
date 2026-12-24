/**
 * @file IslandShell.tsx
 * @description 灵动岛外壳：形态驱动尺寸过渡、主色调着色、点击展开与滚轮切面板
 * @description 尺寸以主进程快照中的实际值为准，渲染层不自行推导，避免窗口与 DOM 不一致
 */

import { useCallback, useEffect, useRef, type CSSProperties, type ReactNode } from 'react';
import type { IslandSnapshot } from '../../shared/island-state';
import { useSpringValue } from '../hooks/useSpringValue';

export interface IslandShellProps {
  snapshot: IslandSnapshot;
  accent: string;
  onHoverChange(hovered: boolean): void;
  onActivate(): void;
  onCyclePanel(delta: number): void;
  children: ReactNode;
}

export function IslandShell({
  snapshot,
  accent,
  onHoverChange,
  onActivate,
  onCyclePanel,
  children,
}: IslandShellProps): JSX.Element {
  const reduceMotion = snapshot.layout.reduceMotion;

  const width = useSpringValue(snapshot.width, { stiffness: 210, damping: 26, enabled: !reduceMotion });
  const height = useSpringValue(snapshot.height, { stiffness: 210, damping: 26, enabled: !reduceMotion });
  const radius = useSpringValue(snapshot.radius, { stiffness: 240, damping: 28, enabled: !reduceMotion });

  const wheelLock = useRef(0);

  const handleWheel = useCallback(
    (event: React.WheelEvent) => {
      const now = Date.now();
      if (now - wheelLock.current < 320) return;
      const magnitude = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (Math.abs(magnitude) < 12) return;
      wheelLock.current = now;
      onCyclePanel(magnitude > 0 ? 1 : -1);
    },
    [onCyclePanel],
  );

  useEffect(() => {
    const onKey = (event: KeyboardEvent): void => {
      if (event.key === 'ArrowRight') onCyclePanel(1);
      else if (event.key === 'ArrowLeft') onCyclePanel(-1);
      else if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault();
        onActivate();
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onCyclePanel, onActivate]);

  const style: CSSProperties = {
    width: reduceMotion ? snapshot.width : Math.round(width),
    height: reduceMotion ? snapshot.height : Math.round(height),
    borderRadius: reduceMotion ? snapshot.radius : Math.round(radius),
    opacity: snapshot.layout.opacity / 100,
    ['--island-accent' as string]: accent,
  };

  return (
    <div
      className="island-root"
      data-morph={snapshot.morph}
      data-panel={snapshot.panel}
      data-hovered={snapshot.hovered}
      style={style}
      onMouseEnter={() => onHoverChange(true)}
      onMouseLeave={() => onHoverChange(false)}
      onWheel={handleWheel}
      onClick={onActivate}
      role="button"
      tabIndex={-1}
      aria-label="灵动岛"
    >
      <div className="island-glow" aria-hidden="true" />
      <div className="island-surface">{children}</div>
    </div>
  );
}
