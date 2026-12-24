/**
 * @file datagramSocket.ts
 * @description 真实 UDP socket 适配器：把 node dgram 包装成服务可消费的接口
 */

import { createSocket, type Socket } from 'node:dgram';

import type { SocketFactory, SocketLike } from './softBusService';

class DgramSocket implements SocketLike {
  constructor(private readonly inner: Socket) {}

  bind(port: number, address: string, callback: () => void): void {
    this.inner.bind(port, address, callback);
  }

  send(
    buffer: Buffer,
    offset: number,
    length: number,
    port: number,
    address: string,
    callback?: (error: Error | null) => void,
  ): void {
    this.inner.send(buffer, offset, length, port, address, callback);
  }

  close(callback?: () => void): void {
    try {
      this.inner.close(callback);
    } catch {
      callback?.();
    }
  }

  on(event: 'message', listener: (message: Buffer, remote: { address: string; port: number }) => void): void;
  on(event: 'error', listener: (error: Error) => void): void;
  on(event: string, listener: (...args: never[]) => void): void {
    if (event === 'message') {
      this.inner.on('message', (message: Buffer, remote: { address: string; port: number }) => {
        (listener as unknown as (m: Buffer, r: { address: string; port: number }) => void)(message, remote);
      });
      return;
    }
    if (event === 'error') {
      this.inner.on('error', (error: Error) => {
        (listener as unknown as (e: Error) => void)(error);
      });
    }
  }

  setMulticastTTL(ttl: number): void {
    this.inner.setMulticastTTL(ttl);
  }

  addMembership(address: string): void {
    this.inner.addMembership(address);
  }

  setMulticastLoopback(on: boolean): void {
    this.inner.setMulticastLoopback(on);
  }
}

export function createDatagramSocketFactory(): SocketFactory {
  return {
    create(): SocketLike {
      return new DgramSocket(createSocket({ type: 'udp6', reuseAddr: true }));
    },
  };
}

export function describeLocalAddress(address: string): string {
  if (address.includes(':')) return address;
  return address;
}
