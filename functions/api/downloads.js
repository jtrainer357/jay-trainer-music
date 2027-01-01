// GET /api/downloads?session_id=cs_... -> signed MP3 and WAV links for every release a paid order unlocked.
import { releasesForOrder, signLink, fileStats } from '../_lib/downloads.js';

const json = (body, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' },
  });

export async function onRequestGet({ request, env }) {
  const sessionId = new URL(request.url).searchParams.get('session_id') || '';
  if (!/^cs_(live|test)_[A-Za-z0-9]+$/.test(sessionId)) return json({ error: 'Missing order reference' }, 400);
  if (!env.STRIPE_SECRET_KEY || !env.DOWNLOAD_SIGNING_KEY) return json({ error: 'Downloads not configured' }, 500);

  const res = await fetch(`https://api.stripe.com/v1/checkout/sessions/${sessionId}`, {
    headers: { Authorization: `Bearer ${env.STRIPE_SECRET_KEY}` },
  });
  if (!res.ok) return json({ error: 'Order not found' }, 404);
  const session = await res.json();
  if (!['paid', 'no_payment_required'].includes(session.payment_status)) {
    return json({ status: 'pending', releases: [] });
  }

  const releases = await Promise.all(releasesForOrder(session.metadata?.formats).map(async r => ({
    slug: r.slug,
    title: r.title,
    artist: r.artist || 'Jay Trainer',
    year: r.year,
    cover: r.coverArt,
    ...fileStats(r.slug),
    mp3: await signLink({ secret: env.DOWNLOAD_SIGNING_KEY, slug: r.slug, format: 'mp3', sessionId }),
    wav: await signLink({ secret: env.DOWNLOAD_SIGNING_KEY, slug: r.slug, format: 'wav', sessionId }),
  })));
  const preferred = /:wav(,|$)/.test(session.metadata?.formats || '') ? 'wav' : 'mp3';
  const ships = Boolean(session.collected_information?.shipping_details || session.shipping_details);
  return json({ status: 'paid', preferred, ships, releases });
}

export function onRequest() {
  return json({ error: 'Method not allowed' }, 405);
}
