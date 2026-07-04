import { NextRequest, NextResponse } from 'next/server';

export async function GET(req: NextRequest) {
  const camId = req.nextUrl.searchParams.get('camId');
  if (!camId) {
    return NextResponse.json({ error: 'camId required' }, { status: 400 });
  }

  const upstreamUrl = `https://cctv.austinmobility.io/image/${encodeURIComponent(camId)}.jpg`;

  try {
    const res = await fetch(upstreamUrl, {
      cache: 'no-store',
      // Deliberately no Referer/Origin forwarded — this request comes from our
      // server, not a browser, which is what avoids the hotlink block that
      // breaks this image when a browser <img> tag requests it directly.
      headers: { 'User-Agent': 'omni-console-image-proxy/1.0' },
    });

    if (!res.ok) {
      return NextResponse.json({ error: `upstream ${res.status}` }, { status: 502 });
    }

    const buf = await res.arrayBuffer();
    return new NextResponse(buf, {
      status: 200,
      headers: {
        'Content-Type': res.headers.get('content-type') || 'image/jpeg',
        'Cache-Control': 'no-store, max-age=0',
      },
    });
  } catch (err) {
    return NextResponse.json({ error: (err as Error).message }, { status: 502 });
  }
}
