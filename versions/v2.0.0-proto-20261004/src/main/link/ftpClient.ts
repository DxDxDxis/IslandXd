/**
 * @file ftpClient.ts
 * @description 最小 FTP 客户端：只实现列目录、下载、上传、删除
 * @description 直接按 RFC 959 走控制连接 + PASV 数据连接，不引第三方依赖
 * @description 用于对接小米「远程管理」等手机端 FTP 服务
 */

import { connect, type Socket } from 'node:net';

export interface FtpEntry {
  name: string;
  type: 'file' | 'dir';
  size: number;
  modified: string;
}

export interface FtpConfig {
  host: string;
  port: number;
  user?: string;
  password?: string;
  timeoutMs?: number;
}

export class FtpError extends Error {
  constructor(
    message: string,
    readonly code: string,
  ) {
    super(message);
    this.name = 'FtpError';
  }
}

const DEFAULT_TIMEOUT = 8000;

function parsePasv(reply: string): { host: string; port: number } {
  const match = /\((\d+),(\d+),(\d+),(\d+),(\d+),(\d+)\)/.exec(reply);
  if (!match) throw new FtpError(`无法解析 PASV 响应: ${reply}`, 'PASV_PARSE');
  const [, a, b, c, d, hi, lo] = match;
  if (!a || !b || !c || !d || !hi || !lo) throw new FtpError('PASV 字段缺失', 'PASV_PARSE');
  return {
    host: `${a}.${b}.${c}.${d}`,
    port: Number(hi) * 256 + Number(lo),
  };
}

/** 解析 Unix 风格 LIST 输出：drwxr-xr-x 1 owner group 4096 Jan 01 12:00 name */
export function parseListLine(line: string): FtpEntry | null {
  const trimmed = line.trim();
  if (trimmed.length === 0) return null;
  const match = /^([-dl])([rwxstST-]{9})\s+\d+\s+\S+\s+\S+\s+(\d+)\s+(\w{3}\s+\d{1,2}\s+[\d:]{4,5})\s+(.+)$/.exec(
    trimmed,
  );
  if (!match) return null;
  const [, kind, , size, modified, name] = match;
  if (!kind || !size || !modified || !name) return null;
  const clean = name.trim();
  if (clean === '.' || clean === '..') return null;
  return {
    name: clean,
    type: kind === 'd' ? 'dir' : 'file',
    size: Number(size),
    modified,
  };
}

export function parseList(raw: string): FtpEntry[] {
  const entries: FtpEntry[] = [];
  for (const line of raw.split(/\r?\n/)) {
    const entry = parseListLine(line);
    if (entry) entries.push(entry);
  }
  return entries;
}

export class FtpClient {
  private socket: Socket | null = null;
  private buffer = '';
  private readonly timeoutMs: number;

  constructor(private readonly config: FtpConfig) {
    this.timeoutMs = config.timeoutMs ?? DEFAULT_TIMEOUT;
  }

  private waitReply(): Promise<string> {
    return new Promise((resolve, reject) => {
      const socket = this.socket;
      if (!socket) {
        reject(new FtpError('未连接', 'NOT_CONNECTED'));
        return;
      }
      const timer = setTimeout(() => {
        socket.removeAllListeners('data');
        reject(new FtpError('等待响应超时', 'TIMEOUT'));
      }, this.timeoutMs);

      const onData = (chunk: Buffer): void => {
        this.buffer += chunk.toString('utf8');
        // 多行响应以 "xyz " 结尾（空格表示最后一行），单行以 \r\n 结束
        if (/\n\d{3} /.test(this.buffer) || /^\d{3} [^\n]*\r?\n$/.test(this.buffer)) {
          clearTimeout(timer);
          socket.removeListener('data', onData);
          const reply = this.buffer;
          this.buffer = '';
          resolve(reply);
        }
      };
      socket.on('data', onData);
      socket.once('error', (error) => {
        clearTimeout(timer);
        reject(new FtpError(error.message, 'SOCKET'));
      });
    });
  }

  private send(command: string): Promise<string> {
    const socket = this.socket;
    if (!socket) return Promise.reject(new FtpError('未连接', 'NOT_CONNECTED'));
    socket.write(`${command}\r\n`);
    return this.waitReply();
  }

  private assert(reply: string, command: string): string {
    const code = Number(reply.slice(0, 3));
    if (code >= 400) throw new FtpError(`${command} 失败: ${reply.split('\n')[0]}`, `FTP_${code}`);
    return reply;
  }

  async connect(): Promise<void> {
    const socket = connect({ host: this.config.host, port: this.config.port });
    this.socket = socket;
    await new Promise<void>((resolve, reject) => {
      const timer = setTimeout(() => reject(new FtpError('连接超时', 'CONNECT_TIMEOUT')), this.timeoutMs);
      socket.once('connect', () => {
        clearTimeout(timer);
        resolve();
      });
      socket.once('error', (error) => {
        clearTimeout(timer);
        reject(new FtpError(error.message, 'CONNECT'));
      });
    });

    this.assert(await this.waitReply(), '欢迎');

    this.assert(await this.send(`USER ${this.config.user ?? 'anonymous'}`), 'USER');
    this.assert(await this.send(`PASS ${this.config.password ?? ''}`), 'PASS');
    this.assert(await this.send('TYPE I'), 'TYPE');
  }

  private async openData(command: string): Promise<{ socket: Socket; done: Promise<string> }> {
    const pasv = await this.send('PASV');
    this.assert(pasv, 'PASV');
    const target = parsePasv(pasv);

    const dataSocket = await new Promise<Socket>((resolve, reject) => {
      const socket = connect({ host: target.host, port: target.port });
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new FtpError('数据连接超时', 'DATA_TIMEOUT'));
      }, this.timeoutMs);
      socket.once('connect', () => {
        clearTimeout(timer);
        resolve(socket);
      });
      socket.once('error', (error) => {
        clearTimeout(timer);
        reject(new FtpError(error.message, 'DATA_CONNECT'));
      });
    });

    const done = this.send(command);
    return { socket: dataSocket, done };
  }

  async list(path = '/'): Promise<FtpEntry[]> {
    const { socket, done } = await this.openData(`LIST ${path}`);
    const raw = await new Promise<string>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new FtpError('列目录超时', 'LIST_TIMEOUT'));
      }, this.timeoutMs);
      socket.on('data', (chunk) => chunks.push(chunk));
      socket.once('end', () => {
        clearTimeout(timer);
        resolve(Buffer.concat(chunks).toString('utf8'));
      });
      socket.once('error', (error) => {
        clearTimeout(timer);
        reject(new FtpError(error.message, 'LIST'));
      });
    });
    await done;
    socket.destroy();
    await this.waitReply();
    return parseList(raw);
  }

  async download(remotePath: string): Promise<Buffer> {
    const { socket, done } = await this.openData(`RETR ${remotePath}`);
    const data = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const timer = setTimeout(() => {
        socket.destroy();
        reject(new FtpError('下载超时', 'RETR_TIMEOUT'));
      }, this.timeoutMs * 6);
      socket.on('data', (chunk) => chunks.push(chunk));
      socket.once('end', () => {
        clearTimeout(timer);
        resolve(Buffer.concat(chunks));
      });
      socket.once('error', (error) => {
        clearTimeout(timer);
        reject(new FtpError(error.message, 'RETR'));
      });
    });
    await done;
    socket.destroy();
    await this.waitReply();
    return data;
  }

  async upload(remotePath: string, content: Buffer): Promise<void> {
    const { socket, done } = await this.openData(`STOR ${remotePath}`);
    await new Promise<void>((resolve, reject) => {
      socket.end(content, () => resolve());
      socket.once('error', (error) => reject(new FtpError(error.message, 'STOR')));
    });
    await done;
    socket.destroy();
    await this.waitReply();
  }

  async remove(remotePath: string): Promise<void> {
    this.assert(await this.send(`DELE ${remotePath}`), 'DELE');
  }

  async mkdir(remotePath: string): Promise<void> {
    this.assert(await this.send(`MKD ${remotePath}`), 'MKD');
  }

  async pwd(): Promise<string> {
    const reply = this.assert(await this.send('PWD'), 'PWD');
    const match = /"([^"]+)"/.exec(reply);
    return match?.[1] ?? '/';
  }

  async cwd(path: string): Promise<void> {
    this.assert(await this.send(`CWD ${path}`), 'CWD');
  }

  quit(): void {
    if (this.socket) {
      this.socket.write('QUIT\r\n');
      this.socket.destroy();
      this.socket = null;
    }
  }
}

/** 探测一个端口是否是 FTP 服务：能连上且欢迎码为 220 */
export function probeFtp(host: string, port: number, timeoutMs = 1200): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    let settled = false;
    const finish = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    socket.once('connect', () => clearTimeout(timer));
    socket.once('data', (chunk: Buffer) => {
      clearTimeout(timer);
      finish(chunk.toString('utf8').startsWith('220'));
    });
    socket.once('error', () => {
      clearTimeout(timer);
      finish(false);
    });
  });
}

/** 探测一个端口是否是 HTTP 服务：发 HEAD，能拿到 HTTP 响应行即可 */
export function probeHttp(host: string, port: number, timeoutMs = 1200): Promise<boolean> {
  return new Promise((resolve) => {
    const socket = connect({ host, port });
    let settled = false;
    const finish = (ok: boolean): void => {
      if (settled) return;
      settled = true;
      socket.destroy();
      resolve(ok);
    };
    const timer = setTimeout(() => finish(false), timeoutMs);
    socket.once('connect', () => {
      socket.write(`HEAD / HTTP/1.0\r\nHost: ${host}\r\n\r\n`);
    });
    socket.once('data', (chunk: Buffer) => {
      clearTimeout(timer);
      finish(/^HTTP\/\d/.test(chunk.toString('utf8')));
    });
    socket.once('error', () => {
      clearTimeout(timer);
      finish(false);
    });
  });
}
