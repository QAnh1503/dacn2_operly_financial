// Run from backend after verifying the Docker container, volume and published port.
import fs from 'node:fs';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import pg from 'pg';

const target = {
  host: '127.0.0.1', port: 55432, database: 'roms_phase2b_test_20261215_131643_38b348',
  username: 'roms_test_app_20261215_131643_38b348', database_oid: '16389',
  cluster: 'roms_isolated_20261215_131643_38b348', system_identifier: '7719519442926030882',
  version: '16.15', server_port: 5432, address: '172.21.0.2/32', superuser: false,
};
const proposed = '20261218120000_batch95_serving_bill_closure_permissions';
const approvedHash = '8f407960d55b2156bede514d894ab9f395a7d5f71a078799a3b2276db4689d00';
// A pinned file for review. This script never deploys migrations.
const issueA = '20261218130000_issue_a_manager_waiter_assignments';
const issueAHash = 'bb3db857a529ad144105b6d35feee305a2aacdb011464931b25f529db679e2cc';
const assignmentCodes = ['WAITER_ASSIGNMENT_VIEW', 'WAITER_ASSIGNMENT_MANAGE'];
const sha = data => createHash('sha256').update(data).digest('hex');

export function check(condition, message) {
  if (!condition) throw new Error(message);
}

export function isolatedUrl() {
  const dir = path.join(process.env.LOCALAPPDATA, 'Temp', 'ROMS_Isolated_Test_20261215_131643_38b348');
  const read = file => JSON.parse(fs.readFileSync(path.join(dir, file), 'utf8').replace(/^\uFEFF/, ''));
  const expected = read('expected-identity.json');
  for (const [key, value] of Object.entries(target)) {
    if (key !== 'superuser') check(expected[key] === value, 'Unexpected saved ' + key);
  }
  for (const k of Object.keys(process.env)) {
    if (/^(PG|DOTENV_CONFIG_|DATABASE_URL$|DIRECT_URL$)/.test(k)) delete process.env[k];
  }
  const url = new URL('postgresql://' + target.host + ':' + target.port + '/' + target.database);
  url.username = target.username;
  url.password = read('test-credential.json').password;
  check(url.password.length > 0, 'Missing isolated credential');
  url.searchParams.set('options', '-c default_transaction_read_only=on -c statement_timeout=15000');
  return url.href;
}

export const identitySql = `SELECT current_database() AS database, current_user AS username,
  current_setting('server_version') AS version, current_setting('cluster_name') AS cluster,
  inet_server_addr()::text AS address, inet_server_port() AS server_port,
  (SELECT oid::text FROM pg_database WHERE datname=current_database()) AS database_oid,
  (SELECT system_identifier::text FROM pg_control_system()) AS system_identifier,
  (SELECT rolsuper FROM pg_roles WHERE rolname=current_user) AS superuser,
  current_setting('transaction_read_only') AS read_only`;

export function verifyIdentity(identity) {
  for (const [key, value] of Object.entries(target)) {
    if (key !== 'host' && key !== 'port') check(identity[key] === value, 'Unexpected live ' + key);
  }
  check(identity.read_only === 'on', 'Read-only session required');
}

// Use the driver's queue so ParseComplete is received by an active query.
// This submission emits Parse and Sync only. No Bind or Execute is sent.
class ParseOnly extends pg.Query {
  submit(wire) {
    wire.parse({ text: this.text });
    wire.sync();
  }
}

async function parseStatement(client, text) {
  await new Promise((resolve, reject) => {
    const request = new ParseOnly({ text });
    request.once('error', reject);
    request.once('end', resolve);
    client.query(request);
  });
}

export async function preflight(applied = true, issueAApplied = false) {
  check(!issueAApplied || applied, 'Invalid checkpoint');
  const client = new pg.Client({ connectionString: isolatedUrl(), connectionTimeoutMillis: 5000 });
  const query = async sql => (await client.query(sql)).rows;
  try {
    await client.connect();
    await query('BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY');
    const [identity] = await query(identitySql);
    verifyIdentity(identity);
    const history = await query(`SELECT migration_name AS name, checksum,
      finished_at IS NOT NULL AND rolled_back_at IS NULL AS finished
      FROM "_prisma_migrations" ORDER BY migration_name`);
    const directory = 'prisma/migrations';
    const local = fs.readdirSync(directory, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => d.name).sort();
    const contents = name => fs.readFileSync(path.join(directory, name, 'migration.sql'));
    check(local.length === 12 && local[10] === proposed && local[11] === issueA &&
      history.length === (issueAApplied ? 12 : applied ? 11 : 10), 'Migration inventory changed');
    check(sha(contents(issueA)) === issueAHash, 'Unexpected Issue A SQL checksum');
    for (const [i, row] of history.entries()) {
      check(row.finished && row.name === local[i] && sha(contents(row.name)) === row.checksum, 'History or checksum changed');
    }
    const sql = contents(proposed);
    check(sha(sql) === approvedHash, 'Unapproved migration file');
    const permissions = await query('SELECT code FROM permissions ORDER BY code');
    const roles = await query(`SELECT r.name::text AS role, array_agg(p.code ORDER BY p.code) AS codes
      FROM roles r JOIN role_permissions rp ON rp.role_id=r.id JOIN permissions p ON p.id=rp.permission_id
      GROUP BY r.name ORDER BY r.name`);
    const expected = { ADMIN:40, MANAGER:issueAApplied ? 36 : 34, CASHIER:applied ? 13 : 12, CHEF:11, WAITER:applied ? 13 : 12, CUSTOMER:6 };
    check(permissions.length === (applied ? 50 : 49) && permissions.some(p => p.code === 'BILL_CLOSE') &&
      permissions.some(p => p.code === 'ORDER_SERVE') === applied, 'Permission definitions changed');
    check(roles.length === 6 && roles.every(r => expected[r.role] === r.codes.length &&
      r.codes.includes('BILL_CLOSE') === (applied && r.role === 'CASHIER') &&
      r.codes.includes('ORDER_SERVE') === (applied && r.role === 'WAITER')), 'Grants changed');
    const report = fs.readFileSync('../docs/roms-phase1-final-acceptance-report.md', 'utf8');
    const baseline = JSON.parse(report.split('```json')[1].split('```')[0]).database.grants;
    const definitions = new Set([...Object.values(baseline).flat(), ...assignmentCodes,
      'RESERVATION_CANCEL_OWN', 'PAYMENT_VERIFY_TRANSFER']);
    if (!applied) {
      definitions.delete('ORDER_SERVE');
      baseline.WAITER = baseline.WAITER.filter(code => code !== 'ORDER_SERVE');
      baseline.CASHIER = baseline.CASHIER.filter(code => code !== 'BILL_CLOSE');
    }
    if (issueAApplied) baseline.MANAGER.push(...assignmentCodes);
    check(permissions.length === definitions.size && permissions.every(p => definitions.has(p.code)),
      'Permission catalog changed');
    check(roles.every(r => [...r.codes].sort().join() === baseline[r.role].sort().join()), 'Grants differ from checkpoint');
    const [overlap] = await query('SELECT count(*) - count(DISTINCT table_id) AS n FROM table_waiter_assignments WHERE ended_at IS NULL');
    check(Number(overlap.n) === 0, 'Unexpected overlapping assignments');
    const indexes = await query(`SELECT indexdef FROM pg_indexes WHERE schemaname='public'
      AND tablename='table_waiter_assignments' AND indexname='table_waiter_assignments_one_active_idx'`);
    check(issueAApplied ? indexes.length === 1 && /CREATE UNIQUE INDEX .*\(table_id\) WHERE \(ended_at IS NULL\)/i.test(indexes[0].indexdef)
      : indexes.length === 0, 'Unexpected assignment index state');
    const statements = sql.toString('utf8').trim().split(/;\r?\n\r?\n/);
    check(statements.length === 5, 'Unexpected statement boundaries');
    for (const statement of statements) await parseStatement(client, statement);
    // Parse only the outer SQL, never Bind or Execute a migration in this probe.
    const pendingSql = contents(issueA).toString('utf8').trim().split(/;\r?\n\r?\n/);
    check(pendingSql.length === 6, 'Unexpected Issue A statement boundaries');
    for (const statement of pendingSql) await parseStatement(client, statement);
    const tables = await query("SELECT tablename FROM pg_tables WHERE schemaname='public' ORDER BY tablename");
    const fingerprints = {};
    for (const { tablename } of tables) {
      check(/^[a-z_]+$/.test(tablename), 'Invalid table name');
      const [row] = await query(`SELECT count(*)::int AS rows, md5(string_agg(md5(to_jsonb(t)::text),''
        ORDER BY md5(to_jsonb(t)::text))) AS fingerprint FROM public."${tablename}" t`);
      fingerprints[tablename] = row;
    }
    const schema = sha(JSON.stringify(await query(`
      SELECT 'column' AS kind, table_name AS relation, column_name AS label,
             concat_ws('|',ordinal_position,udt_name,is_nullable,column_default,numeric_precision,numeric_scale,character_maximum_length) AS definition
      FROM information_schema.columns WHERE table_schema='public'
      UNION ALL SELECT 'index',tablename,indexname,indexdef FROM pg_indexes WHERE schemaname='public'
      UNION ALL SELECT 'constraint',conrelid::regclass::text,conname,pg_get_constraintdef(oid)
        FROM pg_constraint WHERE connamespace='public'::regnamespace
      UNION ALL SELECT 'enum',t.typname,e.enumlabel,e.enumsortorder::text FROM pg_enum e
        JOIN pg_type t ON t.oid=e.enumtypid WHERE t.typnamespace='public'::regnamespace
      UNION ALL SELECT 'trigger',tgrelid::regclass::text,tgname,pg_get_triggerdef(oid)
        FROM pg_trigger WHERE NOT tgisinternal AND tgrelid IN (SELECT oid FROM pg_class WHERE relnamespace='public'::regnamespace)
      ORDER BY 1,2,3,4`)));
    await query('ROLLBACK');
    return { identity, history, schema, pending: issueAApplied ? null : applied ? issueA : proposed,
      checksum: applied ? issueAHash : approvedHash, parsed: statements.length, issueAParsed: pendingSql.length,
      grants: Object.fromEntries(roles.map(r => [r.role, r.codes])), fingerprints };
  } finally {
    await client.end();
  }
}
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  try { console.log(JSON.stringify(await preflight(!process.argv.includes('--before'), process.argv.includes('--issue-a-applied')))); }
  catch (error) {
    const safe = /^(Unexpected|Invalid|Missing|Read-only|History|Grants|Permission|Migration|SQL parse|Unapproved)/;
    console.error(error.code || (safe.test(error.message) ? error.message : 'Isolated preflight failed'));
    process.exitCode = 1;
  }
}
