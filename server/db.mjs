// Accès PostgreSQL. Production : pilote `pg` (Neon). Tests locaux : pilote psql (PSQL_TEST=1), même interface.
// Chaque requête utilisateur s'exécute dans une transaction en rôle `asas_app` avec app.user_id → les règles RLS s'appliquent.
import { spawn } from 'node:child_process';
import { randomBytes } from 'node:crypto';

let driver;

/* ---------------- Pilote pg (production) ---------------- */
async function pgDriver() {
  const { default: pg } = await import('pg');
  const pool = new pg.Pool({ connectionString: process.env.DATABASE_URL, max: 8, idleTimeoutMillis: 30000, ssl: process.env.DATABASE_URL?.includes('localhost') ? false : { rejectUnauthorized: true } });
  return {
    async tx(fn) {
      const c = await pool.connect();
      try {
        await c.query('begin');
        const r = await fn(async (text, params = []) => (await c.query(text, params)).rows, (text) => c.query(text));
        await c.query('commit'); return r;
      } catch (e) { try { await c.query('rollback'); } catch {} throw e; } finally { c.release(); }
    },
  };
}

/* ---------------- Pilote psql (tests sans dépendance) ---------------- */
function lit(v) {
  if (v === null || v === undefined) return 'NULL';
  if (typeof v === 'number') return Number.isFinite(v) ? String(v) : 'NULL';
  if (typeof v === 'boolean') return v ? 'true' : 'false';
  if (Buffer.isBuffer(v)) return `'\\x${v.toString('hex')}'::bytea`;
  const tag = '$q' + randomBytes(4).toString('hex') + '$';
  if (Array.isArray(v)) return tag + '{' + v.map((x) => '"' + String(x).replace(/["\\]/g, '\\$&') + '"').join(',') + '}' + tag;
  if (typeof v === 'object') return tag + JSON.stringify(v) + tag;
  return tag + String(v) + tag;
}
function psqlDriver() {
  const args = ['-h', process.env.PGHOST || '/tmp/pg', '-p', process.env.PGPORT || '5433', '-U', 'postgres', '-d', process.env.PGDATABASE || 'asas', '-At', '-q', '-v', 'ON_ERROR_STOP=0'];
  return {
    async tx(fn) {
      const p = spawn('psql', args); let out = '', err = '';
      p.stdout.on('data', (d) => (out += d)); p.stderr.on('data', (d) => (err += d));
      const run = (sql) => new Promise((resolve, reject) => {
        const mark = '__END_' + randomBytes(4).toString('hex');
        out = ''; err = '';
        p.stdin.write(sql + ';\n\\echo ' + mark + '\n');
        const t = setInterval(() => { if (out.includes(mark)) { clearInterval(t); if (err.trim()) reject(new Error(err.trim().replace(/^psql:[^:]*:\d+: /, ''))); else resolve(out.slice(0, out.indexOf(mark)).trim()); } }, 2);
      });
      const q = async (text, params = []) => {
        const sql = text.replace(/\$(\d+)/g, (m, i) => lit(params[i - 1]));
        const r = await run(`with __r as (${sql}) select coalesce(json_agg(__r), '[]') from __r`);
        return JSON.parse(r || '[]');
      };
      const exec = (sql) => run(sql);
      try { await run('begin'); const r = await fn(q, exec); await run('commit'); return r; }
      catch (e) { try { await run('rollback'); } catch {} throw e; }
      finally { p.stdin.end(); }
    },
  };
}

async function getDriver() { return (driver ||= process.env.PSQL_TEST ? psqlDriver() : await pgDriver()); }

// Transaction au nom d'un utilisateur (ou d'un visiteur si userId = null), RLS actives.
// `sys(text, params)` exécute une requête système (notifications, e-mails) en sortant temporairement du rôle applicatif.
export async function asUser(userId, fn) {
  const d = await getDriver();
  return d.tx(async (q, exec) => {
    await q("select set_config('app.user_id', $1, true) as v", [userId || '']);
    await exec('set local role asas_app');
    const sys = async (text, params) => { await exec('reset role'); try { return await q(text, params); } finally { await exec('set local role asas_app'); } };
    return fn(q, sys);
  });
}
// Transaction système (authentification, sessions) — jamais exposée directement aux requêtes HTTP.
export async function asSystem(fn) { const d = await getDriver(); return d.tx((q) => fn(q)); }
