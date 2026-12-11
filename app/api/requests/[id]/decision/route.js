import { ensureSchema, withClient } from '../../../../../lib/db';

export const runtime = 'nodejs';

export async function POST(request, context) {
  try {
    await ensureSchema();
    const { id } = await context.params;
    const { decision, staffName } = await request.json();
    const decidedBy = typeof staffName === 'string' && staffName.trim() ? staffName.trim().slice(0, 80) : null;
    if (!decidedBy) return Response.json({ error: 'Enter your staff name first.' }, { status: 400 });
    if (!['confirm','reject'].includes(decision)) return Response.json({ error: 'Choose confirm or reject.' }, { status: 400 });
    const result = await withClient(async client => {
      await client.query('BEGIN');
      try {
        const found = await client.query('SELECT * FROM requests WHERE id=$1 FOR UPDATE', [id]);
        if (!found.rowCount) { await client.query('ROLLBACK'); return { error: 'Request not found.', status: 404 }; }
        const row = found.rows[0];
        if (row.status !== 'Pending') { await client.query('ROLLBACK'); return { error: 'This request has already been decided.', status: 409 }; }
        if (decision === 'reject') {
          const updated = await client.query("UPDATE requests SET status='Rejected', decided_at=NOW(), decided_by=$2 WHERE id=$1 RETURNING *", [id, decidedBy]);
          await client.query('COMMIT'); return { row: updated.rows[0] };
        }
        if (row.urgency === 'Emergency') { await client.query('ROLLBACK'); return { error: 'Emergency requests cannot be booked. Follow the emergency instruction.', status: 409 }; }
        if (!row.suggested_slot_id) { await client.query('ROLLBACK'); return { error: 'No suitable slot is available. Escalate this request to staff.', status: 409 }; }
        await client.query('INSERT INTO bookings(request_id,slot_id) VALUES($1,$2)', [row.id, row.suggested_slot_id]);
        const updated = await client.query("UPDATE requests SET status='Booked', decided_at=NOW(), decided_by=$2 WHERE id=$1 RETURNING *", [id, decidedBy]);
        await client.query('COMMIT'); return { row: updated.rows[0] };
      } catch (error) { await client.query('ROLLBACK'); if (error.code === '23505') return { error: 'That slot was just booked by another request. Refresh and choose another slot.', status: 409 }; throw error; }
    });
    if (result.error) return Response.json({ error: result.error }, { status: result.status });
    return Response.json(result.row);
  } catch (error) { return Response.json({ error: error.message || 'Could not update request.' }, { status: 500 }); }
}
