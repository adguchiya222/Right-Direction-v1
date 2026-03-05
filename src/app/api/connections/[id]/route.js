import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

// PUT /api/connections/:id - accept/reject
export async function PUT(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params; // other user id
    const { action } = await req.json(); // 'accept' or 'reject'

    const db = getDb();

    if (action === 'accept') {
      db.prepare(
        'UPDATE connections SET status = ? WHERE requester_id = ? AND receiver_id = ? AND status = ?'
      ).run('accepted', id, user.id, 'pending');
      // Notify requester
      const notifResult = db.prepare('INSERT INTO notifications (user_id, from_user_id, type, reference_id) VALUES (?, ?, ?, ?)')
        .run(id, user.id, 'connection_accepted', user.id);

      // Emit real-time notification
      const io = globalThis.__socketIO;
      if (io) {
        const notif = db.prepare(`
          SELECT n.*, u.name as from_name, u.avatar as from_avatar
          FROM notifications n JOIN users u ON n.from_user_id = u.id WHERE n.id = ?
        `).get(notifResult.lastInsertRowid);
        if (notif) io.to(`user_${id}`).emit('notification', notif);
      }
    } else {
      db.prepare(
        'DELETE FROM connections WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)'
      ).run(id, user.id, user.id, id);
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// DELETE /api/connections/:id - remove connection
export async function DELETE(req, { params }) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { id } = await params;
    const db = getDb();
    db.prepare(
      'DELETE FROM connections WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)'
    ).run(id, user.id, user.id, id);

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
