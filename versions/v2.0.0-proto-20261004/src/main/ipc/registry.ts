/**
 * @file registry.ts
 * @description 类型安全的 IPC 注册器与调用器
 * @description 通道名、请求与响应类型由共享契约推导，任一端不匹配即编译失败
 */

import { ipcMain, ipcRenderer, type IpcMainInvokeEvent, type BrowserWindow } from 'electron';
import type { IpcChannel, IpcEventChannel, IpcEventMap, IpcRequest, IpcResponse } from '../../shared/ipc-contract';

export type RequestHandler<C extends IpcChannel> = (
  event: IpcMainInvokeEvent,
  request: IpcRequest<C>,
) => IpcResponse<C> | Promise<IpcResponse<C>>;

export type HandlerRegistry = { [C in IpcChannel]?: RequestHandler<C> };

export function registerHandlers(registry: HandlerRegistry): () => void {
  const registered = Object.keys(registry) as IpcChannel[];
  for (const channel of registered) {
    const handler = registry[channel] as RequestHandler<IpcChannel> | undefined;
    if (!handler) continue;
    ipcMain.handle(channel, ((event: IpcMainInvokeEvent, request: unknown) =>
      handler(event, request as IpcRequest<IpcChannel>)) as Parameters<typeof ipcMain.handle>[1]);
  }
  return () => {
    for (const channel of registered) ipcMain.removeHandler(channel);
  };
}

export function createInvoker(): <C extends IpcChannel>(channel: C, request: IpcRequest<C>) => Promise<IpcResponse<C>> {
  return <C extends IpcChannel>(channel: C, request: IpcRequest<C>): Promise<IpcResponse<C>> =>
    ipcRenderer.invoke(channel, request) as Promise<IpcResponse<C>>;
}

export function createEventSubscriber(): <C extends IpcEventChannel>(
  channel: C,
  listener: (payload: IpcEventMap[C]) => void,
) => () => void {
  return <C extends IpcEventChannel>(channel: C, listener: (payload: IpcEventMap[C]) => void): (() => void) => {
    const wrapped = (_event: unknown, payload: IpcEventMap[C]): void => listener(payload);
    ipcRenderer.on(channel, wrapped);
    return () => ipcRenderer.removeListener(channel, wrapped);
  };
}

export function broadcast<C extends IpcEventChannel>(target: BrowserWindow, channel: C, payload: IpcEventMap[C]): void {
  if (target.isDestroyed()) return;
  target.webContents.send(channel, payload);
}
