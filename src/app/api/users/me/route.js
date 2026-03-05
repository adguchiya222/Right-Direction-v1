import { getDb } from '@/lib/db';
import { getAuthUser } from '@/lib/auth';
import { NextResponse } from 'next/server';
import { writeFileSync, mkdirSync, existsSync } from 'fs';
import { join } from 'path';

// PUT /api/users/me - update profile
export async function PUT(req) {
  try {
    const user = getAuthUser(req);
    if (!user) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });

    const contentType = req.headers.get('content-type') || '';
    const db = getDb();

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      const updates = {};
      const fields = ['name', 'bio', 'qualification', 'expertise_field', 'description', 'city', 'state', 'country', 'language', 'is_profile_locked'];

      for (const f of fields) {
        const val = formData.get(f);
        if (val !== null) updates[f] = f === 'is_profile_locked' ? (val === 'true' ? 1 : 0) : val;
      }

      // Handle avatar
      const avatar = formData.get('avatar');
      if (avatar && avatar.size > 0) {
        const dir = join(process.cwd(), 'data', 'uploads', 'avatars');
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
        const ext = avatar.name.split('.').pop();
        const filename = `${user.id}-${Date.now()}.${ext}`;
        const bytes = await avatar.arrayBuffer();
        writeFileSync(join(dir, filename), Buffer.from(bytes));
        updates.avatar = `avatars/${filename}`;
      }

      // Handle cover photo
      const cover = formData.get('cover_photo');
      if (cover && cover.size > 0) {
        const dir = join(process.cwd(), 'data', 'uploads', 'covers');
        if (!existsSync(dir)) mkdirSync(dir, { recursive: true });
        const ext = cover.name.split('.').pop();
        const filename = `${user.id}-${Date.now()}.${ext}`;
        const bytes = await cover.arrayBuffer();
        writeFileSync(join(dir, filename), Buffer.from(bytes));
        updates.cover_photo = `covers/${filename}`;
      }

      if (Object.keys(updates).length > 0) {
        const setParts = Object.keys(updates).map(k => `${k} = ?`).join(', ');
        const values = Object.values(updates);
        db.prepare(`UPDATE users SET ${setParts} WHERE id = ?`).run(...values, user.id);
      }
    } else {
      const body = await req.json();
      const allowed = ['name', 'bio', 'qualification', 'expertise_field', 'description', 'city', 'state', 'country', 'language', 'is_profile_locked'];
      const updates = {};
      for (const k of allowed) {
        if (body[k] !== undefined) updates[k] = k === 'is_profile_locked' ? (body[k] ? 1 : 0) : body[k];
      }

      if (Object.keys(updates).length > 0) {
        const setParts = Object.keys(updates).map(k => `${k} = ?`).join(', ');
        const values = Object.values(updates);
        db.prepare(`UPDATE users SET ${setParts} WHERE id = ?`).run(...values, user.id);
      }
    }

    const updated = db.prepare(
      'SELECT id, name, email, role, avatar, cover_photo, bio, qualification, expertise_field, description, city, state, country, language, is_profile_locked, created_at FROM users WHERE id = ?'
    ).get(user.id);

    return NextResponse.json(updated);
  } catch (e) {
    return NextResponse.json({ error: 'Server error' }, { status: 500 });
  }
}
