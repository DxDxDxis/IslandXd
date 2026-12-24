import { app, BrowserWindow, ipcMain, Tray, Menu, nativeImage, screen, dialog } from "electron";
import path from "node:path";
import fs from "node:fs";
import AdmZip from "adm-zip";
import { NativeBridge } from "./nativeBridge";

const VERSION = "1.2.7alpha";
let win: BrowserWindow | null = null;
let tray: Tray | null = null;
const native = new NativeBridge();
type Settings = { resident: boolean; hideNative: boolean; seconds: number; fps: number; songSource: number; lyricSource: number; lyricApi: string; playerFilter: number; showFps: boolean; showPing: boolean; pingTarget: string; topArcScale: number; islandZoom: number; widthRatio: number; heightRatio: number; dpiCorrection: number; topAttach: boolean; radiusMode: number; monitorDevice: string; reducedMotion: boolean };
const defaults: Settings = { resident: true, hideNative: true, seconds: 4, fps: 0, songSource: 0, lyricSource: 0, lyricApi: "https://lrclib.net", playerFilter: 0, showFps: false, showPing: false, pingTarget: "", topArcScale: 1, islandZoom: 1, widthRatio: 1, heightRatio: 1, dpiCorrection: 1, topAttach: true, radiusMode: 1, monitorDevice: "", reducedMotion: false };
function settingsPath() { return path.join(app.getPath("userData"), "settings.json"); }
function modsRoots() { return [path.join(app.getPath("userData"), "mods"), path.join(process.cwd(), "mods")]; }
function number(v: unknown, fallback: number, min: number, max: number) { const n = Number(v); return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback; }
function normalize(value: Settings): Settings { return { ...defaults, ...value, seconds: number(value.seconds, 4, .1, 3600), fps: Math.round(number(value.fps, 0, 0, 240)), songSource: Math.round(number(value.songSource, 0, 0, 2)), lyricSource: Math.round(number(value.lyricSource, 0, 0, 5)), playerFilter: Math.round(number(value.playerFilter, 0, 0, 3)), topArcScale: number(value.topArcScale, 1, .5, 1.5), islandZoom: number(value.islandZoom, 1, 1, 2), widthRatio: number(value.widthRatio, 1, .75, 1.5), heightRatio: number(value.heightRatio, 1, .75, 1.5), dpiCorrection: number(value.dpiCorrection, 1, .75, 1.5), radiusMode: Math.round(number(value.radiusMode, 1, 0, 2)), resident: Boolean(value.resident), hideNative: Boolean(value.hideNative), showFps: Boolean(value.showFps), showPing: Boolean(value.showPing), topAttach: Boolean(value.topAttach), reducedMotion: Boolean(value.reducedMotion), lyricApi: typeof value.lyricApi === "string" ? value.lyricApi.slice(0, 512) : defaults.lyricApi, pingTarget: typeof value.pingTarget === "string" ? value.pingTarget.slice(0, 63) : "", monitorDevice: typeof value.monitorDevice === "string" ? value.monitorDevice.slice(0, 512) : "" }; }
function readSettings(): Settings { try { return normalize({ ...defaults, ...JSON.parse(fs.readFileSync(settingsPath(), "utf8")) }); } catch { return { ...defaults }; } }
function writeSettings(value: Partial<Settings>): Settings { const next = normalize({ ...readSettings(), ...value } as Settings); fs.mkdirSync(path.dirname(settingsPath()), { recursive: true }); const tmp = settingsPath() + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(next, null, 2), "utf8"); fs.renameSync(tmp, settingsPath()); return next; }
function modStatePath() { return path.join(app.getPath("userData"), "mods-state.json"); }
function readModState(): Record<string, boolean> { try { const v = JSON.parse(fs.readFileSync(modStatePath(), "utf8")); return v && typeof v === "object" ? v : {}; } catch { return {}; } }
function writeModState(value: Record<string, boolean>) { fs.mkdirSync(path.dirname(modStatePath()), { recursive: true }); const tmp = modStatePath() + ".tmp"; fs.writeFileSync(tmp, JSON.stringify(value, null, 2), "utf8"); fs.renameSync(tmp, modStatePath()); }
function readManifest(candidate: string): any {
  if (candidate.toLowerCase().endsWith(".wimod")) {
    const zip = new AdmZip(candidate); const entry = zip.getEntry("mod.json") || zip.getEntry("./mod.json");
    if (!entry) throw new Error("mod_json_missing");
    const data = JSON.parse(entry.getData().toString("utf8"));
    const dll = typeof data.entry === "string" ? data.entry.replace(/^[\/\\]+/, "") : "";
    if (!dll || !zip.getEntry(dll)) throw new Error("entry_missing");
    return data;
  }
  const data = JSON.parse(fs.readFileSync(candidate, "utf8"));
  if (data.entry && !fs.existsSync(path.join(path.dirname(candidate), data.entry))) throw new Error("entry_missing");
  return data;
}
function readMods() { const found = new Map<string, any>(), states = readModState(); for (const root of modsRoots()) { if (!fs.existsSync(root)) continue; for (const name of fs.readdirSync(root)) { const folder = path.join(root, name); try { const stat = fs.statSync(folder); const candidate = stat.isDirectory() ? path.join(folder, "mod.json") : name.toLowerCase().endsWith(".wimod") ? folder : ""; if (!candidate) continue; const data = readManifest(candidate); const id = String(data.id || name.replace(/\.wimod$/i, "")); if (!found.has(id)) found.set(id, { id, name: typeof data.name === "string" && data.name.trim() ? data.name : "未命名模组", description: typeof data.description === "string" && data.description.trim() ? data.description : "---", author: typeof data.author === "string" && data.author.trim() ? data.author : "作者并未填写", version: typeof data.version === "string" && data.version.trim() ? data.version : "版本号未填写", enabled: states[id] !== false, path: candidate, entry: data.entry || "", apiVersion: data.apiVersion ?? 1 }); } catch (error) { const id = name.replace(/\.wimod$/i, ""); if (!found.has(id)) found.set(id, { id, name: "无效模组", description: `清单错误：${error instanceof Error ? error.message : "未知错误"}`, author: "作者并未填写", version: "版本号未填写", enabled: false, path: folder, invalid: true }); } } } return [...found.values()]; }
async function updateMod(id: string, action: string) { const mods = readMods(); const mod = mods.find(m => m.id === id); if (!mod) return { ok: false, error: "mod_not_found" }; if (mod.invalid) return { ok: false, error: "mod_invalid" }; const states = readModState();
  if (action === "enable" || action === "reload") {
    try { const manifest = readManifest(mod.path); let entryPath = path.join(path.dirname(mod.path), manifest.entry || "");
      if (mod.path.toLowerCase().endsWith(".wimod")) { const cache = path.join(app.getPath("userData"), "mod-cache", id, String(manifest.version || "unknown")); fs.mkdirSync(cache, { recursive: true }); new AdmZip(mod.path).extractAllTo(cache, true); entryPath = path.join(cache, manifest.entry); }
      const loaded = await native.request(`plugin-load:${entryPath}`); if (loaded.ok !== true) return { ok: false, error: String(loaded.error || "plugin_load_failed") };
      states[id] = true;
    } catch (e) { return { ok: false, error: e instanceof Error ? e.message : "plugin_load_failed" }; }
  } else if (action === "disable" || action === "unload") states[id] = false;
  else return { ok: false, error: "unsupported_action" };
  writeModState(states); return { ok: true, mod: readMods().find(m => m.id === id) }; }
function createWindow() { const display = screen.getPrimaryDisplay(), area = display.workArea; win = new BrowserWindow({ width: 548, height: 110, x: Math.round(area.x + (area.width - 548) / 2), y: area.y, frame: false, transparent: true, backgroundColor: "#00000000", resizable: false, alwaysOnTop: true, skipTaskbar: true, hasShadow: false, webPreferences: { preload: path.join(__dirname, "preload.js"), contextIsolation: true, nodeIntegration: false } }); win.setBackgroundColor("#00000000"); win.setAlwaysOnTop(true, "floating"); win.loadFile(path.join(__dirname, "renderer", "index.html")); }
function setMode(mode: "island" | "settings") { if (!win) return; if (mode === "settings") { win.setResizable(true); win.setAlwaysOnTop(false); win.setSkipTaskbar(false); const area = screen.getDisplayMatching(win.getBounds()).workArea; const width = Math.min(680, Math.max(594, area.width - 80)), height = Math.min(760, Math.max(680, area.height - 80)); win.setBounds({ width, height, x: Math.round(area.x + (area.width - width) / 2), y: Math.round(area.y + (area.height - height) / 2) }); } else { const area = screen.getPrimaryDisplay().workArea; win.setResizable(false); win.setAlwaysOnTop(true, "floating"); win.setSkipTaskbar(true); win.setBounds({ width: 548, height: 110, x: Math.round(area.x + (area.width - 548) / 2), y: area.y }); } }
app.whenReady().then(() => { if (!app.requestSingleInstanceLock()) return app.quit(); createWindow(); void native.request("version"); const icon = path.join(process.resourcesPath, "WinIsland.ico"); tray = new Tray(fs.existsSync(icon) ? nativeImage.createFromPath(icon) : nativeImage.createEmpty()); tray.setToolTip(`WinIsland ${VERSION}`); tray.setContextMenu(Menu.buildFromTemplate([{ label: "设置", click: () => win?.webContents.send("navigate", "settings") }, { label: "退出", click: () => app.quit() }])); });
app.on("second-instance", () => win?.show()); app.on("before-quit", () => native.stop()); app.on("window-all-closed", () => {});
ipcMain.handle("app-version", () => VERSION); ipcMain.handle("settings-read", () => readSettings()); ipcMain.handle("settings-write", (_e, v: Partial<Settings>) => writeSettings(v));
ipcMain.handle("set-ignore-mouse", (_e, ignore: boolean) => win?.setIgnoreMouseEvents(Boolean(ignore), { forward: true })); ipcMain.handle("set-bounds", (_e, b: { x: number; y: number; width: number; height: number }) => win?.setBounds(b)); ipcMain.handle("set-window-mode", (_e, mode: "island" | "settings") => setMode(mode));
ipcMain.handle("native-capabilities", () => native.request("capabilities")); ipcMain.handle("media-state", () => native.request("smtc")); ipcMain.handle("media-command", (_e, command: string) => native.request(`media:${command}`)); ipcMain.handle("notifications", () => native.request("notifications")); ipcMain.handle("mods-list", () => readMods());
ipcMain.handle("mods-action", (_e, id: string, action: string) => updateMod(String(id), String(action)));
ipcMain.handle("mods-import", async () => { const result = await dialog.showOpenDialog({ properties: ["openFile"], filters: [{ name: "WinIsland 模组", extensions: ["wimod"] }] }); const source = result.canceled ? "" : result.filePaths[0]; if (!source) return { ok: false, canceled: true }; const root = modsRoots()[0]; fs.mkdirSync(root, { recursive: true }); const target = path.join(root, path.basename(source)); if (fs.existsSync(target)) return { ok: false, error: "already_exists" }; fs.copyFileSync(source, target); try { readManifest(target); return { ok: true, path: target }; } catch (e) { fs.rmSync(target, { force: true }); return { ok: false, error: e instanceof Error ? e.message : "invalid_package" }; } });
ipcMain.handle("mods-open", async () => { const root = modsRoots()[0]; fs.mkdirSync(root, { recursive: true }); const { execFile } = await import("node:child_process"); execFile("explorer.exe", [root]); return root; });
