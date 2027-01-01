// GET /api/download?r=slug&f=mp3|wav&s=cs_...&e=exp&sig=... -> the release as a zip, streamed from private R2.
import { verifyLink, zipPlan, streamZip } from '../_lib/downloads.js';

export async function onRequestGet({ request, env }) {
  if (!env.DOWNLOAD_SIGNING_KEY || !env.DOWNLOADS) return new Response('Downloads not configured', { status: 500 });
  const link = await verifyLink({ secret: env.DOWNLOAD_SIGNING_KEY, params: new URL(request.url).searchParams });
  if (!link) {
    return new Response('This download link has expired. Open your download page again for a fresh one.', {
      status: 403,
      headers: { 'Content-Type': 'text/plain; charset=utf-8' },
    });
  }
  const plan = zipPlan(link.slug, link.format);
  console.log('download', link.slug, link.format, link.sessionId);
  return new Response(streamZip(plan, key => env.DOWNLOADS.get(key)), {
    headers: {
      'Content-Type': 'application/zip',
      'Content-Length': String(plan.length),
      'Content-Disposition': `attachment; filename="${plan.filename.replace(/"/g, '')}"; filename*=UTF-8''${encodeURIComponent(plan.filename)}`,
      'Cache-Control': 'private, no-store',
    },
  });
}

export function onRequest() {
  return new Response('Method not allowed', { status: 405 });
}
