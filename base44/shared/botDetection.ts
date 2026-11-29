/**
 * זיהוי בוטים וסורקים מוכרים לפי User-Agent.
 * סינון זה מחריג רק בוטים מזוהים — אינו מבטיח זיהוי כל תעבורת הבוטים.
 */
const BOT_TOKENS = [
  'googlebot', 'google-inspectiontool', 'adsbot-google', 'mediapartners-google',
  'bingbot', 'bingpreview', 'msnbot', 'adidxbot',
  'yandexbot', 'yandex.com/bots', 'baiduspider', 'duckduckbot', 'sogou', 'exabot',
  'applebot', 'petalbot', 'seznambot', 'qwantify', 'bytespider', 'amazonbot',
  'ahrefsbot', 'semrushbot', 'mj12bot', 'dotbot', 'rogerbot', 'screaming frog',
  'gptbot', 'chatgpt-user', 'claudebot', 'anthropic-ai', 'perplexitybot', 'ccbot',
  'facebookexternalhit', 'facebot', 'twitterbot', 'linkedinbot', 'pinterestbot',
  'telegrambot', 'whatsapp/', 'slackbot', 'discordbot', 'vkshare', 'embedly',
  'uptimerobot', 'pingdom', 'gtmetrix', 'lighthouse', 'pagespeed', 'statuscake',
  'ia_archiver', 'archive.org_bot', 'commoncrawl', 'diffbot', 'scrapy', 'scraper',
  'headlesschrome', 'headless', 'phantomjs', 'puppeteer', 'playwright', 'selenium',
  'curl/', 'wget', 'python-requests', 'python-urllib', 'aiohttp', 'httpx',
  'go-http-client', 'okhttp', 'java/', 'libwww', 'apache-httpclient',
  'node-fetch', 'axios/', 'undici', 'postmanruntime', 'insomnia',
  'feedfetcher', 'crawler', 'spider', 'robot',
];

export function isBotUserAgent(userAgent: string | null | undefined): boolean {
  if (!userAgent) return false;
  const ua = String(userAgent).toLowerCase();
  if (BOT_TOKENS.some((token) => ua.includes(token))) return true;
  // מונחים כלליים — רק כמילה שלמה, כדי לא לפגוע בשמות דגמי מכשירים
  return /\b(bot|crawler|spider|scraper)\b/.test(ua);
}