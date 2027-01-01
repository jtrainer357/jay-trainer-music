// Paid download delivery: which releases an order unlocks, signed links, and a streamed (stored) zip.
import releases from '../../src/_data/releases.json' with { type: 'json' };
import manifest from './downloads-manifest.json' with { type: 'json' };

export const FULL_DISCOGRAPHY_PRICE_ID = 'price_1TbO6VEOkdyXiRRFQIt1Naie';
export const LINK_TTL_SECONDS = 24 * 60 * 60; // links are re-issued every time the download page loads

const PRICE_TO_SLUG = Object.fromEntries(releases.filter(r => r.stripePrice).map(r => [r.stripePrice, r.slug]));

// session.metadata.formats is "priceId:format,priceId:format" (written by create-checkout-session).
export const releasesForOrder = (formatsMeta = '') => {
  const priceIds = formatsMeta.split(',').map(part => part.split(':')[0]).filter(Boolean);
  const slugs = priceIds.includes(FULL_DISCOGRAPHY_PRICE_ID)
    ? releases.map(r => r.slug)
    : priceIds.map(id => PRICE_TO_SLUG[id]).filter(Boolean);
  return [...new Set(slugs)]
    .filter(slug => manifest[slug])
    .map(slug => releases.find(r => r.slug === slug));
};

// Track count and zip sizes (MB) for the download page.
export const fileStats = slug => {
  const { formats } = manifest[slug];
  const mb = files => Math.round(files.reduce((n, f) => n + f.size, 0) / 1e6);
  return { tracks: formats.mp3.filter(f => !f.name.startsWith('cover')).length, size: { mp3: mb(formats.mp3), wav: mb(formats.wav) } };
};

const enc = new TextEncoder();
const hmac = async (secret, message) => {
  const key = await crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, enc.encode(message));
  return [...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('');
};

export const signLink = async ({ secret, slug, format, sessionId, now = Date.now() }) => {
  const exp = Math.floor(now / 1000) + LINK_TTL_SECONDS;
  const sig = await hmac(secret, `${slug}|${format}|${sessionId}|${exp}`);
  const q = new URLSearchParams({ r: slug, f: format, s: sessionId, e: String(exp), sig });
  return `/api/download?${q}`;
};

export const verifyLink = async ({ secret, params, now = Date.now() }) => {
  const [slug, format, sessionId, exp, sig] = ['r', 'f', 's', 'e', 'sig'].map(k => params.get(k) || '');
  if (!manifest[slug] || !['mp3', 'wav'].includes(format) || !sig) return null;
  if (Number(exp) < Math.floor(now / 1000)) return null;
  const expected = await hmac(secret, `${slug}|${format}|${sessionId}|${exp}`);
  if (expected.length !== sig.length) return null;
  let diff = 0;
  for (let i = 0; i < sig.length; i += 1) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? { slug, format, sessionId } : null;
};

// ---- stored (uncompressed) zip built from R2 objects; sizes and CRC32s come from the manifest ----
const u16 = n => [n & 0xff, (n >> 8) & 0xff];
const u32 = n => [n & 0xff, (n >> 8) & 0xff, (n >> 16) & 0xff, (n >>> 24) & 0xff];
const UTF8 = 0x0800;

export const zipPlan = (slug, format) => {
  const { folder, formats } = manifest[slug];
  let offset = 0;
  const entries = formats[format].map(f => {
    const name = enc.encode(`${folder}/${f.name}`);
    const header = new Uint8Array([
      ...u32(0x04034b50), ...u16(20), ...u16(UTF8), ...u16(0), ...u16(0), ...u16(0x21),
      ...u32(f.crc32), ...u32(f.size), ...u32(f.size), ...u16(name.length), ...u16(0), ...name,
    ]);
    const entry = { ...f, name, header, offset };
    offset += header.length + f.size;
    return entry;
  });
  const central = entries.map(e => new Uint8Array([
    ...u32(0x02014b50), ...u16(20), ...u16(20), ...u16(UTF8), ...u16(0), ...u16(0), ...u16(0x21),
    ...u32(e.crc32), ...u32(e.size), ...u32(e.size), ...u16(e.name.length), ...u16(0), ...u16(0),
    ...u16(0), ...u16(0), ...u32(0), ...u32(e.offset), ...e.name,
  ]));
  const centralSize = central.reduce((n, c) => n + c.length, 0);
  const end = new Uint8Array([
    ...u32(0x06054b50), ...u16(0), ...u16(0), ...u16(entries.length), ...u16(entries.length),
    ...u32(centralSize), ...u32(offset), ...u16(0),
  ]);
  return { entries, central, end, length: offset + centralSize + end.length, filename: `${folder} (${format.toUpperCase()}).zip` };
};

export const streamZip = (plan, getObject) => {
  const { readable, writable } = new FixedLengthStream(plan.length);
  (async () => {
    const writer = writable.getWriter();
    try {
      for (const e of plan.entries) {
        await writer.write(e.header);
        const obj = await getObject(e.key);
        if (!obj) throw new Error(`missing ${e.key}`);
        const reader = obj.body.getReader();
        for (;;) {
          const { done, value } = await reader.read();
          if (done) break;
          await writer.write(value);
        }
      }
      for (const c of plan.central) await writer.write(c);
      await writer.write(plan.end);
      await writer.close();
    } catch (err) {
      console.error('zip stream failed:', err.message);
      await writer.abort(err);
    }
  })();
  return readable;
};
