import { clientLink, websiteHost } from './model';

export function readableHomepage(website: string) {
  const host = websiteHost(website);
  // Browser requests are opt-in, public HTTPS only, and never follow redirects.
  return /\.[a-z]{2,}$/i.test(host) && !/\.(example|test|localhost|local|internal|invalid)$/i.test(host)
    ? 'https://' + host + '/'
    : undefined;
}
export async function readHomepage(website: string, signal: AbortSignal) {
  const url = readableHomepage(website);
  if (!url) throw new Error('A public HTTPS hostname is required.');
  const response = await fetch(url, { signal, credentials: 'omit', referrerPolicy: 'no-referrer', redirect: 'error' });
  if (!response.ok || !response.body || !/text\/(html|plain)/i.test(response.headers.get('Content-Type') ?? '')) {
    throw new Error('Page did not return readable text.');
  }
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let raw = '';
  try {
    while (raw.length < 120_000) {
      const part = await reader.read();
      if (part.done) break;
      raw += decoder.decode(part.value, { stream: true }).slice(0, 120_000 - raw.length);
    }
  } finally {
    void reader.cancel().catch(() => {});
  }
  const text = raw.replace(/<!--[^]*?-->/g, ' ')
    .replace(/<(script|style|noscript)\b[^>]*>[^]*?<\/\1\s*>/gi, ' ')
    .replace(/<[^>]*>/g, ' ').replace(/&(?:nbsp|amp|[a-z]+|#[\da-fx]+);/gi, ' ')
    .replace(/\s+/g, ' ').trim().slice(0, 2400);
  if (text.length < 25) throw new Error('No readable business context.');
  return { text, source: 'Public homepage excerpt · ' + (clientLink(url) ?? url) };
}
