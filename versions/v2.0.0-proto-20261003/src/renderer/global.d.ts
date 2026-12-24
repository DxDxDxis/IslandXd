import type { WinIslandApi } from '../preload';

declare global {
  interface Window {
    winisland: WinIslandApi;
  }
}

export {};
