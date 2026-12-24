/**
 * @file capabilities.ts
 * @description 插件能力标识与校验谓词，供共享层与宿主层共同引用
 */

export const PLUGIN_CAPABILITIES = [
  'storage',
  'http',
  'notify',
  'settings.read',
  'settings.subscribe',
  'media.control',
  'window.morph',
] as const;

export type PluginCapability = (typeof PLUGIN_CAPABILITIES)[number];

export function isPluginCapability(value: unknown): value is PluginCapability {
  return typeof value === 'string' && (PLUGIN_CAPABILITIES as readonly string[]).includes(value);
}
