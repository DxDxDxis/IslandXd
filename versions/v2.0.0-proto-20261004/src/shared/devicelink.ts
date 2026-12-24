/**
 * @file devicelink.ts
 * @description 跨厂商互联：所有品牌走同一套能力模型，不分三六九等
 * @description 核心原则：厂商只是「用哪种开放协议连」的差异，不是能力等级的差异。
 *              界面上厂商只作为设备条目的副标注，任何品牌都不单独占入口。
 * @description 四种通道全部是本机自实现的开放协议，不委托任何闭源客户端：
 *   - dsoftbus：鸿蒙，基于 OpenHarmony 官方源码
 *   - localsend：任何装了 LocalSend 的设备（含 iPhone、Mac）
 *   - http：OPPO 随身工作台 / vivo 网页传，标准 HTTP
 *   - ftp：小米远程管理，标准 FTP (RFC 959)
 */

export type ChannelKind = 'dsoftbus' | 'localsend' | 'http' | 'ftp';

export type LinkVendor =
  | 'harmony'
  | 'oplus'
  | 'xiaomi'
  | 'vivo'
  | 'honor'
  | 'localsend'
  | 'apple'
  | 'generic';

export type LinkDeviceKind =
  | 'phone'
  | 'tablet'
  | 'laptop'
  | 'desktop'
  | 'watch'
  | 'tv'
  | 'speaker'
  | 'unknown';

export type LinkCapability =
  | 'fileTransfer'
  | 'clipboardSync'
  | 'notificationMirror'
  | 'mediaHandover';

export interface ChannelProfile {
  kind: ChannelKind;
  capabilities: readonly LinkCapability[];
  /** 手机端开启路径，直接告诉用户去哪开，不给"请安装客户端"这种空话 */
  setupPath: string;
  setupUrl: string;
  /** 局域网探测端口 */
  probePorts: readonly number[];
  auth: 'pin' | 'userpass' | 'pairing' | 'none';
  pinLength?: number;
  defaultUser?: string;
  /** 官方云端网页版，跨网兜底 */
  cloudUrl?: string;
}

export interface VendorProfile {
  vendor: LinkVendor;
  label: string;
  brands: readonly string[];
  channel: ChannelProfile;
}

export const VENDOR_PROFILES: Record<LinkVendor, VendorProfile> = {
  harmony: {
    vendor: 'harmony',
    label: '鸿蒙',
    brands: ['HUAWEI', 'HarmonyOS', 'Harmony', 'OHOS'],
    channel: {
      kind: 'dsoftbus',
      capabilities: ['fileTransfer', 'clipboardSync', 'notificationMirror', 'mediaHandover'],
      setupPath: '设置 → 超级终端 → 允许被附近设备发现',
      setupUrl: 'https://www.harmonyos.com/',
      probePorts: [5684],
      auth: 'pairing',
      pinLength: 6,
    },
  },
  oplus: {
    vendor: 'oplus',
    label: 'OPPO / 一加 / realme',
    brands: ['OPPO', 'realme', 'OnePlus', '真我', '一加'],
    channel: {
      kind: 'http',
      capabilities: ['fileTransfer', 'clipboardSync'],
      setupPath: '设置 → 连接与共享 → 随身工作台 → 开启（ColorOS 16：设置 → 设备互联 → 与电脑互联 → 网页端访问本机）',
      setupUrl: 'https://cloud.oppo.com',
      probePorts: [8888, 8080, 8848],
      auth: 'pin',
      pinLength: 6,
      cloudUrl: 'https://cloud.oppo.com',
    },
  },
  xiaomi: {
    vendor: 'xiaomi',
    label: '小米 / 红米',
    brands: ['Xiaomi', 'MI ', 'Redmi', 'POCO', '小米', '红米'],
    channel: {
      kind: 'ftp',
      capabilities: ['fileTransfer', 'clipboardSync'],
      setupPath: '文件管理 → 右上角 ⋮ → 远程管理 → 设置用户名密码 → 启动服务',
      setupUrl: 'https://www.mi.com',
      probePorts: [2121, 21],
      auth: 'userpass',
      defaultUser: 'admin',
      cloudUrl: 'https://i.mi.com',
    },
  },
  vivo: {
    vendor: 'vivo',
    label: 'vivo / iQOO',
    brands: ['vivo', 'iQOO'],
    channel: {
      kind: 'http',
      capabilities: ['fileTransfer', 'clipboardSync'],
      setupPath: '互传 App → 网页传 → 开启，手机屏幕显示本地地址',
      setupUrl: 'https://www.vivo.com.cn',
      probePorts: [8888, 8080],
      auth: 'pin',
      pinLength: 6,
      cloudUrl: 'http://vs.vivo.com',
    },
  },
  honor: {
    vendor: 'honor',
    label: '荣耀',
    brands: ['HONOR', '荣耀'],
    channel: {
      kind: 'http',
      capabilities: ['fileTransfer', 'clipboardSync'],
      setupPath: '设置 → 更多连接 → 荣耀分享 / 网页传',
      setupUrl: 'https://www.honor.com/cn/',
      probePorts: [8888, 8080],
      auth: 'pin',
      pinLength: 6,
    },
  },
  apple: {
    vendor: 'apple',
    label: 'Apple',
    brands: ['Apple', 'iPhone', 'iPad', 'MacBook', 'Mac'],
    channel: {
      kind: 'localsend',
      capabilities: ['fileTransfer', 'clipboardSync'],
      setupPath: 'AirDrop 无法在 Windows 上使用；在 iPhone / Mac 上装 LocalSend 即可直连',
      setupUrl: 'https://localsend.org/',
      probePorts: [53317],
      auth: 'none',
    },
  },
  localsend: {
    vendor: 'localsend',
    label: 'LocalSend',
    brands: ['LocalSend'],
    channel: {
      kind: 'localsend',
      capabilities: ['fileTransfer', 'clipboardSync'],
      setupPath: '打开 LocalSend 并保持在前台',
      setupUrl: 'https://localsend.org/',
      probePorts: [53317],
      auth: 'none',
    },
  },
  generic: {
    vendor: 'generic',
    label: '其他设备',
    brands: [],
    channel: {
      kind: 'localsend',
      capabilities: ['fileTransfer'],
      setupPath: '在手机上安装 LocalSend（各大应用商店均有）',
      setupUrl: 'https://localsend.org/',
      probePorts: [53317, 8080, 8888, 2121],
      auth: 'none',
    },
  },
};

export const ALL_VENDORS: readonly LinkVendor[] = [
  'harmony',
  'oplus',
  'xiaomi',
  'vivo',
  'honor',
  'apple',
  'localsend',
  'generic',
];

/**
 * LocalSend 协议 v2 常量。
 * 出处：localsend/localsend 仓库 packages/core/src/multicast/mod.rs
 * 与 packages/core/src/http/server/mod.rs，有源码依据。
 */
export const LOCALSEND = {
  multicastV4: '224.0.0.167',
  multicastV6: 'ff12::fd3a:e420',
  port: 53317,
  announceDelaysMs: [100, 500, 2000] as const,
  routes: {
    register: '/api/localsend/v2/register',
    prepareUpload: '/api/localsend/v2/prepare-upload',
    upload: '/api/localsend/v2/upload',
    cancel: '/api/localsend/v2/cancel',
    info: '/api/localsend/v2/info',
  },
} as const;

/**
 * OpenHarmony dsoftbus 常量。
 * 出处：openharmony/communication_dsoftbus 官方仓库。
 */
export const DSOFTBUS = {
  multicastV6: 'ff02::1',
  port: 5684,
  resource: 'device_discover',
} as const;

export interface LinkedDevice {
  id: string;
  name: string;
  vendor: LinkVendor;
  kind: LinkDeviceKind;
  channel: ChannelKind;
  capabilities: LinkCapability[];
  host: string;
  port: number;
  connected: boolean;
  lastSeenAt: number;
}

export interface VendorHint {
  setupPath: string;
  setupUrl: string;
  auth: ChannelProfile['auth'];
  pinLength?: number;
  defaultUser?: string;
  cloudUrl?: string;
}

export function detectVendor(signature: string): LinkVendor {
  const probe = signature.toUpperCase();
  let best: LinkVendor = 'generic';
  let bestLength = 0;
  for (const vendor of ALL_VENDORS) {
    if (vendor === 'generic') continue;
    for (const brand of VENDOR_PROFILES[vendor].brands) {
      const upper = brand.toUpperCase();
      if (probe.includes(upper) && upper.length > bestLength) {
        best = vendor;
        bestLength = upper.length;
      }
    }
  }
  return best;
}

export function profileFor(vendor: LinkVendor): VendorProfile {
  return VENDOR_PROFILES[vendor] ?? VENDOR_PROFILES.generic;
}

export function hintFor(vendor: LinkVendor): VendorHint {
  const { channel } = profileFor(vendor);
  return {
    setupPath: channel.setupPath,
    setupUrl: channel.setupUrl,
    auth: channel.auth,
    pinLength: channel.pinLength,
    defaultUser: channel.defaultUser,
    cloudUrl: channel.cloudUrl,
  };
}

/** 探测端口去重合并，一次扫描覆盖全部品牌，不按品牌分批扫 */
export function allProbePorts(): number[] {
  const set = new Set<number>();
  for (const vendor of ALL_VENDORS) {
    for (const port of profileFor(vendor).channel.probePorts) set.add(port);
  }
  return [...set].sort((a, b) => a - b);
}

export function supports(device: LinkedDevice, capability: LinkCapability): boolean {
  return device.capabilities.includes(capability);
}

export function describeCapabilities(capabilities: readonly LinkCapability[]): string[] {
  const LABELS: Record<LinkCapability, string> = {
    fileTransfer: '文件中转',
    clipboardSync: '剪贴板同步',
    notificationMirror: '通知镜像',
    mediaHandover: '媒体接力',
  };
  return capabilities.map((capability) => LABELS[capability]);
}

export function describeChannel(kind: ChannelKind): string {
  const LABELS: Record<ChannelKind, string> = {
    dsoftbus: '分布式软总线',
    localsend: 'LocalSend 协议',
    http: '网页传 (HTTP)',
    ftp: '远程管理 (FTP)',
  };
  return LABELS[kind];
}

/** 厂商不同但能力相同时只保留一份，界面上不重复暴露 */
export function mergeCapabilities(devices: readonly LinkedDevice[]): LinkCapability[] {
  const merged = new Set<LinkCapability>();
  for (const device of devices) {
    for (const capability of device.capabilities) merged.add(capability);
  }
  return [...merged].sort();
}

export function deviceKindFromType(type: number | string): LinkDeviceKind {
  const MAP: Record<number, LinkDeviceKind> = {
    0x00: 'speaker',
    0x01: 'desktop',
    0x02: 'laptop',
    0x03: 'phone',
    0x04: 'tablet',
    0x05: 'watch',
    0x06: 'unknown',
    0x07: 'watch',
    0x08: 'tv',
  };
  if (typeof type === 'number') return MAP[type] ?? 'unknown';
  const probe = String(type).toLowerCase();
  if (probe.includes('phone')) return 'phone';
  if (probe.includes('pad') || probe.includes('tablet')) return 'tablet';
  if (probe.includes('tv')) return 'tv';
  if (probe.includes('watch')) return 'watch';
  if (probe.includes('laptop') || probe.includes('notebook')) return 'laptop';
  if (probe.includes('speaker')) return 'speaker';
  return 'unknown';
}

export interface DiscoveredPeer {
  deviceId: string;
  name?: string;
  devicename?: string;
  type?: number | string;
  address?: string;
  wlanIp?: string;
  port?: number;
  model?: string;
}

export function toLinkedDevice(peer: DiscoveredPeer, connectedIds: readonly string[] = []): LinkedDevice {
  const name = peer.devicename ?? peer.name ?? peer.deviceId;
  const vendor = detectVendor(`${name} ${peer.model ?? ''}`);
  const profile = profileFor(vendor);
  return {
    id: peer.deviceId,
    name,
    vendor,
    kind: deviceKindFromType(peer.type ?? 'unknown'),
    channel: profile.channel.kind,
    capabilities: [...profile.channel.capabilities],
    host: peer.address ?? peer.wlanIp ?? '',
    port: peer.port ?? profile.channel.probePorts[0] ?? 0,
    connected: connectedIds.includes(peer.deviceId),
    lastSeenAt: Date.now(),
  };
}

/** 由探测到的端口与线索构造设备，厂商只作为标注 */
export function endpointToDevice(
  host: string,
  port: number,
  hint?: string,
  name?: string,
): LinkedDevice {
  let vendor: LinkVendor = 'generic';
  if (hint) vendor = detectVendor(hint);
  if (vendor === 'generic') {
    for (const candidate of ALL_VENDORS) {
      if (profileFor(candidate).channel.probePorts.includes(port)) {
        vendor = candidate;
        break;
      }
    }
  }
  const profile = profileFor(vendor);
  const id = `${host}:${port}`;
  return {
    id,
    name: name ?? `${profile.label} (${host})`,
    vendor,
    kind: 'phone',
    channel: profile.channel.kind,
    capabilities: [...profile.channel.capabilities],
    host,
    port,
    connected: false,
    lastSeenAt: Date.now(),
  };
}
