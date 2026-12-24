import pg from 'pg';
import bcrypt from 'bcrypt';
import { randomBytes } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

// Offline operator only. Uses explicit libpq-style PG* settings, not the application's .env.
const [mode, emailArg] = process.argv.slice(2);
const email = emailArg?.trim().toLowerCase();
if (!['bootstrap','recover'].includes(mode) || !email || email.length > 150 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !stdin.isTTY || !stdout.isTTY) {
  throw new Error('Run interactively: node scripts/admin-maintenance.js bootstrap|recover admin@example.com');
}
for (const key of ['PGHOST','PGPORT','PGUSER','PGDATABASE']) if (!process.env[key]) throw new Error(`Explicit ${key} required`);
if (!/^[A-Za-z0-9_]+$/.test(process.env.PGDATABASE)) throw new Error('Use a simple database name');
if (!['127.0.0.1','localhost','::1'].includes(process.env.PGHOST)) throw new Error('This offline tool requires a local PostgreSQL connection');
const rl = createInterface({input:stdin,output:stdout});
try {
  const expected = `${mode} ${process.env.PGDATABASE} ${email}`;
  if (await rl.question(`Type ${expected} to continue: `) !== expected) throw new Error('Cancelled');
} finally { rl.close(); }
const temp = randomBytes(32).toString('base64url');
const hash = await bcrypt.hash(temp,12);
const pool = new pg.Pool({max:1,connectionTimeoutMillis:5000,statement_timeout:10000,ssl:false});
let db;
try {
  db = await pool.connect();
  await db.query('BEGIN');
  await db.query('LOCK TABLE users IN SHARE ROW EXCLUSIVE MODE');
  if (mode === 'bootstrap') {
    const {rowCount} = await db.query("SELECT id FROM users WHERE role='admin' LIMIT 1");
    if (rowCount) throw new Error('An administrator already exists; use recover only if authorized');
    await db.query(`INSERT INTO users(full_name,email,password_hash,role,password_change_required,temporary_password_expires_at)
      VALUES('Nivaasa Administrator',$1,$2,'admin',TRUE,statement_timestamp()+interval '24 hours')`,[email,hash]);
  } else {
    const result=await db.query(`UPDATE users SET password_hash=$2,password_change_required=TRUE,
      temporary_password_expires_at=statement_timestamp()+interval '24 hours'
      WHERE email=$1 AND role='admin' AND is_active`,[email,hash]);
    if(result.rowCount!==1) throw new Error('No matching active administrator; no changes committed');
  }
  await db.query('COMMIT');
  // Deliberately no plaintext file, no API and no log piping. Use a private operator terminal.
  console.log(`Temporary credential for ${email} (expires in 24 hours): ${temp}`);
  console.log('Sign in and change it immediately. Clear terminal scrollback. Record the offline operation without its credential.');
} catch(error) {
  if(db) await db.query('ROLLBACK').catch(()=>{});
  console.error('Administrator operation failed:',error.code || error.message);
  process.exitCode=1;
} finally { if(db) db.release(); await pool.end(); }
