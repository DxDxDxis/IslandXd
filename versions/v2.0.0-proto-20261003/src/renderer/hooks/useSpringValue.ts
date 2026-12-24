/**
 * @file useSpringValue.ts
 * @description 弹簧插值：以物理参数驱动数值过渡，替代固定时长缓动
 * @description 目标值变化时从当前位置继续，不会跳变
 */

import { useEffect, useRef, useState } from 'react';

export interface SpringConfig {
  stiffness?: number;
  damping?: number;
  mass?: number;
  precision?: number;
  enabled?: boolean;
}

interface SpringBody {
  value: number;
  velocity: number;
}

export function useSpringValue(target: number, config: SpringConfig = {}): number {
  const stiffness = config.stiffness ?? 170;
  const damping = config.damping ?? 22;
  const mass = config.mass ?? 1;
  const precision = config.precision ?? 0.01;
  const enabled = config.enabled ?? true;

  const [display, setDisplay] = useState(target);
  const body = useRef<SpringBody>({ value: target, velocity: 0 });
  const frame = useRef<number | null>(null);
  const lastTime = useRef(0);

  useEffect(() => {
    if (!enabled) {
      body.current = { value: target, velocity: 0 };
      setDisplay(target);
      return;
    }
    if (frame.current !== null) return;
    lastTime.current = performance.now();

    const step = (time: number): void => {
      const deltaMs = Math.min(32, time - lastTime.current);
      lastTime.current = time;
      const dt = deltaMs / 1000;
      const { value, velocity } = body.current;

      const force = -stiffness * (value - target);
      const drag = -damping * velocity;
      const acceleration = (force + drag) / mass;

      const nextVelocity = velocity + acceleration * dt;
      const nextValue = value + nextVelocity * dt;

      const settled = Math.abs(nextValue - target) < precision && Math.abs(nextVelocity) < precision;
      if (settled) {
        body.current = { value: target, velocity: 0 };
        setDisplay(target);
        frame.current = null;
        return;
      }

      body.current = { value: nextValue, velocity: nextVelocity };
      setDisplay(nextValue);
      frame.current = requestAnimationFrame(step);
    };

    frame.current = requestAnimationFrame(step);
    return () => {
      if (frame.current !== null) {
        cancelAnimationFrame(frame.current);
        frame.current = null;
      }
    };
  }, [target, stiffness, damping, mass, precision, enabled]);

  return display;
}
