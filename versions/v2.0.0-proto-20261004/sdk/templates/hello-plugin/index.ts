import type { PluginContext } from '../../../src/main/plugin/capabilities';

let dispose: (() => void) | null = null;

export function activate(context: PluginContext): void {
  const settings = context.api.settings;
  const notify = context.api.notify;
  if (!settings || !notify) return;
  dispose = settings.subscribe((next) => {
    if (!next.notification.enabled) return;
    notify.publish({ title: '设置已更新', body: `停留时间 ${next.notification.dwellSeconds}s` });
  });
}

export function deactivate(): void {
  dispose?.();
  dispose = null;
}
