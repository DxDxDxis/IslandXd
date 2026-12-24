import { ChildProcessWithoutNullStreams, spawn } from "node:child_process";
import path from "node:path";
import readline from "node:readline";

export type NativeResponse = Record<string, unknown>;

export class NativeBridge {
  private child: ChildProcessWithoutNullStreams | null = null;
  private pending: ((value: NativeResponse) => void)[] = [];
  start(): void {
    if (this.child) return;
    const root = process.defaultApp ? path.join(__dirname, "..") : process.resourcesPath;
    const exe = path.join(root, "native-runtime", "winisland-native.exe");
    this.child = spawn(exe, [], { stdio: ["pipe", "pipe", "pipe"] });
    readline.createInterface({ input: this.child.stdout }).on("line", line => {
      const resolve = this.pending.shift();
      if (!resolve) return;
      try { resolve(JSON.parse(line) as NativeResponse); } catch { resolve({ ok: false, error: "invalid_native_response" }); }
    });
    this.child.once("exit", () => { this.child = null; while (this.pending.length) this.pending.shift()!({ ok: false, error: "native_process_exit" }); });
  }
  request(op: string): Promise<NativeResponse> {
    this.start();
    return new Promise(resolve => {
      if (!this.child?.stdin.writable) return resolve({ ok: false, error: "native_unavailable" });
      this.pending.push(resolve);
      this.child.stdin.write(JSON.stringify({ op }) + "\n");
    });
  }
  stop(): void { this.child?.kill(); this.child = null; }
}
