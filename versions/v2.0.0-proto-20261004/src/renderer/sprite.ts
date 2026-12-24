/**
 * @file sprite.ts
 * @description 注入 HarmonyOS Symbol SVG sprite，使图标组件可用 <use> 引用
 * @description 内联而非外链，避免透明窗口加载外部资源造成闪烁
 */

import sprite from './assets/icons-source/hm-symbol.svg?raw';

let injected = false;

export function ensureSpriteInjected(): void {
  if (injected) return;
  const container = document.createElement('div');
  container.setAttribute('aria-hidden', 'true');
  container.style.display = 'none';
  container.innerHTML = sprite;
  document.body.appendChild(container);
  injected = true;
}
