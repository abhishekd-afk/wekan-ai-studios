import { lookup } from 'node:dns/promises';
import net from 'node:net';

const blockedV4 = [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.0.0.0', 24], ['192.168.0.0', 16], ['198.18.0.0', 15], ['224.0.0.0', 4], ['240.0.0.0', 4]];
const toInt = ip => ip.split('.').reduce((a, o) => ((a << 8) + Number(o)) >>> 0, 0);

export function isPrivateAddress(ip) {
  if (net.isIPv4(ip)) {
    const n = toInt(ip);
    return blockedV4.some(([base, bits]) => (n >>> (32 - bits)) === (toInt(base) >>> (32 - bits)));
  }
  const v6 = ip.toLowerCase();
  if (v6.startsWith('::ffff:')) return isPrivateAddress(v6.slice(7));
  return v6 === '::' || v6 === '::1' || /^(fc|fd|fe[89ab]|ff)/.test(v6);
}

export function normalizeHost(raw) {
  try {
    const url = new URL(String(raw).includes('://') ? String(raw).trim() : 'https://' + String(raw).trim());
    if (!['https:', 'http:'].includes(url.protocol) || url.username || url.password || url.port) return '';
    const host = url.hostname.toLowerCase();
    if (net.isIP(host) || !/^[a-z0-9.-]+\.[a-z]{2,}$/.test(host) || /\.(local|localhost|internal|lan|home|example|test|invalid)$/.test(host)) return '';
    return host;
  } catch { return ''; }
}

async function assertPublic(host) {
  const addresses = await lookup(host, { all: true });
  if (!addresses.length || addresses.some(a => isPrivateAddress(a.address))) throw new Error('private');
}

async function fetchPublic(start, limit, accept) {
  let url = new URL(start);
  for (let hop = 0; hop < 4; hop++) {
    if (!['https:', 'http:'].includes(url.protocol) || !normalizeHost(url.href)) throw new Error('blocked');
    await assertPublic(url.hostname);
    const response = await fetch(url, {
      redirect: 'manual', signal: AbortSignal.timeout(6000),
      headers: { 'User-Agent': 'AgencyKitPrototype/1.0 (reads one public homepage on request)', Accept: accept },
    });
    if (response.status >= 300 && response.status < 400 && response.headers.get('location')) {
      url = new URL(response.headers.get('location'), url);
      continue;
    }
    if (!response.ok || !response.body) throw new Error('status ' + response.status);
    const reader = response.body.getReader();
    const chunks = [];
    let size = 0;
    try {
      while (size < limit) {
        const part = await reader.read();
        if (part.done) break;
        chunks.push(part.value);
        size += part.value.length;
      }
    } finally { reader.cancel().catch(() => {}); }
    return { url: url.href, headers: response.headers, text: new TextDecoder().decode(Buffer.concat(chunks).subarray(0, limit)) };
  }
  throw new Error('redirects');
}

const entities = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ', rsquo: '’', lsquo: '‘', rdquo: '”', ldquo: '“', ndash: '–', mdash: '—', hellip: '…' };
const decode = s => s.replace(/&(#x?[\da-f]+|[a-z]+);/gi, (m, e) => e[0] === '#' ? String.fromCodePoint(parseInt(e.slice(1).replace(/^x/i, ''), /^#x/i.test(e) ? 16 : 10) || 32) : entities[e.toLowerCase()] ?? ' ');
const clean = s => decode(s.replace(/<[^>]*>/g, ' ')).replace(/\s+/g, ' ').trim();

function attributes(tag) {
  const out = {};
  for (const m of tag.matchAll(/([a-zA-Z:_-]+)\s*=\s*("([^"]*)"|'([^']*)')/g)) out[m[1].toLowerCase()] = decode(m[3] ?? m[4] ?? '');
  return out;
}

const techRules = [
  ['Shopify', 'platform', /cdn\.shopify\.com|Shopify\.theme|\.myshopify\.com/i, 'Page loads Shopify storefront assets'],
  ['WooCommerce', 'platform', /woocommerce/i, 'Page references WooCommerce'],
  ['Wix', 'platform', /static\.wixstatic\.com|wix-bolt/i, 'Page loads Wix assets'],
  ['Squarespace', 'platform', /static1\.squarespace\.com|squarespace-cdn/i, 'Page loads Squarespace assets'],
  ['Webflow', 'platform', /webflow\.(js|com)|data-wf-page/i, 'Page loads Webflow assets'],
  ['WordPress', 'platform', /wp-content\//i, 'Page loads WordPress assets'],
  ['Calendly', 'booking', /calendly\.com/i, 'Page embeds Calendly'],
  ['Acuity Scheduling', 'booking', /acuityscheduling\.com/i, 'Page links to Acuity Scheduling'],
  ['Fresha', 'booking', /fresha\.com/i, 'Page links to Fresha'],
  ['Vagaro', 'booking', /vagaro\.com/i, 'Page links to Vagaro'],
  ['Booksy', 'booking', /booksy\.com/i, 'Page links to Booksy'],
  ['Setmore', 'booking', /setmore\.com/i, 'Page links to Setmore'],
  ['SimplyBook.me', 'booking', /simplybook\.(me|it)/i, 'Page links to SimplyBook.me'],
  ['Square Appointments', 'booking', /squareup\.com\/appointments|square\.site\/book/i, 'Page links to Square Appointments'],
  ['Mindbody', 'booking', /mindbodyonline\.com|mindbody\.io/i, 'Page links to Mindbody'],
  ['OpenTable', 'booking', /opentable\.com/i, 'Page links to OpenTable'],
  ['Cal.com', 'booking', /cal\.com\//i, 'Page links to Cal.com'],
  ['HubSpot', 'crm', /js\.hs-scripts\.com|hsforms|meetings\.hubspot\.com/i, 'Page loads HubSpot scripts'],
  ['Intercom', 'chat', /widget\.intercom\.io|intercomcdn/i, 'Page loads an Intercom chat widget'],
  ['Zendesk', 'chat', /static\.zdassets\.com/i, 'Page loads a Zendesk widget'],
  ['Tidio', 'chat', /tidio\.co/i, 'Page loads a Tidio chat widget'],
  ['Klaviyo', 'email', /klaviyo\.com/i, 'Page loads Klaviyo sign-up forms'],
  ['Mailchimp', 'email', /chimpstatic\.com|list-manage\.com/i, 'Page loads Mailchimp sign-up forms'],
];

export function parseHomepage(html, headers) {
  const metas = [...html.matchAll(/<meta\b[^>]*>/gi)].map(m => attributes(m[0]));
  const meta = key => metas.find(m => (m.name ?? m.property ?? '').toLowerCase() === key)?.content?.trim();
  const body = html.replace(/<!--[\s\S]*?-->/g, ' ').replace(/<(script|style|noscript|svg|template|head)\b[\s\S]*?<\/\1\s*>/gi, ' ');
  const unique = list => [...new Set(list.filter(s => s && s.length > 1 && s.length < 140))];
  const headings = unique([...body.matchAll(/<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/gi)].map(m => clean(m[1]))).slice(0, 12);
  const links = unique([...body.matchAll(/<a\b[^>]*>([\s\S]*?)<\/a>/gi)].map(m => clean(m[1])).filter(s => s.length < 40)).slice(0, 40);
  const tech = techRules.filter(([, , pattern]) => pattern.test(html)).map(([name, kind, , evidence]) => ({ name, kind, evidence }));
  if (headers?.get?.('x-shopid') || /shopify/i.test(headers?.get?.('powered-by') ?? '')) {
    if (!tech.some(t => t.name === 'Shopify')) tech.unshift({ name: 'Shopify', kind: 'platform', evidence: 'Server responds with Shopify headers' });
  }
  const currency = html.match(/Shopify\.currency\s*=\s*\{"active":"([A-Z]{3})"/)?.[1];
  return {
    title: clean(html.match(/<title\b[^>]*>([\s\S]*?)<\/title>/i)?.[1] ?? '') || meta('og:title'),
    description: meta('description') || meta('og:description'),
    siteName: meta('og:site_name'),
    headings, links, tech, currency,
    excerpt: clean(body).slice(0, 2500),
  };
}

export function parseProducts(json, currency) {
  const products = Array.isArray(json?.products) ? json.products : [];
  return products.slice(0, 8).map(p => {
    const variant = Array.isArray(p.variants) ? p.variants[0] : undefined;
    const price = variant?.price ? (currency ? currency + ' ' : '') + variant.price : '';
    return {
      title: String(p.title ?? '').slice(0, 120), price,
      image: typeof p.images?.[0]?.src === 'string' ? p.images[0].src : undefined,
      available: Array.isArray(p.variants) ? p.variants.some(v => v.available !== false) : undefined,
      detail: [p.product_type, p.vendor].filter(Boolean).join(' · ').slice(0, 80) || undefined,
    };
  }).filter(p => p.title);
}

const cache = new Map();

export async function readSite(raw) {
  const host = normalizeHost(raw);
  if (!host) return { status: 'failed', error: 'Enter a public website address, such as example.com.' };
  const hit = cache.get(host);
  if (hit && Date.now() - hit.at < 10 * 60_000) return hit.value;
  const value = (async () => {
    try {
      const page = await fetchPublic('https://' + host + '/', 800_000, 'text/html,application/xhtml+xml');
      const type = page.headers.get('content-type') ?? '';
      if (!/html|text\/plain/i.test(type)) return { status: 'failed', error: 'The homepage didn’t return a readable page.' };
      const parsed = parseHomepage(page.text, page.headers);
      const result = { status: 'read', url: page.url, ...parsed };
      if (parsed.tech.some(t => t.name === 'Shopify')) {
        try {
          const feed = await fetchPublic(new URL('/products.json?limit=8', page.url).href, 600_000, 'application/json');
          const products = parseProducts(JSON.parse(feed.text), parsed.currency);
          if (products.length) Object.assign(result, { products, productSource: 'Public product feed on ' + host });
        } catch { /* Product feed is optional; the store may disable it. */ }
      }
      if (!result.title && !result.description && result.excerpt.length < 40) return { status: 'failed', error: 'The homepage had no readable text. It may rely on JavaScript to render.' };
      return result;
    } catch (error) {
      const message = String(error?.message ?? '');
      return {
        status: 'failed',
        error: message === 'private' || message === 'blocked' ? 'That address isn’t a public website.'
          : /ENOTFOUND|EAI_AGAIN/.test(error?.code ?? message) ? 'That website address couldn’t be found.'
          : /timeout|abort/i.test(error?.name + message) ? 'The website took too long to respond.'
          : /status 40[13]/.test(message) ? 'The website blocked automated reading.'
          : 'The website couldn’t be read.',
      };
    }
  })();
  cache.set(host, { at: Date.now(), value });
  value.then(v => { if (v.status !== 'read') cache.delete(host); });
  return value;
}

export function siteReader() {
  const handle = async (req, res, next) => {
    if (!req.url?.startsWith('/api/site') || req.method !== 'GET') return next();
    const target = new URL(req.url, 'http://localhost').searchParams.get('url') ?? '';
    const result = await readSite(target);
    res.setHeader('Content-Type', 'application/json');
    res.setHeader('Cache-Control', 'no-store');
    res.end(JSON.stringify(result));
  };
  return { name: 'agency-kit-site-reader', configureServer: server => { server.middlewares.use(handle); }, configurePreviewServer: server => { server.middlewares.use(handle); } };
}
