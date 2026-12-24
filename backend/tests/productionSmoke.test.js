import test from 'node:test';
import assert from 'node:assert/strict';
import { once } from 'node:events';
import { randomUUID } from 'node:crypto';

// This test intentionally creates a disposable client account. Never enable it on shared or real databases.
if (process.env.NIVAASA_CI_DISPOSABLE !== '1' || process.env.DB_NAME !== 'nivaasa_dreams_test' || process.env.NODE_ENV !== 'production' || process.env.DB_USER !== 'nivaasa_runtime_ci' || process.env.DB_HOST !== '127.0.0.1') throw new Error('Only run on the disposable CI database with the dedicated runtime CI role');
const { env } = await import('../config/env.js');
const { default: pool } = await import('../config/db.js');
const { default: app } = await import('../app.js');
const { checkSchema } = await import('../config/schemaCheck.js');

test('production transport, runtime grants, health, cookies and audit insertion', async () => {
  const server = app.listen(0,'127.0.0.1');
  try {
    await once(server,'listening');
    await checkSchema(pool);
    const {rows:[priv]} = await pool.query(`SELECT
      has_table_privilege(current_user,'activity_logs','INSERT') AS can_audit,
      has_table_privilege(current_user,'activity_logs','DELETE') AS can_delete_audit,
      has_table_privilege(current_user,'users','DELETE') AS can_delete_users,
      has_schema_privilege(current_user,'public','CREATE') AS can_create_schema_objects`);
    assert.deepEqual(priv,{can_audit:true,can_delete_audit:false,can_delete_users:false,can_create_schema_objects:false});
    const base=`http://127.0.0.1:${server.address().port}`;
    const headers={'X-Forwarded-Proto':'https','X-Forwarded-For':'192.0.2.10',Origin:env.origins[0]};
    assert.equal((await fetch(base+'/api/health')).status,400);
    for (const path of ['/api/health','/api/ready','/api/services']) assert.equal((await fetch(base+path,{headers})).status,200);
    const r=await fetch(base+'/api/auth/register',{method:'POST',headers:{...headers,'Content-Type':'application/json'},body:JSON.stringify({full_name:'Disposable CI client',email:`ndtest+prod-${randomUUID()}@gmail.com`,password:'CI-only-long-password-123!'})});
    const b=await r.json(); assert.equal(r.status,201,JSON.stringify(b));
    const cookie=r.headers.get('set-cookie'); assert.match(cookie,/__Host-nivaasa_session=/);assert.match(cookie,/Secure/i);assert.match(cookie,/HttpOnly/i);
    const {rows}=await pool.query("SELECT id FROM activity_logs WHERE entity_type='users' AND entity_id=$1 AND action='created'",[b.data.user.id]);
    assert.equal(rows.length,1);
  } finally {
    await new Promise(resolve=>server.close(resolve));
    await pool.end();
  }
});
