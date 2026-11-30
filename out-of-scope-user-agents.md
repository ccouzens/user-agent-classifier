# Out-of-Scope User-Agents

`user-agent-classifier` focuses on `User-Agent` strings that a contemporary
website may see in its traffic. We are not interested in supporting browsers or
clients that are no longer capable of making secure HTTPS connections to
significant portions of the internet.

## HTTPS Baseline Requirements

Modern websites and major CDNs/CAs generally require clients to support **TLS
1.2+**, **SNI** (Server Name Indication), **ECDSA** certificates, modern **AEAD
/ ECDHE cipher suites**, and current root certificate stores (such as **ISRG
Root X1** and **GTS Root R1–R4**):

- [Let's Encrypt — Platforms that trust ISRG Root X1](https://letsencrypt.org/docs/certificate-compatibility/#platforms-that-trust-isrg-root-x1)
- [Cloudflare — Browser compatibility](https://developers.cloudflare.com/ssl/reference/browser-compatibility/)
- [Google PKI — TLS client requirements](https://developers.google.com/public-key-infrastructure/faq/tls-client-requirements)
- [Fastly — TLS prerequisites and limitations](https://www.fastly.com/documentation/guides/getting-started/domains/securing-domains/tls-prerequisites-and-limitations/#tls-12)
- [Akamai — Cipher profiles](https://techdocs.akamai.com/cps/docs/cipher-profiles)

## Major Examples That Don't Make the Cut

- **Windows XP, Windows Vista, and IE 8 / IE 9 / IE 10**
- **Android ≤ 7.0**
- **iOS < 10** and **macOS < 10.12.1**
- **Firefox < 50.0**
- **Feature phones & legacy mobile:** early KaiOS 2.5.x, BlackBerry OS /
  BlackBerry 10, Symbian, Nokia S40/S60, and Windows Phone 8.x
- **Older gaming consoles:** Nintendo 3DS / New 3DS, Wii U, PlayStation 3, and
  Xbox 360
- **Older Smart TVs, e-readers & embedded:** pre-2017 Smart TVs (early LG
  NetCast/webOS, Samsung Orsay/early Tizen, un-updated Sony/Vizio), older
  Kindles, and set-top boxes on frozen firmware
- **Legacy Linux & runtimes:** Ubuntu < 12.04, Debian < 8, RHEL < 6.10 (or
  un-updated `ca-certificates`), and Java < 7u151 / 8u141

## Note on Spoofed Legacy Tokens

Modern bots, proxies, and scrapers frequently spoof legacy OS tokens in their
`User-Agent` strings (for example, `Googlebot` using `Android 6.0.1`,
`Bytespider` using `Android 5.0`, and `GoogleImageProxy` using
`Windows NT 5.1`). Those `User-Agent` strings **are** in scope because the
actual TLS client is a modern crawler or proxy rather than the legacy device.
