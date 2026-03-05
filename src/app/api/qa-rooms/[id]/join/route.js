import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// POST /api/qa-rooms/:id/join
export async function POST(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const room = db.prepare('SELECT * FROM qa_rooms WHERE id = ?').get(id);
    if (!room) return NextResponse.json({ error: 'Room not found' }, { status: 404 });

    const existing = db.prepare('SELECT * FROM qa_requests WHERE room_id = ? AND user_id = ?').get(id, user.id);
    if (existing) return NextResponse.json({ error: 'Already requested' }, { status: 400 });

    const status = room.join_mode === 'open' ? 'accepted' : 'pending';
    db.prepare('INSERT INTO qa_requests (room_id, user_id, status) VALUES (?, ?, ?)').run(id, user.id, status);

    if (status === 'pending') {
      db.prepare('INSERT INTO notifications (user_id, from_user_id, type, reference_id) VALUES (?, ?, ?, ?)')
        .run(room.host_id, user.id, 'qa_join_request', id);
    }

    return NextResponse.json({ status }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
