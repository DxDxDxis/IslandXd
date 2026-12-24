/**
 * @file useMorphTransition.ts
 * @description 形态过渡门控：尺寸动画期间挂起重内容，动画结束后再放行
 * @description 重型面板在尺寸动画期间参与布局会让每一帧都做一次完整重排，
 *              这是掉帧的主要来源。这里用 CSS 过渡的结束事件把重内容的
 *              挂载时机推到动画之后，动画期间只留外壳在动。
 */

import { useEffect, useRef, useState } from 'react';

export interface MorphTransitionOptions {
  durationMs: number;
  enabled?: boolean;
}

export interface MorphTransition {
  animating: boolean;
  settle(): void;
}

export function useMorphTransition(
  signature: string,
  options: MorphTransitionOptions,
): MorphTransition {
  const { durationMs, enabled = true } = options;
  const [animating, setAnimating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const previous = useRef(signature);

  useEffect(() => {
    if (!enabled) {
      previous.current = signature;
      setAnimating(false);
      return;
    }
    if (previous.current === signature) return;
    previous.current = signature;

    setAnimating(true);
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => setAnimating(false), durationMs);

    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, [signature, durationMs, enabled]);

  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current);
    },
    [],
  );

  return {
    animating,
    settle: () => {
      if (timer.current) clearTimeout(timer.current);
      previous.current = signature;
      setAnimating(false);
    },
  };
}

export function morphSignature(morph: string): string {
  return morph;
}
