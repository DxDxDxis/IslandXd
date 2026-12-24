/**
 * @file tray.ts
 * @description 托盘服务：常驻入口、形态快捷操作与退出路径
 */

import { Menu, Tray, app, nativeImage } from 'electron';
import { join } from 'node:path';
import type { IslandWindowService } from '../window/islandWindow';

export interface TrayService {
  dispose(): void;
}

export interface TrayServiceOptions {
  island: IslandWindowService;
  iconPath?: string;
  onOpenSettings(): void;
  onQuit(): void;
}

export function createTray(options: TrayServiceOptions): TrayService {
  const icon = options.iconPath
    ? nativeImage.createFromPath(options.iconPath)
    : nativeImage.createFromPath(join(__dirname, '../../resources/tray.png'));

  const tray = new Tray(icon.isEmpty() ? nativeImage.createEmpty() : icon);
  tray.setToolTip('WinIsland');

  const menu = Menu.buildFromTemplate([
    { label: '展开', click: () => options.island.activate() },
    { label: '收起', click: () => options.island.morph('idle') },
    { type: 'separator' },
    { label: '设置', click: options.onOpenSettings },
    { type: 'separator' },
    { label: `关于 ${app.getVersion()}`, enabled: false },
    { label: '退出', click: options.onQuit },
  ]);
  tray.setContextMenu(menu);

  return {
    dispose(): void {
      tray.destroy();
    },
  };
}
