use std::io::{self, BufRead, Write};
use serde_json::{json, Value};
use std::path::Path;
use libloading::{Library, Symbol};
use windows::{Media::Control::{GlobalSystemMediaTransportControlsSession, GlobalSystemMediaTransportControlsSessionManager}, Win32::System::Com::{CoInitializeEx, COINIT_MULTITHREADED}};

const VERSION: &str = "1.2.7alpha";

fn main() {
    unsafe { let _ = CoInitializeEx(None, COINIT_MULTITHREADED); }
    let stdin = io::stdin();
    let mut out = io::BufWriter::new(io::stdout());
    for line in stdin.lock().lines() {
        let Ok(line) = line else { break };
        let cmd = line.trim();
        let parsed: Value = serde_json::from_str(cmd).unwrap_or(Value::Null);
        let op = parsed.get("op").and_then(Value::as_str).unwrap_or("");
        let response = match op {
            "version" => json!({"ok":true,"version":VERSION,"protocol":1}),
            "capabilities" => json!({"ok":true,"capabilities":{"smtc":smtc_available(),"wasapi_loopback":false,"notifications":false,"uia":false},"limitations":{"wasapi_loopback":"Windows process-loopback adapter not linked in this build","notifications":"Toast database adapter is unavailable; no fabricated notifications are returned","uia":"UIAutomation adapter is unavailable"}}),
            "smtc" => smtc_snapshot(),
            "notifications" => json!({"ok":true,"available":false,"items":[],"reason":"notification adapter unavailable"}),
            "plugin-load" => plugin_load(parsed.get("path").and_then(Value::as_str).unwrap_or("")),
            _ if op.starts_with("plugin-load:") => plugin_load(&op[13..]),
            _ if op.starts_with("media:") => media_command(&op[6..]),
            _ => json!({"ok":false,"error":"unsupported_operation"}),
        };
        let _ = writeln!(out, "{response}");
        let _ = out.flush();
    }
}

fn plugin_load(path: &str) -> Value {
    if path.is_empty() { return json!({"ok":false,"error":"missing_path"}); }
    let p = Path::new(path);
    if !p.is_file() { return json!({"ok":false,"error":"plugin_not_found"}); }
    let Ok(lib) = (unsafe { Library::new(p) }) else { return json!({"ok":false,"error":"plugin_load_failed"}); };
    unsafe {
        let Ok(abi): Result<Symbol<unsafe extern "C" fn() -> u32>, _> = lib.get(b"WinIsland_ModAbi\0") else { return json!({"ok":false,"error":"plugin_abi_export_missing"}); };
        let value = abi();
        if value != 0x0001_0002 { return json!({"ok":false,"error":"plugin_abi_mismatch","abi":value}); }
        json!({"ok":true,"abi":value,"path":p.to_string_lossy()})
    }
}

fn smtc_manager() -> Option<GlobalSystemMediaTransportControlsSessionManager> {
    GlobalSystemMediaTransportControlsSessionManager::RequestAsync().ok()?.get().ok()
}

fn current_session() -> Option<GlobalSystemMediaTransportControlsSession> { smtc_manager()?.GetCurrentSession().ok() }

fn smtc_available() -> bool { smtc_manager().is_some() }

fn smtc_snapshot() -> Value {
    let Some(session) = current_session() else { return json!({"ok":true,"session":null}) };
    let props = session.TryGetMediaPropertiesAsync().ok().and_then(|x| x.get().ok());
    let playback = session.GetPlaybackInfo().ok();
    let timeline = session.GetTimelineProperties().ok();
    json!({
        "ok": true,
        "session": {
            "title": props.as_ref().and_then(|p| p.Title().ok()).map(|x| x.to_string()).unwrap_or_default(),
            "artist": props.as_ref().and_then(|p| p.Artist().ok()).map(|x| x.to_string()).unwrap_or_default(),
            "status": playback.as_ref().and_then(|p| p.PlaybackStatus().ok()).map(|x| format!("{x:?}")),
            "position": timeline.as_ref().and_then(|t| t.Position().ok()).map(|x| x.Duration as f64 / 10_000_000.0),
            "duration": timeline.as_ref().and_then(|t| t.EndTime().ok()).map(|x| x.Duration as f64 / 10_000_000.0)
        }
    })
}

fn media_command(command: &str) -> Value {
    let Some(session) = current_session() else { return json!({"ok":false,"error":"no_media_session"}) };
    let result = match command { "prev" => session.TrySkipPreviousAsync().ok().and_then(|x| x.get().ok()), "next" => session.TrySkipNextAsync().ok().and_then(|x| x.get().ok()), "toggle" => session.TryTogglePlayPauseAsync().ok().and_then(|x| x.get().ok()), "play" => session.TryPlayAsync().ok().and_then(|x| x.get().ok()), "pause" => session.TryPauseAsync().ok().and_then(|x| x.get().ok()), _ => None };
    json!({"ok":result.is_some(),"command":command,"verified":result.is_some()})
}
