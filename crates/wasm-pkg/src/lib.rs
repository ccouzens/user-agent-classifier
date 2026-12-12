#![no_std]

use core::cell::UnsafeCell;

use user_agent_classifier::{BrowserName, Classification, UaSlice};

const MAX_INPUT_LEN: usize = 65_536;
const OUTPUT_LEN: usize = 32;

struct SyncBuf<T>(UnsafeCell<T>);

// SAFETY: WASM execution is single-threaded per instance.
unsafe impl<T> Sync for SyncBuf<T> {}

static INPUT_BUF: SyncBuf<[u8; MAX_INPUT_LEN]> = SyncBuf(UnsafeCell::new([0; MAX_INPUT_LEN]));
static OUTPUT_BUF: SyncBuf<[u8; OUTPUT_LEN]> = SyncBuf(UnsafeCell::new([0; OUTPUT_LEN]));

#[cfg(all(target_arch = "wasm32", not(test)))]
#[panic_handler]
fn panic(_info: &core::panic::PanicInfo) -> ! {
    core::arch::wasm32::unreachable();
}

#[unsafe(no_mangle)]
pub extern "C" fn input_ptr() -> *mut u8 {
    // SAFETY: Returns pointer to the static single-threaded input buffer.
    unsafe { (*INPUT_BUF.0.get()).as_mut_ptr() }
}

/// # Safety
///
/// `len` must be `<= 65536`, and when the `ascii` feature is disabled,
/// `INPUT_BUF[..len]` must contain valid UTF-8 bytes.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn parse(len: usize) -> *const u8 {
    let clamped_len = len.min(MAX_INPUT_LEN);
    // SAFETY: Single-threaded WASM instance; `clamped_len <= MAX_INPUT_LEN`.
    let input = unsafe { &(&*INPUT_BUF.0.get())[..clamped_len] };
    let input_base = input.as_ptr() as usize;

    #[cfg(feature = "ascii")]
    {
        let parsed = user_agent_classifier::parse(input);
        encode_output(&parsed, input_base)
    }

    #[cfg(not(feature = "ascii"))]
    {
        // SAFETY: Caller (our JS harness via TextEncoder.encodeInto) guarantees valid UTF-8.
        let s = unsafe { core::str::from_utf8_unchecked(input) };
        let parsed = user_agent_classifier::parse(s);
        encode_output(&parsed, input_base)
    }
}

fn encode_output<S: UaSlice>(parsed: &Classification<S>, input_base: usize) -> *const u8 {
    let mut flags: u8 = 0;
    if parsed.is_mobile {
        flags |= 1 << 0;
    }
    if parsed.is_webview {
        flags |= 1 << 1;
    }
    if parsed.is_bot {
        flags |= 1 << 2;
    }

    let (platform_id, platform_ver) = parsed.platform.map_or((0, None), |platform| {
        (platform.name as u8, platform.version)
    });
    if platform_ver.is_some() {
        flags |= 1 << 3;
    }

    let (engine_id, engine_ver) = parsed
        .engine
        .map_or((0, None), |engine| (engine.name as u8, engine.version));
    if engine_ver.is_some() {
        flags |= 1 << 4;
    }

    let mut browser_kind: u8 = 0;
    let mut browser_ver: Option<(u16, u16, u16)> = None;
    let mut slice_offset: u32 = 0;
    let mut slice_len: u32 = 0;

    if let Some(browser) = parsed.browser {
        browser_ver = browser.version;
        if browser_ver.is_some() {
            flags |= 1 << 5;
        }
        browser_kind = match browser.name {
            BrowserName::MSIE => 2,
            BrowserName::Facebook => 3,
            BrowserName::BytedanceWebview => 4,
            BrowserName::LinkPresentation => 5,
            BrowserName::WKWebView => 6,
            BrowserName::Sliced(name) => {
                let name_bytes = name.as_bytes();
                slice_offset = (name_bytes.as_ptr() as usize).saturating_sub(input_base) as u32;
                slice_len = name_bytes.len() as u32;
                1
            }
        };
    }

    let mut out = [0u8; OUTPUT_LEN];
    out[0] = flags;
    out[1] = platform_id;
    write_ver(&mut out[2..8], platform_ver);
    out[8] = engine_id;
    out[9] = browser_kind;
    write_ver(&mut out[10..16], engine_ver);
    write_ver(&mut out[16..22], browser_ver);
    out[24..28].copy_from_slice(&slice_offset.to_le_bytes());
    out[28..32].copy_from_slice(&slice_len.to_le_bytes());

    // SAFETY: Single-threaded WASM instance.
    unsafe {
        *OUTPUT_BUF.0.get() = out;
        (*OUTPUT_BUF.0.get()).as_ptr()
    }
}

fn write_ver(dst: &mut [u8], ver: Option<(u16, u16, u16)>) {
    if let Some((a, b, c)) = ver {
        dst[0..2].copy_from_slice(&a.to_le_bytes());
        dst[2..4].copy_from_slice(&b.to_le_bytes());
        dst[4..6].copy_from_slice(&c.to_le_bytes());
    }
}
