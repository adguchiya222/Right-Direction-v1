import { getDb } from '@/lib/db';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

export async function GET() {
  try {
    const db = getDb();
    const item = db.prepare('SELECT * FROM islamic_content ORDER BY RANDOM() LIMIT 1').get();
    if (!item) return NextResponse.json({ error: 'No content' }, { status: 404 });
    return NextResponse.json(item);
  } catch (e) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
