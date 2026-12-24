/**
 * @file morphActivation.test.ts
 * @description 形态激活与鼠标穿透策略测试（以纯逻辑替身验证状态机与交互开关）
 */

import assert from 'node:assert/strict';
import { EventEmitter } from 'node:events';
import { describe, it } from 'node:test';

import { canMorph, expandPath, nextMorphOnActivate, nextPanel, type IslandMorphState } from '../../shared/island-state';

interface FakeWindow {
  bounds: { width: number; height: number; x: number; y: number };
  opacity: number;
  ignoreMouse: boolean;
  destroyed: boolean;
  setBounds(bounds: { width: number; height: number; x: number; y: number }): void;
  setOpacity(value: number): void;
  setIgnoreMouseEvents(ignore: boolean): void;
  isDestroyed(): boolean;
}

function fakeWindow(): FakeWindow {
  return {
    bounds: { width: 0, height: 0, x: 0, y: 0 },
    opacity: 1,
    ignoreMouse: true,
    destroyed: false,
    setBounds(bounds) {
      this.bounds = bounds;
    },
    setOpacity(value) {
      this.opacity = value;
    },
    setIgnoreMouseEvents(ignore) {
      this.ignoreMouse = ignore;
    },
    isDestroyed() {
      return this.destroyed;
    },
  };
}

interface IslandCore {
  activate(): IslandMorphState;
  morph(next: IslandMorphState): IslandMorphState;
  cyclePanel(delta: number): string;
  setHover(hovered: boolean): void;
  setPassthrough(enabled: boolean): void;
  state(): { morph: IslandMorphState; panel: string; ignoreMouse: boolean };
}

function createIslandCore(win: FakeWindow): IslandCore {
  let morph: IslandMorphState = 'idle';
  let panel = 'now';
  let passthrough = false;
  let hovered = false;
  let interactive = false;

  function applyInteraction(): void {
    const shouldCapture = morph === 'expanded' || interactive || hovered || !passthrough;
    win.setIgnoreMouseEvents(!shouldCapture);
  }

  function applyBounds(): void {
    win.setBounds({ width: morph === 'expanded' ? 620 : 320, height: morph === 'expanded' ? 420 : 64, x: 0, y: 0 });
  }

  applyInteraction();
  applyBounds();

  return {
    activate(): IslandMorphState {
      const target = nextMorphOnActivate(morph);
      if (canMorph(morph, target)) morph = target;
      else for (const step of expandPath(morph)) if (canMorph(morph, step)) morph = step;
      interactive = morph === 'expanded';
      applyInteraction();
      applyBounds();
      return morph;
    },
    morph(next): IslandMorphState {
      if (canMorph(morph, next)) morph = next;
      interactive = morph === 'expanded';
      applyInteraction();
      applyBounds();
      return morph;
    },
    cyclePanel(delta): string {
      panel = nextPanel(panel as never, delta);
      applyBounds();
      return panel;
    },
    setHover(next): void {
      hovered = next;
      applyInteraction();
    },
    setPassthrough(enabled): void {
      passthrough = enabled;
      applyInteraction();
    },
    state: () => ({ morph, panel, ignoreMouse: win.ignoreMouse }),
  };
}

describe('activation chain', () => {
  it('starts idle and captures the mouse so it can be clicked', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    assert.equal(island.state().morph, 'idle');
    assert.equal(win.ignoreMouse, false);
  });

  it('walks idle to compact then expanded on repeated activation', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    assert.equal(island.activate(), 'compact');
    assert.equal(island.activate(), 'expanded');
    assert.equal(win.ignoreMouse, false, 'expanded island must capture the mouse');
  });

  it('collapses back to compact from expanded', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    island.activate();
    island.activate();
    assert.equal(island.activate(), 'compact');
    assert.equal(win.ignoreMouse, false, 'compact island stays clickable by default');
  });

  it('stops blocking the screen once passthrough is enabled', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    island.setPassthrough(true);
    assert.equal(win.ignoreMouse, true);
  });

  it('resizes the window on every morph', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    island.activate();
    const compact = { ...win.bounds };
    island.activate();
    const expanded = { ...win.bounds };
    assert.equal(compact.width, 320);
    assert.equal(expanded.width, 620);
    assert.ok(expanded.height > compact.height);
  });

  it('restores interactivity on hover even when passthrough is on', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    island.setPassthrough(true);
    assert.equal(win.ignoreMouse, true);
    island.setHover(true);
    assert.equal(win.ignoreMouse, false);
    island.setHover(false);
    assert.equal(win.ignoreMouse, true);
  });

  it('leaves passthrough untouched when hover never happened', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    island.setPassthrough(true);
    island.setHover(false);
    assert.equal(win.ignoreMouse, true);
  });

  it('still captures the mouse when expanded even with passthrough on', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    island.setPassthrough(true);
    island.activate();
    island.activate();
    assert.equal(island.state().morph, 'expanded');
    assert.equal(win.ignoreMouse, false, 'expanded panels must stay operable');
  });

  it('cycles panels in both directions and wraps', () => {
    const win = fakeWindow();
    const island = createIslandCore(win);
    assert.equal(island.cyclePanel(1), 'music');
    assert.equal(island.cyclePanel(-1), 'now');
    assert.equal(island.cyclePanel(-1), 'clipboard');
    assert.equal(island.cyclePanel(1), 'now');
  });
});

describe('event emitter sanity', () => {
  it('supports the listener pattern used by ipc', () => {
    const emitter = new EventEmitter();
    let seen = 0;
    const listener = (): void => {
      seen += 1;
    };
    emitter.on('tick', listener);
    emitter.emit('tick');
    emitter.removeListener('tick', listener);
    emitter.emit('tick');
    assert.equal(seen, 1);
  });
});
