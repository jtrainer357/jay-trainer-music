// Checks paid-download delivery with Stripe and R2 mocked: order gating, signed links, and a valid zip.
// Run after scripts/build-downloads.py: node scripts/test-downloads.mjs
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

globalThis.FixedLengthStream ??= class { constructor() { return new TransformStream(); } }; // Workers-only API
const { onRequestGet: downloads } = await import('../functions/api/downloads.js');
const { onRequestGet: download } = await import('../functions/api/download.js');
const { releasesForOrder, FULL_DISCOGRAPHY_PRICE_ID } = await import('../functions/_lib/downloads.js');

const LIFELINE = 'price_1TbO6SEOkdyXiRRFsyady6W5';
let session = {};
globalThis.fetch = async () => Response.json(session);
const env = {
  STRIPE_SECRET_KEY: 'sk_test',
  DOWNLOAD_SIGNING_KEY: 'test-key',
  DOWNLOADS: { get: async key => ({ body: new Blob([readFileSync(join('exports/downloads', key))]).stream() }) },
};
const list = id => downloads({ env, request: new Request(`https://x/api/downloads?session_id=${id}`) });

// Order mapping: a single, the discography unlocks everything, merch unlocks nothing.
assert.deepEqual(releasesForOrder(`${LIFELINE}:wav`).map(r => r.slug), ['lifeline']);
assert.equal(releasesForOrder(`${FULL_DISCOGRAPHY_PRICE_ID}:mp3`).length, 8);
assert.equal(releasesForOrder('price_1TbO6UEOkdyXiRRF5ltDX7zV:').length, 0);

// Unpaid orders and junk ids get no links.
assert.equal((await list('nope')).status, 400);
session = { payment_status: 'unpaid', metadata: { formats: `${LIFELINE}:wav` } };
assert.equal((await (await list('cs_test_a1')).json()).status, 'pending');

// Paid: one release, MP3 and WAV links.
session = { payment_status: 'paid', metadata: { formats: `${LIFELINE}:wav` } };
const data = await (await list('cs_test_a1')).json();
assert.equal(data.releases.length, 1);
assert.equal(data.preferred, 'wav'); // the toggle starts on the format picked at checkout
assert.deepEqual([data.releases[0].tracks, data.ships], [1, false]);
assert.ok(data.releases[0].size.wav > data.releases[0].size.mp3);
const { mp3, wav } = data.releases[0];
assert.match(wav, /f=wav/);

// A tampered link is refused; the real one streams a zip that unzip accepts (CRCs and sizes checked).
const tampered = mp3.replace('r=lifeline', 'r=the-waking-hours');
assert.equal((await download({ env, request: new Request(`https://x${tampered}`) })).status, 403);
const res = await download({ env, request: new Request(`https://x${mp3}`) });
assert.equal(res.status, 200);
assert.match(res.headers.get('Content-Disposition'), /Jay Trainer - Lifeline \(MP3\)\.zip/);
const bytes = Buffer.from(await res.arrayBuffer());
assert.equal(bytes.length, Number(res.headers.get('Content-Length')));
const zip = join(tmpdir(), 'test-downloads.zip');
writeFileSync(zip, bytes);
const listing = execFileSync('unzip', ['-t', zip]).toString();
assert.match(listing, /No errors detected/);
assert.match(listing, /Jay Trainer - Lifeline\/Jay Trainer - Lifeline\.mp3/);

console.log('test-downloads passed');
