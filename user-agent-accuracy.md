# User-Agent Accuracy & `platform`

`User-Agent` headers are self-reported strings designed for web compatibility
rather than accurate telemetry. Modern browsers intentionally freeze, omit, or
spoof tokens to reduce fingerprinting and avoid site breakage, while bots and
in-app browsers frequently masquerade as other clients.

## Why `platform` can differ from the real device

The `platform` field reflects the OS reported in the `User-Agent` string, which
often differs from the actual underlying device:

- **[User-Agent reduction](https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/User-agent_reduction):**
  Browsers freeze OS version tokens to reduce fingerprinting (`Android 10; K`,
  `Macintosh; Intel Mac OS X 10_15_7` / `10.15`, `Windows NT 10.0; Win64; x64`,
  and `X11; CrOS x86_64 14541.0.0`). `user-agent-classifier` still reports the
  parsed `version` for these tokens, and marks `platform.is_version_frozen`
  (`is_platform_version_frozen: true` in JSON) as `true` so callers can
  distinguish stale constants from un-frozen versions (such as in 3rd-party
  iOS/Android in-app browsers).
- **Windows 10 and 11:** Both report `Windows NT 10.0`.
- **iPads & Apple Vision Pro as `Macintosh`:** iPadOS and visionOS browsers
  default to desktop mode, reporting `Macintosh; Intel Mac OS X 10_15_7`, which
  is indistinguishable from a Mac in the `User-Agent` string alone.
- **Chromebooks & Googlebooks as `CrOS`:** ChromeOS devices and Android desktop
  / XR devices (Googlebooks) both report `X11; CrOS x86_64 14541.0.0`.
- **Android desktop mode as `Linux`:** Android phones and tablets plugged into
  external monitors (such as desktop mode or Samsung DeX) report
  `X11; Linux x86_64` rather than `Android`. VR headsets such as Meta Quest and
  PICO also report `X11; Linux x86_64`.
- **No CPU architecture:** Because browsers also freeze architecture tokens
  (e.g., `Intel` on Apple Silicon Macs, `x86_64` on ARM Chromebooks, and
  `Win64; x64` on ARM64 Windows), CPU architecture is not extracted.

## Browser, Engine, and Bot Spoofing

- **Compatibility tokens:** Most browsers include legacy tokens (`Mozilla/5.0`,
  `AppleWebKit/537.36 (KHTML, like Gecko)`, `Safari/537.36`) and non-Chrome
  browsers sometimes include `Chrome/...` (such as legacy EdgeHTML, Ladybird, or
  Servo).
- **Indistinguishable browsers:** Privacy-focused and Chromium-based browsers
  such as Brave (on desktop/Android), Vivaldi, and Arc intentionally send
  Chrome's `User-Agent` string, making them indistinguishable from Chrome.
- **Spoofed bot & crawler UAs:** Crawlers and link-previewers often embed
  browser or other bot tokens (for example, `Googlebot` using `Android 6.0.1`,
  `Bytespider` using `Android 5.0`, and Apple's `LinkPresentation` spoofing
  `facebookexternalhit` and `Twitterbot`).
- **Internet Explorer (`MSIE`) marked as `is_bot`:** Marking Internet Explorer
  5–11 as `is_bot: true` in 2026 is deliberate. Internet Explorer is
  end-of-life, so `MSIE` / `Trident` tokens in modern traffic overwhelmingly
  come from bots, scrapers, and legacy-spoofing clients rather than real users
  (embedded Office clients such as `Microsoft Outlook` that still include
  `MSIE 7.0` are classified under their own browser name with `is_bot: false`).

If you control the HTTP server and need higher-fidelity OS version, model, or
architecture data on Chromium-based browsers, use
[User-Agent Client Hints](https://developer.mozilla.org/en-US/docs/Web/API/User-Agent_Client_Hints_API)
(`Sec-CH-UA*` headers) rather than relying on the `User-Agent` string alone.
