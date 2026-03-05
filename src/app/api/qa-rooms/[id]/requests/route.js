import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// PUT /api/qa-rooms/:id/requests - manage join requests
export async function PUT(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const { user_id, action } = await req.json();

    const db = getDb();
    const room = db.prepare('SELECT * FROM qa_rooms WHERE id = ? AND host_id = ?').get(id, user.id);
    if (!room) return NextResponse.json({ error: 'Not authorized' }, { status: 403 });

    if (action === 'accept') {
      db.prepare('UPDATE qa_requests SET status = ? WHERE room_id = ? AND user_id = ?').run('accepted', id, user_id);
    } else {
      db.prepare('DELETE FROM qa_requests WHERE room_id = ? AND user_id = ?').run(id, user_id);
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// GET /api/qa-rooms/:id/requests
export async function GET(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    const requests = db.prepare(`
      SELECT qr.*, u.name, u.avatar, u.role
      FROM qa_requests qr JOIN users u ON qr.user_id = u.id
      WHERE qr.room_id = ? AND qr.status = 'pending'
    `).all(id);

    return NextResponse.json(requests);
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
