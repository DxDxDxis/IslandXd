use std::ffi::c_void;

#[repr(C)]
pub struct WinIslandPluginInfo {
    pub size: u32,
    pub version: u32,
    pub id: *const u8,
    pub name: *const u8,
}

static ID: &[u8] = b"time-display\0";
static NAME: &[u8] = b"Time Display\0";

#[no_mangle]
pub extern "C" fn WinIsland_ModAbi() -> u32 { 0x0001_0002 }

#[no_mangle]
pub extern "C" fn WinIsland_CreateMod(_host: *mut c_void, out: *mut WinIslandPluginInfo) -> i32 {
    if out.is_null() { return 0 }
    unsafe {
        (*out).size = std::mem::size_of::<WinIslandPluginInfo>() as u32;
        (*out).version = 1;
        (*out).id = ID.as_ptr();
        (*out).name = NAME.as_ptr();
    }
    1
}
