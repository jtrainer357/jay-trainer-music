// Checks the checkout + webhook functions with Stripe and Resend mocked (nothing is charged or sent).
// Run: node scripts/test-checkout.mjs
import assert from 'node:assert/strict';
import { onRequestPost as checkout } from '../functions/api/create-checkout-session.js';
import { onRequestPost as webhook } from '../functions/api/stripe-webhook.js';

const calls = [];
globalThis.fetch = async (url, init = {}) => {
  calls.push({ url, init });
  if (url.includes('/checkout/sessions/') && url.includes('line_items')) {
    return Response.json({ data: [{ description: 'Poster', quantity: 2, amount_total: 2998, currency: 'usd' }] });
  }
  if (url.includes('checkout/sessions')) return Response.json({ url: 'https://checkout.stripe.com/c/pay/cs_test_x' });
  return Response.json({ id: 'email_1' });
};

// Checkout: clamps quantity, a download is always 1, cancel returns to the page with the cart open.
const post = (body) => new Request('https://x/api/create-checkout-session', { method: 'POST', body: JSON.stringify(body) });
let res = await checkout({
  env: { STRIPE_SECRET_KEY: 'sk_test' },
  request: post({
    returnPath: '/music/the-waking-hours/',
    items: [
      { priceId: 'price_1TbO6UEOkdyXiRRF5ltDX7zV', quantity: 500, type: 'physical' },
      { priceId: 'price_1TbO6UEOkdyXiRRFJ6W28sZQ', quantity: 3, type: 'music', format: 'wav' },
    ],
  }),
});
assert.equal(res.status, 200);
let params = new URLSearchParams(calls.at(-1).init.body);
assert.equal(params.get('line_items[0][quantity]'), '10');
assert.equal(params.get('line_items[1][quantity]'), '1');
assert.equal(params.get('cancel_url'), 'https://jaytrainermusic.com/music/the-waking-hours/?cart=open');
assert.equal(params.get('shipping_address_collection[allowed_countries][0]'), 'US');

res = await checkout({ env: { STRIPE_SECRET_KEY: 'sk_test' }, request: post({ returnPath: '//evil.com', items: [{ priceId: 'price_1TbO6UEOkdyXiRRF5ltDX7zV', quantity: 0 }] }) });
params = new URLSearchParams(calls.at(-1).init.body);
assert.equal(params.get('cancel_url'), 'https://jaytrainermusic.com/music/?cart=open');
assert.equal(params.get('line_items[0][quantity]'), '1');
assert.equal((await checkout({ env: { STRIPE_SECRET_KEY: 'sk_test' }, request: post({ items: [] }) })).status, 400);

// The discography is a download: one per order, whatever the cart says, and no shipping.
await checkout({ env: { STRIPE_SECRET_KEY: 'sk_test' }, request: post({ items: [{ priceId: 'price_1TbO6VEOkdyXiRRFQIt1Naie', quantity: 4, type: 'digital' }] }) });
params = new URLSearchParams(calls.at(-1).init.body);
assert.equal(params.get('line_items[0][quantity]'), '1');
assert.equal(params.get('shipping_address_collection[allowed_countries][0]'), null);

// Webhook: valid signature passes and the email carries the address from collected_information.
const secret = 'whsec_test';
const sign = async (body, t) => {
  const key = await crypto.subtle.importKey('raw', new TextEncoder().encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']);
  const mac = await crypto.subtle.sign('HMAC', key, new TextEncoder().encode(`${t}.${body}`));
  return `t=${t},v1=${[...new Uint8Array(mac)].map(b => b.toString(16).padStart(2, '0')).join('')}`;
};
const event = JSON.stringify({
  type: 'checkout.session.completed',
  data: { object: { id: 'cs_1', amount_total: 2998, currency: 'usd', customer_details: { email: 'buyer@example.com' },
    collected_information: { shipping_details: { name: 'Pat Buyer', address: { line1: '1 Main St', city: 'Pittsburgh', state: 'PA', postal_code: '15222', country: 'US' } } } } },
});
const hook = (sig) => new Request('https://x/api/stripe-webhook', { method: 'POST', body: event, headers: { 'stripe-signature': sig } });
const env = { STRIPE_SECRET_KEY: 'sk_test', STRIPE_WEBHOOK_SECRET: secret, RESEND_API_KEY: 're_test' };
const now = Math.floor(Date.now() / 1000);
res = await webhook({ env, request: hook(await sign(event, now)) });
assert.equal(res.status, 200);
const email = JSON.parse(calls.find(c => c.url.includes('resend')).init.body);
assert.match(email.text, /1 Main St/);
assert.match(email.text, /Pat Buyer/);

// Stale (replayed) and forged signatures are rejected.
assert.equal((await webhook({ env, request: hook(await sign(event, now - 3600)) })).status, 400);
assert.equal((await webhook({ env, request: hook(`t=${now},v1=deadbeef`) })).status, 400);

console.log('test-checkout passed');
