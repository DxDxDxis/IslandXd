/**
 * @file IslandShell.tsx
 * @description 灵动岛外壳：iOS 风格的形态过渡、主色调着色、点击展开与滚轮切面板
 * @description 尺寸过渡完全交给 CSS 合成器，React 只在目标值变化时渲染一次，
 *              不做逐帧插值，避免每帧重渲染整棵面板树。
 * @description 尺寸动画期间挂起重内容，动画结束后再放行，让重排只发生一次。
 */

import { useCallback, useEffect, useMemo, useRef, type CSSProperties, type ReactNode } from 'react';
import type { IslandSnapshot } from '../../shared/island-state';
import { morphSignature, useMorphTransition } from '../hooks/useMorphTransition';

export interface IslandShellProps {
  snapshot: IslandSnapshot;
  accent: string;
  onHoverChange(hovered: boolean): void;
  onActivate(): void;
  onCyclePanel(delta: number): void;
  children: ReactNode;
}

const EXPAND_MS = 420;
const PANEL_MS = 280;

export function IslandShell({
  snapshot,
  accent,
  onHoverChange,
  onActivate,
  onCyclePanel,
  children,
}: IslandShellProps): JSX.Element {
  const reduceMotion = snapshot.layout.reduceMotion;

  // 只有形态变化才挂起重内容；面板切换尺寸变化小，内容保持可见才连贯
  const signature = useMemo(() => morphSignature(snapshot.morph), [snapshot.morph]);

  const transition = useMorphTransition(signature, {
    durationMs: snapshot.morph === 'expanded' ? EXPAND_MS : PANEL_MS,
    enabled: !reduceMotion,
  });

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
    width: snapshot.width,
    height: snapshot.height,
    borderRadius: snapshot.radius,
    opacity: snapshot.layout.opacity / 100,
    ['--island-accent' as string]: accent,
    ['--morph-ms' as string]: `${snapshot.morph === 'expanded' ? EXPAND_MS : PANEL_MS}ms`,
  };

  return (
    <div
      className="island-root"
      data-morph={snapshot.morph}
      data-panel={snapshot.panel}
      data-hovered={snapshot.hovered}
      data-animating={transition.animating}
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
      <div className="island-surface" data-suspended={transition.animating}>
        {children}
      </div>
    </div>
  );
}
