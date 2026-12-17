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
import { preflight, verifyIdentity, identitySql, isolatedUrl, check } from '../phase1/preflight.mjs';
import {openBrowser} from './browser.mjs'
import {scenarios} from './scenarios.mjs'

const build = process.argv[2];
check(/^roms-phase1-build-[A-Za-z0-9]{6}$/.test(build) && process.argv[3] === '--web-fixtures', 'Invalid invocation');
const base = path.resolve('node_modules/.cache', build);
for (const file of fs.readdirSync('src', { recursive: true })) {
  if (fs.statSync(path.join('src', file)).isFile())
    check(fs.readFileSync(path.join('src', file)).equals(fs.readFileSync(path.join(base, 'src', file))), 'Rebuild required');
}
const tag = 'p2-' + randomUUID().slice(0, 12);
const roles = ['ADMIN', 'CASHIER', 'CHEF', 'WAITER', 'CUSTOMER'];
const users = {}, roleIds = {}, tables = [], results = [];
const password = randomBytes(32).toString('hex');
const load = file => import(pathToFileURL(path.join(base, 'dist', file)).href);
let browser,app, db, before, dirty = false, step = 'identity', origin;
const report = { tag, passed:results, manifest: {}, removed: {} };
const protectedIds = new Set();
let identityFailed = false;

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
async function cleanup() {
  // Only root fixtures with this run's tag and descendants via their exact FKs.
  const ids=(await db.user.findMany({where:{fullName:{in:[...roles,'TARGET'].map(r=>tag+r)}},select:{id:true}})).map(u=>u.id);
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
    const categories = await select('category', {name:tag});
    await remove('auditLog', {userId:inIds(ids)});
    await remove('refreshToken', {userId:inIds(ids)});
    await remove('refundRequest', {paymentId:inIds(payments)});
    await remove('payment', {id:inIds(payments)});
    await remove('bill', {id:inIds(bills)});
    await remove('stockMovement', {inventoryItemId:inIds(inv)});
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
  check(before.schema==='9502ae0e34047e8d94e50e9246fa80c71de9a183a55d01ca50da80c05c18d989', 'Unexpected schema')
  report.schema=before.schema
  report.tables=Object.keys(before.fingerprints).length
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

  const stage=process.argv[4]
  check(['c','k','w','f','a','all'].includes(stage),'Unknown test stage')
  await app.listen(3001,'127.0.0.1')
  origin=await app.getUrl()
  check(origin==='http://127.0.0.1:3001','Unexpected address')
  const verify=(ok,label)=>{report.step=label;check(ok,label);results.push(label)}
  const call=async(path,body,token,verb='POST')=>{
    const res=await fetch(origin+'/api/v1/'+path,{method:verb,headers:{'Content-Type':'application/json',
      ...(token?{Authorization:'Bearer '+token}:{})},body:body?JSON.stringify(body):undefined})
    verify(res.ok,'fixture '+path.split('/')[0]+' '+res.status)
    return res.json()
  }
  verify((await fetch(origin+'/api/v1/orders')).status===401,'unauthenticated denied')
  for(const url of ['http://127.0.0.1:3000/web','http://127.0.0.1:3000/role-api/auth/me']){
    verify((await fetch(url)).ok,'web listener')
  }
  browser=await openBrowser(report)
  const probe=false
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

    for (const role of [...roles,'TARGET']) {
      const fullName=tag+role, phone='0'+randomInt(100000000,999999999)
      if(role==='CUSTOMER'){users.CUSTOMER={fullName,phone};continue}
      users[role]=await tx.user.create({data:{fullName,phone,roleId:roleIds[role]??roleIds.CUSTOMER,passwordHash:hash}})
    }
    const tableCount=stage==='f'||stage==='all'?5:3
    for(let i=0;i<tableCount;i++) {
      const table=await tx.table.create({data:{tableNumber:tag+i,capacity:4,floor:1,qrCodeToken:randomBytes(32).toString('hex')}})
      tables.push(table)
      if(i!==2)await tx.tableWaiterAssignment.create({data:{tableId:table.id,waiterId:users.WAITER.id}})
    }
    const shift=await tx.shift.create({data:{name:tag,startTime:'00:00',endTime:'23:59'}})
    await tx.shiftAssignment.create({data:{shiftId:shift.id,userId:users.WAITER.id,
      assignedDate:new Date(new Date(Date.now()+7*3600000).toISOString().slice(0,10))}})
    const category=await tx.category.create({data:{name:tag}})
    const stock=await tx.inventoryItem.create({data:{itemName:tag,unit:'kg',currentStock:20}})
    for(const suffix of [' soup',' salad'])await tx.menuItem.create({data:{
      categoryId:category.id,name:tag+suffix,price:180000,costPrice:30000,
      recipes:{create:{inventoryItemId:stock.id,quantityRequired:1}}}})
  },{timeout:30000})
  dirty=true
  const as=async role=>(await call('auth/login',{phone:users[role].phone,password})).accessToken
  const waiter=await as('WAITER')
  const session=await call('operations/sessions',{tableId:tables[0].id},waiter)
  const dishes=await db.menuItem.findMany({where:{category:{name:tag}},orderBy:{name:'desc'}})
  const items=dishes.map(d=>({menuItemId:d.id,quantity:1}))
  const denied=await fetch(origin+'/api/v1/admin/users',{headers:{Authorization:'Bearer '+waiter}})
  verify(denied.status===403,'waiter denied admin')
  await scenarios({browser,report,stage,tag,db,users,tables,session,items,password,as,call,waiter,verify})
  verify(report.issues.length===0,'clean browser console and responses')
}
try{await run()}
catch(e){report.failure={step:report.step,code:e.code||e.name,site:e.stack?.split('\n').find(l=>l.includes('phase2/'))?.match(/\w+\.mjs:\d+:\d+/)?.[0]}
  process.exitCode=1}
finally{
  try{
    await browser?.close()
    if(dirty && !identityFailed)await cleanup()
    check(!identityFailed,'Identity mismatch')
    unguard?.()
    if(before){
      inspectTarget()
      const after=await preflight(true,true)
      report.drift=Object.keys(before.fingerprints).filter(k=>JSON.stringify(before.fingerprints[k])!==JSON.stringify(after.fingerprints[k]))
      check(JSON.stringify(before)===JSON.stringify(after),'Database changed')
      report.restored=true
    }
  }catch(e){report.cleanupFailure=e.code||e.name;process.exitCode=1}
  finally{if(app)await app.close()}
  console.log(JSON.stringify(report))
}
