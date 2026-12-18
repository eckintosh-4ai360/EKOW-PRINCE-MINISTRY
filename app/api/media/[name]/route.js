import { db } from '@/lib/db';

const publicMedia = new Set(['logo', 'community', 'hero']);

export async function GET(request, { params }) {
  const { name } = await params;
  if (!publicMedia.has(name)) return new Response('Not found', { status: 404 });

  try {
    const result = await db().query(
      'SELECT content_type, data, sha256 FROM site_media WHERE name = $1',
      [name]
    );
    if (!result.rowCount) return new Response('Not found', { status: 404 });
    const media = result.rows[0];
    const etag = `"${media.sha256}"`;
    const headers = {
      'Content-Type': media.content_type,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': 'public, max-age=300, s-maxage=3600, stale-while-revalidate=86400',
      ETag: etag,
    };
    if (request.headers.get('if-none-match') === etag)
      return new Response(null, { status: 304, headers });
    return new Response(media.data, { headers });
  } catch (error) {
    console.error('Unable to retrieve public site media:', error.message);
    return new Response('Image temporarily unavailable', {
      status: 503,
      headers: { 'Cache-Control': 'no-store' },
    });
  }
}
