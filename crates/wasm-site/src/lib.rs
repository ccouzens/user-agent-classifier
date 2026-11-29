mod json;

use std::alloc::{Layout, alloc as std_alloc, dealloc as std_dealloc};
use std::hint::black_box;
use std::slice;
use std::sync::{LazyLock, Mutex, OnceLock};

static WOOTHEE: LazyLock<woothee::parser::Parser> = LazyLock::new(woothee::parser::Parser::new);
static UAPARSER: OnceLock<uaparser::UserAgentParser> = OnceLock::new();
static USER_AGENT_PARSER: OnceLock<user_agent_parser::UserAgentParser> = OnceLock::new();
static CORPUS: Mutex<Vec<String>> = Mutex::new(Vec::new());

const LIB_USER_AGENT_CLASSIFIER: u32 = 0;
const LIB_WOOTHEE: u32 = 1;
const LIB_USER_AGENT_PARSER: u32 = 2;
const LIB_UAPARSER: u32 = 3;

#[repr(i32)]
pub enum InitRegexesResult {
    Ok = 0,
    InvalidInput = 1,
    UaparserFailed = 2,
    UserAgentParserFailed = 3,
}

#[unsafe(no_mangle)]
pub extern "C" fn alloc(len: usize) -> *mut u8 {
    let layout = Layout::from_size_align(len.max(1), 1).expect("valid layout");
    // SAFETY: layout size is at least 1 byte with alignment 1.
    unsafe { std_alloc(layout) }
}

/// # Safety
///
/// `ptr` must be null or a pointer previously returned by `alloc(len)`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn dealloc(ptr: *mut u8, len: usize) {
    if ptr.is_null() {
        return;
    }
    let layout = Layout::from_size_align(len.max(1), 1).expect("valid layout");
    // SAFETY: ptr was allocated by `alloc` with the same `len`.
    unsafe { std_dealloc(ptr, layout) };
}

fn pack_bytes(bytes: &[u8]) -> u64 {
    let len = bytes.len();
    let ptr = alloc(len);
    if len > 0 {
        // SAFETY: `ptr` has `len` writable bytes and does not overlap `bytes`.
        unsafe { std::ptr::copy_nonoverlapping(bytes.as_ptr(), ptr, len) };
    }
    ((ptr as u64) << 32) | (len as u64)
}

fn read_str<'a>(ptr: *const u8, len: usize) -> &'a str {
    if len == 0 || ptr.is_null() {
        return "";
    }
    // SAFETY: caller provides a valid UTF-8 slice of `len` bytes.
    let bytes = unsafe { slice::from_raw_parts(ptr, len) };
    std::str::from_utf8(bytes).unwrap_or("")
}

/// # Safety
///
/// `ptr` must be valid for reads of `len` bytes when `len > 0`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn init_regexes(ptr: *const u8, len: usize) -> InitRegexesResult {
    let yaml = read_str(ptr, len);
    if yaml.is_empty() {
        return InitRegexesResult::InvalidInput;
    }

    if UAPARSER.get().is_none() {
        let Ok(parser) = uaparser::UserAgentParser::from_bytes(yaml.as_bytes()) else {
            return InitRegexesResult::UaparserFailed;
        };
        let _ = UAPARSER.set(parser);
    }

    if USER_AGENT_PARSER.get().is_none() {
        let Ok(parser) = user_agent_parser::UserAgentParser::from_str(yaml) else {
            return InitRegexesResult::UserAgentParserFailed;
        };
        let _ = USER_AGENT_PARSER.set(parser);
    }

    InitRegexesResult::Ok
}

/// # Safety
///
/// `ptr` must be valid for reads of `len` UTF-8 bytes when `len > 0`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn classify(lib_id: u32, ptr: *const u8, len: usize) -> u64 {
    let ua = read_str(ptr, len);
    let output = match lib_id {
        LIB_USER_AGENT_CLASSIFIER => json::to_json(&user_agent_classifier::parse(ua)),
        LIB_WOOTHEE => json::to_json(&WOOTHEE.parse(ua).as_ref().map(json::Woothee)),
        LIB_USER_AGENT_PARSER => match USER_AGENT_PARSER.get() {
            Some(parser) => {
                let product = parser.parse_product(ua);
                let os = parser.parse_os(ua);
                let device = parser.parse_device(ua);
                json::to_json(&json::UserAgentParser {
                    product: &product,
                    os: &os,
                    device: &device,
                })
            }
            None => "user-agent-parser not initialized (regexes.yaml missing)".to_string(),
        },
        LIB_UAPARSER => match UAPARSER.get() {
            Some(parser) => json::to_json(&uaparser::Parser::parse(parser, ua)),
            None => "uaparser not initialized (regexes.yaml missing)".to_string(),
        },
        id => format!("Unknown library id: {id}"),
    };
    pack_bytes(output.as_bytes())
}

/// # Safety
///
/// `ptr` must be valid for reads of `len` UTF-8 bytes when `len > 0`.
#[unsafe(no_mangle)]
pub unsafe extern "C" fn set_corpus(ptr: *const u8, len: usize) -> usize {
    let raw = read_str(ptr, len);
    let lines: Vec<String> = raw
        .lines()
        .map(str::trim)
        .filter(|line| !line.is_empty())
        .map(ToOwned::to_owned)
        .collect();
    let count = lines.len();
    if let Ok(mut corpus) = CORPUS.lock() {
        *corpus = lines;
    }
    count
}

#[unsafe(no_mangle)]
pub extern "C" fn bench(lib_id: u32, iterations: usize) -> u32 {
    let Ok(corpus) = CORPUS.lock() else {
        return 0;
    };
    let mut acc: u32 = 0;

    match lib_id {
        LIB_USER_AGENT_CLASSIFIER => {
            for _ in 0..iterations {
                for ua in corpus.iter() {
                    let parsed = black_box(user_agent_classifier::parse(black_box(ua.as_str())));
                    acc = acc.wrapping_add(u32::from(parsed.is_bot));
                }
            }
        }
        LIB_WOOTHEE => {
            let parser = &*WOOTHEE;
            for _ in 0..iterations {
                for ua in corpus.iter() {
                    let parsed = black_box(parser.parse(black_box(ua.as_str())));
                    acc = acc.wrapping_add(u32::from(parsed.is_some()));
                }
            }
        }
        LIB_USER_AGENT_PARSER => {
            let Some(parser) = USER_AGENT_PARSER.get() else {
                return 0;
            };
            for _ in 0..iterations {
                for ua in corpus.iter() {
                    let s = black_box(ua.as_str());
                    let parsed = black_box((
                        parser.parse_product(s),
                        parser.parse_os(s),
                        parser.parse_device(s),
                    ));
                    acc = acc.wrapping_add(u32::from(parsed.0.name.is_some()));
                }
            }
        }
        LIB_UAPARSER => {
            let Some(parser) = UAPARSER.get() else {
                return 0;
            };
            for _ in 0..iterations {
                for ua in corpus.iter() {
                    let parsed = black_box(uaparser::Parser::parse(parser, black_box(ua.as_str())));
                    acc = acc.wrapping_add(u32::from(parsed.user_agent.family.is_empty()));
                }
            }
        }
        _ => {}
    }

    black_box(acc)
}
