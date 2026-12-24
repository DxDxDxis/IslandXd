/**
 * @file index.ts
 * @description 插件 SDK 入口：为插件作者提供宿主 API 与清单类型
 */

export type {
  PluginCapability,
  PluginManifest,
  PluginContext,
  PluginApi,
  PluginModule,
} from '../../src/main/plugin/capabilities';

export { PLUGIN_CAPABILITIES, validateManifest, isPluginCapability, isDomainAllowed } from '../../src/main/plugin/capabilities';
export { HOST_API_VERSION } from '../../src/main/plugin/host';

export function definePlugin(module: {
  activate(context: import('../../src/main/plugin/capabilities').PluginContext): Promise<void> | void;
  deactivate?(): Promise<void> | void;
}): typeof module {
  return module;
}
