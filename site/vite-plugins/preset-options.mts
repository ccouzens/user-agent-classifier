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
	},
	"Mobile Browsers": {
		"Chrome (Android Mobile)":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.0.0 Mobile Safari/537.36",
		"Safari (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Mobile/15E148 Safari/604.1",
		"Chrome on iOS (CriOS)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) CriOS/140.0.0.0 Mobile/15E148 Safari/604.1",
		"Samsung Internet":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) SamsungBrowser/28.0 Chrome/130.0.0.0 Mobile Safari/537.36",
	},
	"WebViews & In-App Browsers": {
		"Android WebView (wv)":
			"Mozilla/5.0 (Linux; Android 10; K; wv) AppleWebKit/537.36 (KHTML, like Gecko) Version/4.0 Chrome/157.0.0.0 Mobile Safari/537.36",
		"Instagram In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22H20 Instagram 400.0.0.0 (iPhone17,1; iOS 18_7; en_US; en; scale=3.00; 1206x2622; 123456789)",
		"Facebook In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/22H20 [FBAN/FBIOS;FBAV/500.0.0.0.0;FBBV/123456789;FBDV/iPhone17,1;FBMD/iPhone;FBSN/iOS;FBSV/18.7;FBSS/3;FBID/phone;FBLC/en_US;FBOP/5]",
		"WeChat In-App (iPhone)":
			"Mozilla/5.0 (iPhone; CPU iPhone OS 27_2_1 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 MicroMessenger/8.0.80(0x18005043) NetType/WIFI Language/zh_CN",
	},
	"Bots & Crawlers": {
		HeadlessChrome:
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) HeadlessChrome/158.0.0.0 Safari/537.36",
		Googlebot:
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/136.0.0.0 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
		"Googlebot (Mobile, Chrome 157)":
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.8103.78 Mobile Safari/537.36 (compatible; Googlebot/2.1; +http://www.google.com/bot.html)",
		"Googlebot-News": "Googlebot-News",
		"AdsBot-Google": "AdsBot-Google (+http://www.google.com/adsbot.html)",
		"AdsBot-Google-Mobile":
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/157.0.8103.78 Mobile Safari/537.36 (compatible; AdsBot-Google-Mobile; +http://www.google.com/mobile/adsbot.html)",
		"Google-InspectionTool":
			"Mozilla/5.0 (Linux; Android 6.0.1; Nexus 5X Build/MMB29P) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.6099.199 Mobile Safari/537.36 (compatible; Google-InspectionTool/1.0)",
		"Google-Read-Aloud":
			"Mozilla/5.0 (Linux; Android 10; K) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/138.0.0.0 Mobile Safari/537.36 (compatible; Google-Read-Aloud; +https://support.google.com/webmasters/answer/1061943)",
		bingbot:
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; bingbot/2.0; +http://www.bing.com/bingbot.htm) Chrome/116.0.1938.76 Safari/537.36",
		adidxbot:
			"Mozilla/5.0 (compatible; adidxbot/2.0; +http://www.bing.com/bingbot.htm)",
		Applebot:
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.4 Safari/605.1.15 (Applebot/0.1; +http://www.apple.com/go/applebot)",
		DuckDuckBot: "DuckDuckBot/1.1; (+http://duckduckgo.com/duckduckbot.html)",
		"GPTBot (1.4)":
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; GPTBot/1.4; +https://openai.com/gptbot)",
		"OAI-SearchBot":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36; compatible; OAI-SearchBot/1.4; +https://openai.com/searchbot",
		"OAI-AdsBot":
			"Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36 (compatible; OAI-AdsBot/1.0; +https://openai.com/adsbot)",
		ClaudeBot:
			"Mozilla/5.0 AppleWebKit/537.36 (KHTML, like Gecko; compatible; ClaudeBot/1.0; +claudebot@anthropic.com)",
		PerplexityBot:
			"Mozilla/5.0 (compatible; PerplexityBot/1.0; +https://perplexity.ai/perplexitybot)",
		"meta-webindexer":
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/145.0.0.0 Safari/537.36 (compatible; meta-webindexer/1.1 (+https://developers.facebook.com/docs/sharing/webmasters/crawler))",
		"meta-externalads": "meta-externalads/1.1",
		facebookexternalhit:
			"facebookexternalhit/1.1 (+http://www.facebook.com/externalhit_uatext.php)",
		"LinkPresentation (Safari UA)":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_11_1) AppleWebKit/601.2.4 (KHTML, like Gecko) Version/9.0.1 Safari/601.2.4 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
		"LinkPresentation (GoogleMessages)":
			"GoogleMessages/20.2 facebookexternalhit/1.1 Facebot Twitterbot/1.0",
		Pinterestbot:
			"Mozilla/5.0 (compatible; Pinterestbot/1.0; +http://www.pinterest.com/bot.html)",
		"Slackbot-LinkExpanding":
			"Slackbot-LinkExpanding 1.0 (+https://api.slack.com/robots)",
		TelegramBot: "TelegramBot (like TwitterBot)",
		WhatsApp: "WhatsApp/2.23.20.0",
		curl: "curl/8.7.1",
	},
	"Email Clients": {
		OneOutlook:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36 Edg/158.0.0.0 OneOutlook/1.2026.1103.200",
		"Microsoft Outlook (Trident)":
			"Mozilla/4.0 (compatible; MSIE 7.0; Windows NT 10.0; WOW64; Trident/7.0; .NET4.0C; .NET4.0E; Tablet PC 2.0; Microsoft Outlook 16.0.4266; ms-office; MSOffice 16)",
		"Outlook (Android)": "Outlook-Android/2.0",
		"Outlook (iOS)": "Outlook-iOS/723.4424384.prod.iphone (4.34.1)",
		Thunderbird:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64; rv:161.0) Gecko/20100101 Thunderbird/161.0",
		"Gmail (GoogleImageProxy)":
			"Mozilla/5.0 (Windows NT 5.1; rv:11.0) Gecko Firefox/11.0 (via ggpht.com GoogleImageProxy)",
		YahooMailProxy:
			"YahooMailProxy; https://help.yahoo.com/kb/yahoo-mail-proxy-SLN28749.html",
		SuperhumanProxy:
			"Mozilla/5.0 (iPhone; CPU iPhone OS 18_7 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Mobile/15E148 [SuperhumanProxy]/1.0 (email hello AT superhuman.com)",
		"Spark Desktop":
			"Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) SparkDesktop/3.32.5 Chrome/148.0.7778.280 Electron/42.11.18 Safari/537.36",
		Mailbird:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/146.0.0.0 Safari/537.36 Mailbird/3.0.63.0",
		Postbox:
			"Mozilla/5.0 (Windows NT 10.0; WOW64; rv:52.0) Gecko/20100101 PostboxApp/7.0.65",
		Fastmail: "Mozilla/5.0 FastmailUA/1.0",
		BlueMail:
			"Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) BlueMail/1.143.69 Chrome/150.0.7871.212 Electron/43.3.0 Safari/537.36",
		"Mail.ru (MRMail)": "MRMail/60192 CFNetwork/3896.200.61 Darwin/27.2.0",
		MSOffice: "Mozilla/4.0 (compatible; ms-office; MSOffice 16)",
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
