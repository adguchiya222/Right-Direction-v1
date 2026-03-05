import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';

export const dynamic = 'force-dynamic';

// GET /api/connections - list connections or search scholars
export async function GET(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { searchParams } = new URL(req.url);
    const status = searchParams.get('status');
    const search = searchParams.get('search');
    const role = searchParams.get('role');
    const city = searchParams.get('city');
    const state = searchParams.get('state');
    const country = searchParams.get('country');
    const tab = searchParams.get('tab'); // 'received', 'sent', 'suggestions'

    const db = getDb();

    if (tab === 'suggestions' || search || role) {
      // Scholar / user search
      let query = `SELECT id, name, avatar, role, bio, qualification, expertise_field, city, state, country FROM users WHERE id != ?`;
      const params = [user.id];

      if (role) { query += ` AND role = ?`; params.push(role); }
      if (city) { query += ` AND LOWER(city) LIKE ?`; params.push(`%${city.toLowerCase()}%`); }
      if (state) { query += ` AND LOWER(state) LIKE ?`; params.push(`%${state.toLowerCase()}%`); }
      if (country) { query += ` AND LOWER(country) LIKE ?`; params.push(`%${country.toLowerCase()}%`); }
      if (search) { query += ` AND (LOWER(name) LIKE ? OR LOWER(qualification) LIKE ? OR LOWER(expertise_field) LIKE ?)`; const s = `%${search.toLowerCase()}%`; params.push(s, s, s); }

      // Exclude already connected
      query += ` AND id NOT IN (SELECT CASE WHEN requester_id = ? THEN receiver_id ELSE requester_id END FROM connections WHERE (requester_id = ? OR receiver_id = ?) AND status IN ('accepted', 'pending'))`;
      params.push(user.id, user.id, user.id);

      query += ` ORDER BY role = 'scholar' DESC, name ASC LIMIT 50`;

      const users = db.prepare(query).all(...params);
      return NextResponse.json(users);
    }

    if (tab === 'received') {
      const requests = db.prepare(`
        SELECT u.id, u.name, u.avatar, u.role, u.bio, u.qualification, c.created_at as request_date
        FROM connections c JOIN users u ON c.requester_id = u.id
        WHERE c.receiver_id = ? AND c.status = 'pending'
        ORDER BY c.created_at DESC
      `).all(user.id);
      return NextResponse.json(requests);
    }

    if (tab === 'sent') {
      const requests = db.prepare(`
        SELECT u.id, u.name, u.avatar, u.role, u.bio, c.created_at as request_date
        FROM connections c JOIN users u ON c.receiver_id = u.id
        WHERE c.requester_id = ? AND c.status = 'pending'
        ORDER BY c.created_at DESC
      `).all(user.id);
      return NextResponse.json(requests);
    }

    // Default: accepted connections
    const connections = db.prepare(`
      SELECT u.id, u.name, u.avatar, u.role, u.bio, u.city, u.country
      FROM connections c
      JOIN users u ON CASE WHEN c.requester_id = ? THEN c.receiver_id ELSE c.requester_id END = u.id
      WHERE (c.requester_id = ? OR c.receiver_id = ?) AND c.status = 'accepted'
      ORDER BY u.name ASC
    `).all(user.id, user.id, user.id);

    return NextResponse.json(connections);
  } catch (e) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}

// POST /api/connections - send connection request
export async function POST(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const { receiver_id } = await req.json();
    if (!receiver_id) return NextResponse.json({ error: 'User ID required' }, { status: 400 });

    const db = getDb();
    const existing = db.prepare(
      'SELECT id FROM connections WHERE (requester_id = ? AND receiver_id = ?) OR (requester_id = ? AND receiver_id = ?)'
    ).get(user.id, receiver_id, receiver_id, user.id);

    if (existing) return NextResponse.json({ error: 'Connection already exists' }, { status: 400 });

    db.prepare('INSERT INTO connections (requester_id, receiver_id) VALUES (?, ?)').run(user.id, receiver_id);

    // Notify
    const notifResult = db.prepare('INSERT INTO notifications (user_id, from_user_id, type, reference_id) VALUES (?, ?, ?, ?)')
      .run(receiver_id, user.id, 'connection_request', user.id);

    // Emit real-time notification via Socket.IO
    const io = globalThis.__socketIO;
    if (io) {
      const notif = db.prepare(`
        SELECT n.*, u.name as from_name, u.avatar as from_avatar
        FROM notifications n JOIN users u ON n.from_user_id = u.id WHERE n.id = ?
      `).get(notifResult.lastInsertRowid);
      if (notif) io.to(`user_${receiver_id}`).emit('notification', notif);
    }

    return NextResponse.json({ success: true }, { status: 201 });
  } catch {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
