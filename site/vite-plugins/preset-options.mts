import type { Plugin } from "vite";

const PRESET_GROUPS: Record<string, Record<string, string>> = {
	"Desktop Browsers": {
		"Chrome (Linux)":
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36",
		"Firefox (Windows)":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:148.0) Gecko/20100101 Firefox/148.0",
		"Safari (macOS)":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15",
		"Edge (Windows)":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Safari/537.36 Edg/136.0.0.0",
		"Opera (ChromeOS)":
			"Mozilla/5.0 (X11; CrOS x86_64 14541.0.0) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Safari/537.36 OPR/142.0.0.0",
		"Edge Legacy (EdgeHTML)":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/70.0.3538.102 Safari/537.36 Edge/18.18362",
		"Internet Explorer 11 (Windows 10)":
			"Mozilla/5.0 (Windows NT 10.0; Trident/7.0; rv:11.0) like Gecko",
		"Internet Explorer 8 (Windows XP x64)":
			"Mozilla/4.0 (compatible; MSIE 8.0; Windows NT 5.2; Win64; x64; Trident/4.0; .NET4.0C; .NET4.0E)",
		"Internet Explorer 7 (Windows XP x64)":
			"Mozilla/4.0 (compatible; MSIE 7.0; Windows NT 5.2; Win64; x64; .NET4.0C; .NET4.0E)",
		"Claude (Windows)":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Claude/6.28899.6 Chrome/156.0.8078.100 Safari/537.36 MSIX",
		"Ladybird (macOS)":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) Ladybird/2026.47.7 AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36",
		"Servo (macOS)":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10.15; rv:153.0) Servo/0.8.0 Firefox/153.0",
	},
	"Mobile Browsers": {
		"Chrome (Android Mobile)":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36",
		"Safari (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
		"Chrome on iOS (CriOS)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1",
		"Firefox (Android)":
			"Mozilla/5.0 (Android 17; Mobile; rv:160.0) Gecko/160.0 Firefox/160.0",
		"Firefox on iOS (FxiOS)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) FxiOS/160.0 Mobile/15E148 Safari/605.1.15",
		"Edge on iOS (EdgiOS)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 EdgiOS/156.0.0.0 Mobile/15E148 Safari/605.1.15",
		"Samsung Internet":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
		"Brave (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2.1 Mobile/15E148 Safari/604.1 Brave",
		"DuckDuckGo (Android)":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.0.0 Mobile Safari/537.36 DuckDuckGo/5",
		"DuckDuckGo (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2 Mobile/15E148 Safari/604.1 Ddg/27.2",
		"Ecosia (Android)":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.0.0 Mobile Safari/537.36 (Ecosia android@154.0.0.0)",
		"Startpage (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.5 Mobile/15E148 Safari/604.1 Startpage",
		"Amazon Silk":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Silk/130.2.0 like Chrome/130.0.0.0 Safari/537.36",
		"Xiaomi MiuiBrowser (Android)":
			"Mozilla/5.0 (Linux; Android 16; POCO C75 Build/BP2A.250605.031.A3) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/135.0.7049.79 Mobile Safari/537.36 XiaoMi/MiuiBrowser/14.67.2-gn",
		"Yandex Browser (Android)":
			"Mozilla/5.0 (Linux; arm_64; Android 16; 2406APNFAG) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/154.0.8037.130 YaBrowser/26.11.1.130.00 Mobile Safari/537.36",
		"Yandex Browser (Android, SAPublic)":
			"Mozilla/5.0 (Linux; x86_64; Android 17; Acer Googlebook 14) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/156.0.8078.118 YaBrowser/26.12.1.118.00 SAPublic/0 Mobile Safari/537.36",
		"Yandex Browser (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 YaBrowser/26.12.0.3299.10 SA/3 Mobile/15E148 Safari/604.1",
		"Yandex Browser (iPhone, CriOS)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0 CriOS/156.0.8078.3299 YaBrowser/26.12.0.3299.10 SA/3 TA/6.1 Mobile/15E148 Safari/604.1",
		"Huawei Browser (Android)":
			"Mozilla/5.0 (Linux; Android 10; JNY-LX1; HMSCore 6.16.4.372) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.6834.79 HuaweiBrowser/17.0.7.302 Mobile Safari/537.36",
		"Huawei Browser (HarmonyOS)":
			"Mozilla/5.0 (Linux; Android 12; HarmonyOS; LRT-W09; HMSCore 6.16.4.372; GMSCore 0.3.18.252432) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/132.0.6834.79 HuaweiBrowser/17.9.2.301 Safari/537.36",
		"Edge Mobile (Windows Phone)":
			"Mozilla/5.0 (Windows Phone 10.0; Android 6.0.1; Microsoft; Lumia 950 XL) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/52.0.2743.116 Mobile Safari/537.36 Edge/15.15254",
	},
	"WebViews & In-App Browsers": {
		"Android WebView (wv)":
			"Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/157.0.0.0 Mobile Safari/537.36",
		"Facebook In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22H20 [FBAN/FBIOS;FBAV/500.0.0.0.0;FBBV/123456789;FBDV/iPhone17,1;FBMD/iPhone;FBSN/iOS;FBSV/18.7;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5]",
		"Google App (GSA, iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) GSA/350.0.0 Mobile/15E148 Safari/604.1",
		"Instagram In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22H20 Instagram 400.0.0.0 (iPhone17,1; iOS 18_7; en_US; en; scale=3.00; 1206x2622; 123456789)",
		"iOS WKWebView (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148",
		"Klarna In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Klarna/26.46.336",
		"Line In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 15_8_8 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari Line/14.6.3",
		"LinkedIn In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_6_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [LinkedInApp]/9.32.5794",
		"NAVER In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 15_7_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/16.5 Mobile/15E148 Safari/604.1 NAVER(inapp; search; 2000; 12.14.32)",
		"PayPal In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) PayPalMobile Version/27.2 Mobile/15E148 Safari/604.1",
		"Pinterest In-App (Android)":
			"Mozilla/5.0 (Linux; Android 15; 23124RA7EO Build/AQ3A.240829.003; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/157.0.8103.50 Mobile Safari/537.36 [Pinterest/Android]",
		"Snapchat In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.6.1 Mobile/15E148 Snapchat/14.32.0.53 (like Safari/8624.5.1.10.3, panda)",
		"Steam Client":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; Valve Steam Client/default/1794536281) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.183 Safari/537.36",
		"Steam GameOverlay":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; Valve Steam GameOverlay/default/1794536281) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.183 Safari/537.36",
		"Threads / Barcelona In-App (Android)":
			"Mozilla/5.0 (Linux; Android 16; SM-S938B Build/BP4A.251205.006; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/157.0.8103.50 Mobile Safari/537.36 Barcelona 457.0.0.57.74 Android (36/16; 450dpi; 1080x2340; samsung; SM-S938B; pa3q; qcom; en_US; 1122312669)",
		"Threads / Barcelona In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 26_5_2 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/23F84 Barcelona 457.0.0.35.70 (iPhone12,1; iOS 26_5_2; en_US; en-US; scale=2.00; 828x1792; IABMV/1; 1120612652)",
		"TikTok / Douyin In-App (Android)":
			"Mozilla/5.0 (Linux; Android 10; HD1900 Build/QKQ1.190716.003; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/75.0.3770.156 Mobile Safari/537.36 aweme_230400 JsSdk/1.0 NetType/WIFI AppName/aweme app_version/23.4.0 ByteLocale/zh-CN Region/CN AppSkin/white AppTheme/light BytedanceWebview/d8a21c6 WebView/075113004008",
		"TikTok In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 Safari/604.1 musical_ly_47.6.0 BytedanceWebview/d8a21c6",
		"TikTok In-App (iPhone, JsSdk)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.2.1 Mobile/15E148 Safari/604.1 musical_ly_48.1.0 JsSdk/2.0 NetType/4G Channel/App Store ByteLocale/en Region/GB isDarkMode/0 RevealType/Dialog",
		"TikTok In-App (Android, trill)":
			"Mozilla/5.0 (Linux; Android 13; XQ-BC72 Build/61.2.A.0.472A; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/118.0.0.0 Mobile Safari/537.36 trill_310804 JsSdk/1.0 NetType/WIFI Channel/googleplay AppName/trill app_version/31.8.4 ByteLocale/zh-TW ByteFullLocale/zh-Hant-TW Region/TW AppId/1180 Spark/1.4.3-alpha.5 AppVersion/31.8.4 BytedanceWebview/d8a21c6",
		"TikTok (iPhone, Cronet)":
			"TikTok 48.0.0 rv:480032 (iPhone; iOS 27.2.1; en_GB) Cronet",
		"WeChat In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.80(0x18005043) NetType/WIFI Language/zh_CN",
		"WhatsApp In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 27_0_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/27.0.1 Mobile/15E148 Safari/604.1 [WAiOS/2.26.45]",
	},
	"Email Clients": {
		BlueMail:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) BlueMail/1.143.69 Chrome/150.0.7871.212 Electron/43.3.0 Safari/537.36",
		Fastmail: "Mozilla/5.0 FastmailUA/1.0",
		"Gmail (GoogleImageProxy)":
			"Mozilla/5.0 (Windows NT 5.1; rv:11.0) Gecko Firefox/11.0 (via ggpht.com GoogleImageProxy)",
		"Mail.ru (MRMail)": "MRMail/60192 CFNetwork/3896.200.61 Darwin/27.2.0",
		Mailbird:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36 Mailbird/3.0.63.0",
		"Microsoft Outlook (Office 16)":
			"Microsoft Office/16.0 (Windows NT 10.0; Microsoft Outlook 16.0.14228; Pro)",
		"Microsoft Outlook (Trident)":
			"Mozilla/4.0 (compatible; MSIE 7.0; Windows NT 10.0; WOW64; Trident/7.0; .NET4.0C; .NET4.0E; Tablet PC 2.0; Microsoft Outlook 16.0.4266; ms-office; MSOffice 16)",
		MSOffice: "Mozilla/4.0 (compatible; ms-office; MSOffice 16)",
		OneOutlook:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0 OneOutlook/1.2026.1103.200",
		"Outlook (Android)": "Outlook-Android/2.0",
		"Outlook (iOS)": "Outlook-iOS/723.4424384.prod.iphone (4.34.1)",
		Postbox:
			"Mozilla/5.0 (Windows NT 10.0; WOW64; rv:52.0) Gecko/20100101 PostboxApp/7.0.65",
		"Spark Desktop":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) SparkDesktop/3.32.5 Chrome/148.0.7778.280 Electron/42.11.18 Safari/537.36",
		SuperhumanProxy:
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [SuperhumanProxy]/1.0 (email hello AT superhuman.com)",
		Thunderbird:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:161.0) Gecko/20100101 Thunderbird/161.0",
		YahooMailProxy:
			"YahooMailProxy; https://help.yahoo.com/kb/yahoo-mail-proxy-SLN28749.html",
	},
	"Office Apps": {
		LibreOffice: "LibreOffice",
		"LibreOffice (25.2)":
			"LibreOffice 25.2.7.2 denylistedbackend/8.14.1 Schannel",
		"Microsoft Excel":
			"Microsoft Office/16.0 (Windows NT 10.0; Microsoft Excel 16.0.20527; Pro)",
		"Microsoft Office Outlook 2014": "Microsoft Office Outlook 2014",
		"Microsoft Office PowerPoint 2014": "Microsoft Office PowerPoint 2014",
		"Microsoft Office Protocol Discovery":
			"Microsoft Office Protocol Discovery",
		"Microsoft Office Word 2014": "Microsoft Office Word 2014",
		"Microsoft PowerPoint":
			"Microsoft Office/16.0 (Windows NT 10.0; Microsoft PowerPoint 16.0.20326; Pro)",
		"Microsoft Word":
			"Microsoft Office/16.0 (Windows NT 10.0; Microsoft Word 16.0.20527; Pro)",
	},
	"TVs & Consoles": {
		"LG Smart TV (webOS)":
			"Mozilla/5.0 (Web0S; Linux/SmartTV) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/79.0.3945.79 Safari/537.36 WebAppManager",
		"PlayStation 4":
			"Mozilla/5.0 (PlayStation; PlayStation 4/14.02) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
		"PlayStation 5":
			"Mozilla/5.0 (PlayStation; PlayStation 5/14.23) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Safari/605.1.15",
		"Samsung Smart TV (Tizen)":
			"Mozilla/5.0 (SMART-TV; LINUX; Tizen 4.0) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 TV Safari/537.36, _TV_KantM/T-KTM2DEUC-0000.0 (Samsung, UE49NU7100, Wireless)",
		"Steam Deck (Gamepad)":
			"Mozilla/5.0 (X11; Linux x86_64; Valve Steam Gamepad [Steam Deck Stable]/default/1788652215) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/126.0.6478.183 Safari/537.36",
		"Xbox One":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; Xbox; Xbox One) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/114.0.0.0 Safari/537.36 Edge/44.18363.8131",
	},
	"VR Headsets": {
		"Meta Quest 2 (OculusBrowser)":
			"Mozilla/5.0 (X11; Linux x86_64; Quest 2) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/157.0.0.22.15.1116689667 Chrome/157.0.8103.38 VR Safari/537.36",
		"Meta Quest 3 (OculusBrowser)":
			"Mozilla/5.0 (X11; Linux x86_64; Quest 3) AppleWebKit/537.36 (KHTML, like Gecko) OculusBrowser/157.0.0.22.15.1116689667 Chrome/157.0.8103.38 VR Safari/537.36",
		"PICO 4 Ultra (PicoBrowser)":
			"Mozilla/5.0 (X11; Linux x86_64; PICO 4 Ultra OS5.15.7 like Quest) AppleWebKit/537.36 (KHTML, like Gecko) PicoBrowser/4.0.38 Chrome/125.0.6422.53 VR Safari/537.36 OculusBrowser/7.0",
	},
	"HTTP Clients": {
		"Apache-HttpClient": "Apache-HttpClient/4.5.14 (Java/21.0.10)",
		axios: "axios/1.13.6",
		curl: "curl/8.7.1",
		"Go-http-client": "Go-http-client/2.0",
		Java: "Java/25.0.2",
		"node-fetch": "node-fetch",
		okhttp: "okhttp/5.5.1",
		PostmanRuntime: "PostmanRuntime/7.43.3",
		"python-requests": "python-requests/2.32.3",
		"python-urllib3": "python-urllib3/2.8.0",
		undici: "undici",
		Wget: "Wget/1.20.3 (linux-gnu)",
	},
	"Bots & Crawlers": {
		adidxbot:
			"Mozilla/5.0 (compatible; adidxbot/2.0; +http://www.bing.com/bingbot.htm)",
		"AdsBot-Google": "AdsBot-Google (+http://www.google.com/adsbot.html)",
		"AdsBot-Google-Mobile":
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.8103.78 Mobile Safari/537.36 (compatible; AdsBot-Google-Mobile; +http://www.google.com/mobile/adsbot.html)",
		AI2Bot:
			"Mozilla/5.0 (compatible) AI2Bot (+https://www.allenai.org/crawler)",
		Amazonbot:
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; Amazonbot/0.1; +https://developer.amazon.com/support/amazonbot) Chrome/119.0.6045.214 Safari/537.36",
		Applebot:
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
		"Baiduspider-render":
			"Mozilla/5.0 (compatible; Baiduspider-render/2.0; +http://www.baidu.com/search/spider.html)",
		bingbot:
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36",
		Bytespider:
			"Mozilla/5.0 (Linux; Android 5.0) AppleWebKit/537.36 (KHTML, like Gecko) Mobile Safari/537.36 (compatible; Bytespider; spider-feedback@bytedance.com)",
		"ChatGPT-User":
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko); compatible; ChatGPT-User/1.0; +https://openai.com/bot",
		"Chrome-Lighthouse":
			"Mozilla/5.0 (Linux; Android 11; moto g power (2022)) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 Chrome-Lighthouse",
		ClaudeBot:
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
		Discordbot:
			"Mozilla/5.0 (compatible; Discordbot/2.0; +https://discordapp.com)",
		DuckDuckBot: "DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)",
		facebookexternalhit:
			"facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
		"Google-Apps-Script":
			"Mozilla/5.0 (compatible; Google-Apps-Script; beanserver; +https://script.google.com; id: UAEmdD9k7xP2mQ8wR5tN1vB4cX9zL3jH6gF0)",
		Googlebot:
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
		"Googlebot (Mobile, Chrome 157)":
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.8103.78 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
		"Googlebot-News": "Googlebot-News",
		"GoogleDocs (documents)":
			"Mozilla/5.0 (compatible; GoogleDocs; documents; +http://docs.google.com)",
		"GoogleDocs (apps-spreadsheets)":
			"Mozilla/5.0 (compatible; GoogleDocs; apps-spreadsheets; +http://docs.google.com)",
		"GoogleDocs (apps-presentations)":
			"Mozilla/5.0 (compatible; GoogleDocs; apps-presentations; +http://docs.google.com)",
		"GoogleDocs (conversion)":
			"Mozilla/5.0 (compatible; GoogleDocs; +http://docs.google.com; +Google-Document-Conversion)",
		"Google-HotelAdsVerifier":
			"Mozilla/5.0 (iPad; CPU OS 17_4 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Mobile/15E148 Safari/605.1.15 (compatible; Google-HotelAdsVerifier/2.0)",
		"Google-InspectionTool":
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.199 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0)",
		GoogleMessages:
			"GoogleMessages/20.2 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
		GoogleOther: "GoogleOther",
		"GoogleOther (Mobile)":
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.8103.78 Mobile Safari/537.36 (compatible; GoogleOther)",
		"Google-Read-Aloud":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36 (compatible; Google-Read-Aloud; +https://support.google.com/webmasters/answer/1061943)",
		"GPTBot (1.4)":
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)",
		HeadlessChrome:
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36",
		LinkedInBot:
			"LinkedInBot/1.0 (compatible; Mozilla/5.0; Apache-HttpClient +http://www.linkedin.com)",
		"LinkPresentation (Safari UA)":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
		"meta-externalads": "meta-externalads/1.1",
		"meta-webindexer":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))",
		MJ12bot: "Mozilla/5.0 (compatible; MJ12bot/v1.4.8; http://mj12bot.com/)",
		"OAI-AdsBot":
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 (compatible; OAI-AdsBot/1.0; +https://openai.com/adsbot)",
		"OAI-SearchBot":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot",
		outbrain: "Mozilla/5.0 (Java) outbrain",
		PerplexityBot:
			"Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
		Pinterestbot:
			"Mozilla/5.0 (compatible; Pinterestbot/1.0; +http://www.pinterest.com/bot.html)",
		Scrapy: "Scrapy/2.20.0 (+https://scrapy.org)",
		SemrushBot:
			"Mozilla/5.0 (compatible; SemrushBot/7~bl; +http://www.semrush.com/bot.html)",
		"Slackbot-LinkExpanding":
			"Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
		SteamChatURLLookup: "Valve/Steam HTTP Client 1.0 (SteamChatURLLookup)",
		TelegramBot: "TelegramBot (like TwitterBot)",
		Twitterbot: "Twitterbot/1.0",
		WhatsApp: "WhatsApp/2.23.20.0",
	},
};

function escapeHtml(text: string): string {
	return text
		.replaceAll("&", "&amp;")
		.replaceAll('"', "&quot;")
		.replaceAll("<", "&lt;")
		.replaceAll(">", "&gt;");
}

const PRESET_OPTIONS_HTML = Object.entries(PRESET_GROUPS)
	.map(([groupLabel, options]) => {
		const optionTags = Object.entries(options)
			.map(
				([label, value]) =>
					`\t\t\t\t\t\t\t<option value="${escapeHtml(value)}">${escapeHtml(label)}</option>`,
			)
			.join("\n");
		return `<optgroup label="${escapeHtml(groupLabel)}">\n${optionTags}\n\t\t\t\t\t\t</optgroup>`;
	})
	.join("\n\t\t\t\t\t\t");

export function presetOptionsPlugin(): Plugin {
	return {
		name: "preset-options",
		transformIndexHtml(html) {
			return html.replace(
				"<ua-preset-options></ua-preset-options>",
				PRESET_OPTIONS_HTML,
			);
		},
	};
}
