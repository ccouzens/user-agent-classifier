#![no_std]

use core::cell::UnsafeCell;

use user_agent_classifier::{BrowserName, Classification, UaSlice};

// 65_536 (1 WASM page) - 512 (shadow stack via `-zstack-size=512`) - 26 (`Output` struct) - 0 (`.rodata` eliminated by LTO).
// Must stay in sync with `src/index.mts`; `tests/classifier.test.mts` enforces the 1-page total.
const MAX_INPUT_LEN: usize = 64_998;

#[repr(C)]
struct Output {
    flags: u8,
    platform_id: u8,
    platform_ver: [u16; 3],
    engine_id: u8,
    browser_kind: u8,
    engine_ver: [u16; 3],
    browser_ver: [u16; 3],
    slice_offset: u16,
    slice_len: u16,
}

impl Output {
    const ZERO: Self = Self {
        flags: 0,
        platform_id: 0,
        platform_ver: [0; 3],
        engine_id: 0,
        browser_kind: 0,
        engine_ver: [0; 3],
        browser_ver: [0; 3],
        slice_offset: 0,
        slice_len: 0,
    };
}

struct SyncBuf<T>(UnsafeCell<T>);

// SAFETY: WASM execution is single-threaded per instance.
unsafe impl<T> Sync for SyncBuf<T> {}

static INPUT_BUF: SyncBuf<[u8; MAX_INPUT_LEN]> = SyncBuf(UnsafeCell::new([0; MAX_INPUT_LEN]));
static OUTPUT_BUF: SyncBuf<Output> = SyncBuf(UnsafeCell::new(Output::ZERO));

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
/// `len` must be `<= 64_998`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn parse(len: usize) -> *const u8 {
    let clamped_len = len.min(MAX_INPUT_LEN);
    // SAFETY: Single-threaded WASM instance; `clamped_len <= MAX_INPUT_LEN`.
    let input = unsafe { &(&*INPUT_BUF.0.get())[..clamped_len] };
    let input_base = input.as_ptr() as usize;

    // Parse `&[u8]` directly even though the JS wrapper passes UTF-8 bytes from `TextEncoder`:
    // every delimiter, whitespace, and digit check in `user_agent_classifier` is ASCII (`<= 0x7F`),
    // and ASCII bytes never appear inside multi-byte UTF-8 sequences (`0x80..=0xFF`).
    // Thus byte-level splitting always lands on valid UTF-8 boundaries and produces identical
    // results to `&str` without redundant UTF-8 boundary checks.
    let parsed = user_agent_classifier::parse(input);
    encode_output(&parsed, input_base)
}

fn encode_output<S: UaSlice>(parsed: &Classification<S>, input_base: usize) -> *const u8 {
    let (platform_id, platform_ver, is_platform_version_frozen) =
        parsed.platform.map_or((0, None, false), |platform| {
            (
                platform.name as u8,
                platform.version,
                platform.is_version_frozen,
            )
        });

    let (engine_id, engine_ver) = parsed
        .engine
        .map_or((0, None), |engine| (engine.name as u8, engine.version));

    let mut browser_kind: u8 = 0;
    let mut browser_ver: Option<(u16, u16, u16)> = None;
    let mut slice_offset: u16 = 0;
    let mut slice_len: u16 = 0;

    if let Some(browser) = parsed.browser {
        browser_ver = browser.version;
        browser_kind = match browser.name {
            BrowserName::BytedanceWebview => 2,
            BrowserName::Facebook => 3,
            BrowserName::LinkPresentation => 4,
            BrowserName::MSIE => 5,
            BrowserName::WKWebView => 6,
            BrowserName::Sliced(name) => {
                let name_bytes = name.as_bytes();
                slice_offset = (name_bytes.as_ptr() as usize).saturating_sub(input_base) as u16;
                slice_len = name_bytes.len() as u16;
                1
            }
            _ => 0,
        };
    }

    let flags = u8::from(parsed.is_mobile)
        | (u8::from(parsed.is_webview) << 1)
        | (u8::from(parsed.is_bot) << 2)
        | (u8::from(platform_ver.is_some()) << 3)
        | (u8::from(engine_ver.is_some()) << 4)
        | (u8::from(browser_ver.is_some()) << 5)
        | (u8::from(is_platform_version_frozen) << 6);

    // SAFETY: Single-threaded WASM instance.
    unsafe {
        let out = OUTPUT_BUF.0.get();
        *out = Output {
            flags,
            platform_id,
            platform_ver: to_ver_array(platform_ver),
            engine_id,
            browser_kind,
            engine_ver: to_ver_array(engine_ver),
            browser_ver: to_ver_array(browser_ver),
            slice_offset,
            slice_len,
        };
        out.cast::<u8>()
    }
}

const fn to_ver_array(ver: Option<(u16, u16, u16)>) -> [u16; 3] {
    match ver {
        Some((a, b, c)) => [a, b, c],
        None => [0; 3],
    }
}
