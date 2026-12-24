/**
 * @file resilience.ts
 * @description 主进程韧性装配：把日志与全局异常兜底接到 Electron app 上
 * @description 纯粹的可测逻辑在同级 logWriter 中，本文件只负责接线
 */

import { createLogger, writeLogLine, type Logger } from './logWriter';
import { LOG_DIRECTORY } from './constants';

export type { Logger };
export { MAX_LOG_FILES, MAX_LOG_BYTES, LOG_FILE_NAME } from './logWriter';

let logger: Logger = createLogger(LOG_DIRECTORY);

export function loggerFor(directory: string): Logger {
  return createLogger(directory);
}

export function logLine(level: 'info' | 'warn' | 'error', message: string): void {
  logger[level](message);
}

export function resetLogger(directory: string = LOG_DIRECTORY): void {
  logger = createLogger(directory);
}

export interface ResilienceOptions {
  onFatal?(error: Error): void;
  quitOnFatal?: boolean;
}

let installed = false;

export function installResilience(options: ResilienceOptions = {}): void {
  if (installed) return;
  installed = true;

  process.on('uncaughtException', (error) => {
    logLine('error', `uncaughtException: ${error.stack ?? error.message}`);
    options.onFatal?.(error);
    if (options.quitOnFatal) process.exit(1);
  });

  process.on('unhandledRejection', (reason) => {
    const detail = reason instanceof Error ? (reason.stack ?? reason.message) : String(reason);
    logLine('error', `unhandledRejection: ${detail}`);
  });
}

export function uninstallResilience(): void {
  process.removeAllListeners('uncaughtException');
  process.removeAllListeners('unhandledRejection');
  installed = false;
}

export interface ElectronAppLike {
  on(event: 'child-process-gone', listener: (event: unknown, details: { type: string; reason: string }) => void): void;
  on(
    event: 'render-process-gone',
    listener: (event: unknown, contents: { id: number }, details: { reason: string; exitCode: number }) => void,
  ): void;
}

export function installRendererResilience(app: ElectronAppLike): void {
  app.on('child-process-gone', (_event, details) => {
    writeLogLine(LOG_DIRECTORY, 'warn', `child-process-gone type=${details.type} reason=${details.reason}`);
  });
  app.on('render-process-gone', (_event, contents, details) => {
    writeLogLine(
      LOG_DIRECTORY,
      'error',
      `render-process-gone id=${contents.id} reason=${details.reason} exit=${details.exitCode}`,
    );
  });
}
