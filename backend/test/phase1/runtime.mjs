// Start only after external Docker verification and explicit fixture approval.
// From backend, supply the basename printed by build.mjs. No dotenv or main.ts.
import 'reflect-metadata';
import pg from 'pg';
import { execFileSync } from 'node:child_process';
import { NestFactory, ModulesContainer, MetadataScanner } from '@nestjs/core';
import { RequestMethod, ValidationPipe } from '@nestjs/common';
import { GUARDS_METADATA, PATH_METADATA, METHOD_METADATA } from '@nestjs/common/constants.js';
import { randomUUID, randomBytes, randomInt } from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import bcrypt from 'bcrypt';
import { preflight, verifyIdentity, identitySql, isolatedUrl, check } from './preflight.mjs';
import { workflows } from './workflows.mjs';

const build = process.argv[2];
check(/^roms-phase1-build-[A-Za-z0-9]{6}$/.test(build) && process.argv[3] === '--isolated-fixtures', 'Invalid invocation');
const base = path.resolve('node_modules/.cache', build);
for (const file of fs.readdirSync('src', { recursive: true })) {
  if (fs.statSync(path.join('src', file)).isFile())
    check(fs.readFileSync(path.join('src', file)).equals(fs.readFileSync(path.join(base, 'src', file))), 'Rebuild required');
}
const tag = 'p1-' + randomUUID().slice(0, 12);
const roles = ['ADMIN', 'MANAGER', 'CASHIER', 'CHEF', 'WAITER', 'CUSTOMER'];
const tokens = {}, users = {}, roleIds = {}, tables = [], results = [], routes = [];
const password = randomBytes(32).toString('hex');
const load = file => import(pathToFileURL(path.join(base, 'dist', file)).href);
let app, db, before, dirty = false, step = 'identity', origin;
const report = { tag, results, routes, manifest: {}, removed: {} };
const protectedIds = new Set();
let identityFailed = false;

function expect(label, success, actual) {
  results.push([label, Boolean(success), actual]);
  if (!success) throw Error('assertion');
}
// Test process only. Check the connection actually used by the pg adapter
// and the host-side Docker binding immediately before each mutation/commit.
function inspectTarget() {
  const id = 'c02c1d1d05f08e22931d4be85feb0feeefa4d673ac353410f15708f94b9d86ad';
  const fields = '{{.Id}} {{.Name}} {{.State.Running}} {{range .Mounts}}{{if eq .Destination "/var/lib/postgresql/data"}}{{.Name}}{{end}}{{end}} {{json (index .NetworkSettings.Ports "5432/tcp")}}';
  const expected = id + ' /roms_phase2b_pg16_20261215_131643_38b348 true roms_phase2b_data_20261215_131643_38b348 [{"HostIp":"127.0.0.1","HostPort":"55432"}]';
  const inspect = () => check(execFileSync('docker', ['inspect', '--type', 'container', '--format', fields, id],
    { encoding: 'utf8', windowsHide: true, timeout: 8000 }).trim() === expected, 'Container mismatch');
  inspect();
}
function guardFixtures(url, identity) {
  inspectTarget();
  const original = pg.Client.prototype.query;
  report.identityChecks = 0;
  async function verify(client, sql) {
    check(!identityFailed, 'Unexpected driver identity failure');
    inspectTarget();
    const cp = client.connectionParameters;
    check(process.env.DATABASE_URL === url.href && cp.host === url.hostname && Number(cp.port) === Number(url.port) &&
      cp.user === identity.username && cp.database === identity.database, 'Unexpected driver connection');
    const row = (await original.call(client, identitySql)).rows[0];
    report.connection = { ...row, statement: sql.trim().split(/\s+/)[0] };
    check((row.read_only === 'off' || (row.read_only === 'on' && /^\s*COMMIT\b/i.test(sql))) &&
      Object.keys(identity).every(k => k === 'read_only' || row[k] === identity[k]),
      'Unexpected transaction identity');
    report.identityChecks++;
  }
  pg.Client.prototype.query = function (...args) {
    const sql = typeof args[0] === 'string' ? args[0] : args[0]?.text ?? '';
    if (/^\s*(?:BEGIN|START TRANSACTION|ROLLBACK|SET |SHOW |SELECT |SAVEPOINT|RELEASE )/i.test(sql) &&
        !/\b(?:INSERT INTO|UPDATE\s+"|DELETE FROM|MERGE INTO)\b/i.test(sql)) return original.apply(this, args);
    const send = () => {
      check(!identityFailed, 'Unexpected driver identity failure');
      return original.apply(this, args);
    };
    const checked = verify(this, sql).catch(error => { identityFailed = true; throw error; });
    const cb = args.at(-1);
    if (typeof cb === 'function') {
      checked.then(send, cb);
      return;
    }
    return checked.then(send);
  };
  return () => { pg.Client.prototype.query = original; };
}

let unguard;
function inventory(allowedForRole) {
  for (const mod of app.get(ModulesContainer).values()) {
    for (const { metatype: cls, instance } of mod.controllers.values()) {
      const controller = Reflect.getMetadata(PATH_METADATA, cls);
      for (const handler of new MetadataScanner().getAllMethodNames(cls.prototype)) {
        const fn = instance[handler], verb = Reflect.getMetadata(METHOD_METADATA, fn);
        if (verb === undefined) continue;
        const metadata = k => Reflect.getMetadata(k, fn) ?? Reflect.getMetadata(k, cls) ?? [];
        const guards = [cls, fn].flatMap(t => Reflect.getMetadata(GUARDS_METADATA, t) ?? []).map(g => g.name);
        const url = [controller, Reflect.getMetadata(PATH_METADATA, fn)].join('/').split('/').filter(Boolean).join('/').replace(/^api\/v1\//, '');
        const perm = metadata('required_permissions'), required = metadata('roles');
        const allowed = roles.filter(r => (!required.length || required.includes(r)) && perm.every(p => before.grants[r].includes(p) && allowedForRole(p, r)));
        const call = fn.toString().match(/this\.(\w+)\.(\w+)\(/);
        const service = call ? instance[call[1]].constructor.name + '.' + call[2] : cls.name + '.' + handler;
        routes.push({ method: RequestMethod[verb], url, guards, required, perm, allowed, service, hits: {} });
      }
    }
  }
  expect('unique method and path', new Set(routes.map(r => r.method + r.url)).size === routes.length, routes.length);
  expect('guard and policy metadata paired', routes.every(r =>
    (!r.perm.length === !r.guards.includes('PermissionGuard')) &&
    (!r.required.length === !r.guards.includes('RolesGuard')) &&
    (r.guards.includes('JwtAuthGuard') || ['health','auth/register','auth/login','auth/refresh','catalog/categories','catalog/menu-items','catalog/menu-items/:id','reservations/availability'].includes(r.url))));
}

async function send(role, method, url, body, key = randomUUID()) {
  const route = routes.find(r => r.method === method && new RegExp('^' + r.url.replace(/:\w+/g, '[^/]+') + '$').test(url.split('?')[0]));
  check(route, 'Unknown route');
  const who = role === 'SECOND' ? 'CUSTOMER' : role === 'RELIEF' ? 'WAITER' : role || 'anon';
  const res = await fetch(origin + '/api/v1/' + url, {
    method, redirect: 'error', signal: AbortSignal.timeout(15000),
    headers: { ...(key ? {'Idempotency-Key':key} : {}), ...(role ? {Authorization:'Bearer ' + tokens[role]} : {}), 'Content-Type': 'application/json' },
    body: method === 'GET' ? undefined : JSON.stringify(body ?? {}),
  });
  const content = await res.text();
  if (/passwordHash|qrCodeToken|tokenHash/i.test(content)) throw Error('sensitive field');
  const data = content ? JSON.parse(content) : null;
  (route.hits[who] ??= []).push(res.status);
  return { status: res.status, data, headers: res.headers };
}
async function hit(label, role, method, url, body, wanted = method === 'POST' ? 201 : 200) {
  step = label;
  const response = await send(role, method, url, body);
  expect(label, response.status === wanted, response.status);
  return response.data;
}
async function cleanup() {
  // Only root fixtures with this run's tag and descendants via their exact FKs.
  const ids = Object.values(users).map(u => u.id);
  const tableIds = tables.map(t => t.id);
  const inIds = list => ({ in: list });
  await db.$transaction(async tx => {
    const select = async (name, where) => (await tx[name].findMany({ where, select:{ id:true } })).map(r => r.id);
    const remove = async (name, where) => {
      const keys = await select(name, where);
      if (keys.length) {
        check(keys.every(id => !protectedIds.has(id)), 'Cleanup would touch an existing row');
        report.manifest[name] = keys.sort();
        const deleted = await tx[name].deleteMany({ where: { id: inIds(keys) } });
        report.removed[name] = deleted.count;
        check(deleted.count === keys.length, 'Cleanup mismatch');
      }
    };
    check((await select('user', { id: inIds(ids), fullName:{ startsWith: tag } })).length === ids.length, 'User mismatch');
    check((await select('table', { id: inIds(tableIds), tableNumber:{ startsWith:tag } })).length === tableIds.length, 'Table mismatch');
    const sessions = await select('diningSession', {tableId:inIds(tableIds)});
    const bills = await select('bill', {sessionId:inIds(sessions)});
    const payments = await select('payment', {billId:inIds(bills)});
    const orders = await select('order', {sessionId:inIds(sessions)});
    const inv = await select('inventoryItem', {itemName:inIds([tag,tag+'-second'])});
    const receipts = await select('stockReceipt', {managerId:inIds(ids), supplierName:tag});
    const categories = await select('category', {name:inIds([tag,tag+'-admin'])});
    await remove('auditLog', {userId:inIds(ids)});
    await remove('aiAnomaly', {description:tag});
    await remove('aiRecommendation', {title:tag,description:tag});
    await remove('refreshToken', {userId:inIds(ids)});
    await remove('refundRequest', {paymentId:inIds(payments)});
    await remove('refund', {paymentId:inIds(payments)});
    await remove('payment', {id:inIds(payments)});
    await remove('bill', {id:inIds(bills)});
    await remove('promotion', {code:tag});
    await remove('leaveRequest', {userId:inIds(ids)});
    await remove('stockMovement', {inventoryItemId:inIds(inv)});
    await remove('stockReceiptDetail', {stockReceiptId:inIds(receipts)});
    await remove('stockReceipt', {id:inIds(receipts)});
    await remove('recipe', {inventoryItemId:inIds(inv)});
    await remove('inventoryItem', {id:inIds(inv)});
    await remove('orderItem', {orderId:inIds(orders)});
    await remove('order', {id:inIds(orders)});
    await remove('menuItem', {categoryId:inIds(categories)});
    await remove('category', {id:inIds(categories)});
    await remove('diningSession', {id:inIds(sessions)});
    await remove('reservation', {customerId:inIds(ids)});
    await remove('tableWaiterAssignment', {tableId:inIds(tableIds)});
    await remove('table', {id:inIds(tableIds)});
    await remove('attendance', {userId:inIds(ids)});
    await remove('shiftAssignment', {userId:inIds(ids)});
    await remove('shift', {name:tag});
    await remove('user', {id:inIds(ids)});
  }, {timeout:60000});
}
async function run() {
  // Require the exact approved post-migration checkpoint before any fixture writes.
  inspectTarget();
  before = await preflight(true, true);
  report.before = { schema: before.schema, fingerprints: before.fingerprints };
  const url = new URL(isolatedUrl());
  url.searchParams.set('options','-c statement_timeout=15000');
  Object.assign(process.env, { NODE_ENV:'test', JWT_SECRET:randomBytes(48).toString('hex'),
    DATABASE_URL:url.href, ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN:'false' });
  unguard = guardFixtures(url, before.identity);
  const { AppModule } = await load('app.module.js');
  const { PrismaService } = await load('prisma/prisma.service.js');
  app = await NestFactory.create(AppModule, { logger:false, abortOnError:false });
  app.useGlobalPipes(new ValidationPipe({ whitelist:true, transform:true, transformOptions:{enableImplicitConversion:true} }));
  await app.init();
  db = app.get(PrismaService);
  await db.$transaction(async tx => {
    await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    verifyIdentity((await tx.$queryRawUnsafe(identitySql))[0]);
    // Keep pre-existing IDs only in process memory. Never emit real IDs.
    const union = Object.keys(before.fingerprints).filter(t => t !== 'role_permissions')
      .map(t => 'SELECT id::text AS id FROM public."' + t + '"').join(' UNION ALL ');
    for (const row of await tx.$queryRawUnsafe(union)) protectedIds.add(row.id);
    const [inventory] = await tx.$queryRawUnsafe(`SELECT (SELECT count(*)::int FROM "_prisma_migrations") AS applied,
      (SELECT count(*)::int FROM role_permissions) AS grants`);
    check(inventory.applied===12 && inventory.grants===119, 'Unexpected database inventory');
  });
  check(report.identityChecks > 0, 'Writer checks not active on the Prisma driver');
  const { buildRolePermissionsMapping } = await load('prisma/seed-role-permissions.js');
  const intended = buildRolePermissionsMapping((await db.permission.findMany()).map(p => p.code));
  const { permissionAllowedForRole } = await load('auth/permission-policy.js');
  // preflight independently pins every stored mapping to the post-Issue-A checkpoint.
  const expected = { ...before.grants, ADMIN: ['ADMIN_USER_MANAGE','ROLE_MANAGE','PERMISSION_MANAGE'],
    MANAGER: [...before.grants.MANAGER.filter(c => !['BILL_CREATE','PAYMENT_PROCESS'].includes(c)), 'REFUND_APPROVE', 'PAYMENT_VERIFY_TRANSFER'],
    CASHIER: [...before.grants.CASHIER, 'REFUND_EXECUTE'],
    CUSTOMER: [...before.grants.CUSTOMER, 'RESERVATION_CANCEL_OWN'] };
  expect('exact pending owner role changes only', roles.every(r =>
    [...intended[r]].sort().join() === [...expected[r]].sort().join()));
  expect('stale database permissions cannot authorize operations', roles.every(r => before.grants[r].every(
    code => permissionAllowedForRole(code, r) === intended[r].includes(code))));
  const obsolete = await db.$queryRawUnsafe("SELECT count(*)::int AS n FROM information_schema.columns WHERE table_schema='public' AND (table_name IN ('restaurants','branches') OR column_name IN ('restaurant_id','branch_id'))");
  expect('single restaurant schema',obsolete[0].n===0);
  const probe = process.argv[4]==='--identity-only';
  if (!probe) {
    await app.listen(0, '127.0.0.1');
    origin = await app.getUrl();
    check(new URL(origin).hostname==='127.0.0.1', 'Unexpected listen address');
  }
  step = 'routes';
  inventory(permissionAllowedForRole);
  step = 'fixture roots';
  inspectTarget();
  const hash = await bcrypt.hash(password, 10);
  for (const r of await db.role.findMany()) roleIds[r.name] = r.id;
  await db.$transaction(async tx => {
    // Check history and grants on the very transaction that will insert the
    // tagged roots. A separate pg preflight would clear the child URL.
    if (probe) await tx.$executeRawUnsafe('SET TRANSACTION READ ONLY');
    const identity = (await tx.$queryRawUnsafe(identitySql))[0];
    check(identity.read_only === (probe ? 'on' : 'off') &&
      Object.keys(before.identity).every(k=>k==='read_only' || before.identity[k]===identity[k]),'Unexpected transaction identity');
    const history = await tx.$queryRawUnsafe(`SELECT migration_name AS name, checksum,
      finished_at IS NOT NULL AND rolled_back_at IS NULL AS finished FROM "_prisma_migrations" ORDER BY migration_name`);
    const grants = await tx.$queryRawUnsafe(`SELECT r.name::text AS role, array_agg(p.code ORDER BY p.code) AS codes
      FROM roles r JOIN role_permissions rp ON rp.role_id=r.id JOIN permissions p ON p.id=rp.permission_id
      GROUP BY r.name ORDER BY r.name`);
    check(history.length===12 && history.every((row,i)=>row.finished && row.name===before.history[i].name &&
      row.checksum===before.history[i].checksum), 'History changed before write');
    check(grants.length===6 && grants.every(g=>g.codes.join()===before.grants[g.role].join()), 'Grants changed before write');
    if (probe) return;
    for (const role of [...roles, 'SECOND', 'TARGET', 'RELIEF']) {
      if (role === 'CUSTOMER') continue;
      const email = tag + '-' + role.toLowerCase() + '@example.invalid';
      users[role] = await tx.user.create({ data: { fullName:tag + role, phone:'0' + randomInt(100000000,999999999),
        email, roleId:role === 'RELIEF' ? roleIds.WAITER : roleIds[role] ?? roleIds.CUSTOMER, passwordHash:hash }, select:{id:true,email:true} });
    }
    for (let i=0; i<3; i++) tables.push(await tx.table.create({data:{
      tableNumber:tag + i, floor:1, capacity:4, qrCodeToken:randomBytes(32).toString('hex'),
    }}));
  });
  if (probe) return;
  dirty = true;
  const registration = { fullName:tag+'CUSTOMER', phone:'0'+randomInt(100000000,999999999),
    email:tag+'-customer@example.invalid', password, role:'ADMIN' };
  const registered = await hit('register as customer', '', 'POST', 'auth/register', registration);
  users.CUSTOMER = { id:registered.id, email:registration.email };
  expect('registration ignores role input',Object.keys(registered).length===1 &&
    (await db.user.findUniqueOrThrow({where:{id:registered.id}})).roleId===roleIds.CUSTOMER);
  await hit('registration duplicate', '', 'POST', 'auth/register', registration, 409);
  const refreshTokens = {};
  for (const role of [...roles, 'SECOND', 'RELIEF']) {
    const pair = await hit('login ' + role, '', 'POST', 'auth/login', {email:users[role].email,password}, 200);
    tokens[role] = pair.accessToken;
    refreshTokens[role] = pair.refreshToken;
  }
  const refreshToken = refreshTokens.SECOND;
  const refresh = await Promise.all([1,2].map(() => send('', 'POST', 'auth/refresh', {refreshToken})));
  const states = refresh.map(r => r.status).sort().join(',');
  expect('only one refresh succeeds', states === '200,401', states);
  const pair = refresh.find(r => r.status === 200).data;
  tokens.SECOND = pair.accessToken;
  await hit('revoked refresh', '', 'POST', 'auth/refresh', {refreshToken}, 401);
  step = 'guard matrix';
  let anon = 0, denied = 0;
  for (const r of routes) {
    if (!r.guards.includes('JwtAuthGuard')) continue;
    const url = r.url.replace(/:\w+/g, () => randomUUID());
    const req = async (role, code) => {
      const got = await send(role, r.method, url);
      if (got.status !== code) expect('denial ' + role + ' ' + r.url, false, got.status);
    };
    await req('', 401);
    anon++;
    const missing = roles.filter(role => !r.allowed.includes(role));
    await Promise.all(missing.map(role => req(role, 403)));
    denied += missing.length;
  }
  expect('protected routes reject anonymous', anon > 0, anon);
  expect('all excluded role and route pairs denied', denied > 0, denied);
  const fixtures = await workflows({ tag, db, users, tables, roleIds, hit, send, expect });
  step = 'read matrix';
  let reads = 0;
  for (const r of routes) {
    if (r.method !== 'GET' || r.url === 'analytics/recommendations') continue;
    let url = r.url.replace(':id',fixtures[r.url] ?? randomUUID());
    if (/^analytics\/(revenue\/|dish-profitability)/.test(url)) url += '?startDate=2026-12-01&endDate=2026-12-07';
    if (url === 'reservations/availability') url += '?partySize=2&reservationTime=' + encodeURIComponent(new Date(Date.now()+86400000).toISOString());
    for (const role of r.allowed) {
      const got = await send(role, 'GET', url);
      if (got.status !== 200) expect('read ' + role + ' ' + r.url, false, got.status);
      reads++;
    }
  }
  expect('eligible GET pairs', reads > 0, reads);
  await hit('logout', 'SECOND', 'POST', 'auth/logout', {refreshToken:pair.refreshToken}, 200);
  await hit('logout invalidates refresh', '', 'POST', 'auth/refresh', {refreshToken:pair.refreshToken}, 401);
  for (const role of roles) {
    const renewed = await hit('rotate session for '+role, '', 'POST', 'auth/refresh', {refreshToken:refreshTokens[role]}, 200);
    tokens[role] = renewed.accessToken;
    await hit('logout '+role, role, 'POST', 'auth/logout', {refreshToken:renewed.refreshToken}, 200);
  }
}
try { await run(); }
catch (error) {
  report.failure = { step, assertion: /^(Unexpected driver|Unexpected transaction|Writer checks|Container mismatch)/.test(error.message) ? error.message : undefined, code: error.code ?? error.name, site: error.stack?.split('\n').find(l => l.includes('test/phase1/'))?.match(/\w+\.mjs:\d+:\d+/)?.[0] };
  process.exitCode = 1;
} finally {
  try {
    if (dirty && !identityFailed) await cleanup();
    check(!identityFailed, 'Unexpected driver identity failure');
    unguard?.();
    if (before) {
      inspectTarget();
      const after = await preflight(true, true);
      report.after = { schema: after.schema, fingerprints: after.fingerprints };
      report.drift = Object.keys(before.fingerprints).filter(k => JSON.stringify(before.fingerprints[k]) !== JSON.stringify(after.fingerprints[k]));
      check(JSON.stringify(before) === JSON.stringify(after), 'Post-run mismatch');
      report.restored = true;
    }
  } catch (error) { report.cleanupFailure = error.code ?? error.name; process.exitCode = 1; }
  finally { if (app) await app.close(); }
  console.log(JSON.stringify(report));
}
