import { randomUUID } from 'node:crypto';

export async function workflows({tag, db, users, tables, roleIds, hit, send, expect}) {
  const A='ADMIN', M='MANAGER', W='WAITER', C='CUSTOMER', B='SECOND', K='CHEF', F='CASHIER';
  const get = (label, role, url, code) => hit(label, role, 'GET', url, undefined, code);
  const post = (label, role, url, body, code) => hit(label, role, 'POST', url, body, code);
  const patch = (label, role, url, body, code) => hit(label, role, 'PATCH', url, body, code);
  const race = async (label, role, url, body, statuses) => {
    const pair = await Promise.all([send(role,'POST',url,body),send(role,'POST',url,body)]);
    const got = pair.map(p=>p.status).sort().join(',');
    expect(label, got === statuses, got);
    return pair.find(p=>p.status < 300).data;
  };
  const replay = async (label, role, url, payload, altered) => {
    const id = randomUUID();
    const submit = (key, body=payload) => send(role, 'POST', url, body, key);
    expect(label+' requires a key', (await submit(null)).status===400);
    const pair = await Promise.all([submit(id),submit(id)]);
    const statuses = pair.map(p=>p.status).sort().join(',');
    const first = JSON.stringify(pair[0].data);
    expect(label+' concurrent retry', statuses==='201,201' && first===JSON.stringify(pair[1].data),statuses);
    const later=await submit(id.toUpperCase());
    expect(label+' lost response retry',later.status===201 && first===JSON.stringify(later.data));
    expect(label+' altered payload',(await submit(id,altered)).status===409);
    expect(label+' single audit',await db.auditLog.count({where:{id}})===1);
    return pair[0].data;
  };
  const lookup = (model,id) => db[model].findUniqueOrThrow({where:{id}});
  const logs = (action,entityId) => db.auditLog.findMany({where:{action,entityId}});
  const target = 'admin/users/' + users.TARGET.id;
  const page = await get('filtered Admin list', A, 'admin/users?roleId='+roleIds.CUSTOMER+'&pageSize=2');
  expect('pagination and role filter', page.items.length===2 && page.items.every(u=>u.role.name===C));
  await patch('reject string false',A,target+'/active',{isActive:'false'},400);
  await patch('disable fixture',A,target+'/active',{isActive:false});
  await patch('enable fixture',A,target+'/active',{isActive:true});
  await patch('assign fixture role',A,target+'/role',{roleId:roleIds.CHEF});
  expect('role change audited', (await logs('USER_ROLE_CHANGED',users.TARGET.id)).length===1);
  await patch('unknown role',A,target+'/role',{roleId:randomUUID()},404);
  await patch('self elevation denied',C,'admin/users/'+users.CUSTOMER.id+'/role',{roleId:roleIds.ADMIN},403);
  await patch('duplicate permission rejected',A,'admin/roles/'+randomUUID()+'/permissions',{permissionCodes:['ORDER_SERVE','ORDER_SERVE']},400);
  await patch('unknown role cannot receive permissions',A,'admin/roles/'+randomUUID()+'/permissions',{permissionCodes:['ORDER_SERVE']},404);

  for (const path of ['demand-forecast?days=x', 'inventory-intelligence?days=0', 'revenue?period=x','revenue-forecast?horizon=x']) {
    await get('invalid analytics '+path,M,'analytics/'+path,400);
  }
  const anomaly=await db.aiAnomaly.create({data:{description:tag,detectedValue:1,expectedValue:0,severity:'LOW',anomalyType:'INVENTORY'}});
  const recommendation=await db.aiRecommendation.create({data:{title:tag,description:tag,recommendationType:'INVENTORY'}});
  await patch('invalid anomaly status',M,'analytics/anomalies/'+anomaly.id,{status:'INVALID'},400);
  await patch('missing recommendation status',M,'analytics/recommendations/'+recommendation.id,{},400);
  await patch('manager anomaly investigation',M,'analytics/anomalies/'+anomaly.id,{status:'INVESTIGATING'});
  await patch('manager recommendation acceptance',M,'analytics/recommendations/'+recommendation.id,{status:'ACCEPTED'});
  // Both legacy handlers can write system-wide records. Only call them if no
  // existing item requires a new record in this isolated run.
  const intelligence = await get('manager inventory estimates', M, 'analytics/inventory-intelligence');
  const openRecs = await db.aiRecommendation.findMany({where:{status:'PENDING'}});
  if (intelligence.items.every(i => i.status!=='Critical Low' || !i.recommendedOrderQty ||
    openRecs.some(r=>r.relatedEntityId===i.id))) {
    const list = await get('manager recommendations',M,'analytics/recommendations');
    expect('recommendation persisted', list.items.some(i=>i.id===recommendation.id && i.status==='ACCEPTED'));
  }
  const waste = await db.stockMovement.findMany({where:{movementType:'WASTE_SPOILED'}});
  if (intelligence.items.every(i=>i.currentStock>i.minAlertThreshold*0.25 && i.currentStock>=0) &&
      waste.every(m=>Math.abs(Number(m.quantity))<=5)) {
    const scan=await post('manager anomaly scan', M, 'analytics/anomalies/scan');
    expect('no unrelated anomalies',scan.created.length===0);
  }

  const catPath='catalog/manage/categories', menuPath='catalog/manage/menu-items';
  await post('reject blank category',M,catPath,{name:'  '},400);
  const category = await post('create category',M,catPath,{name:tag});
  await patch('category ordering',M,catPath+'/'+category.id,{displayOrder:4});
  const item = await post('create dish',M,menuPath,{categoryId:category.id,name:tag,price:100,costPrice:10});
  await patch('update dish',M,menuPath+'/'+item.id,{description:tag});
  const availability=menuPath+'/'+item.id+'/availability';
  await patch('strict availability',M,availability,{isAvailable:'false'},400);
  await patch('hide dish',M,availability,{isAvailable:false});
  await get('hidden from public', '', 'catalog/menu-items/'+item.id,404);
  const ingredients=[];
  for(const name of [tag,tag+'-second']) ingredients.push(await post('create ingredient',M,'inventory/items',{itemName:name,unit:'kg'}));
  // Make the second locked ingredient scarce to test rollback after the first debit.
  const [ample,stock]=ingredients.sort((a,b)=>a.id.localeCompare(b.id));
  const stockPath='inventory/items/'+stock.id;
  const details=[{inventoryItemId:stock.id,quantity:3,unitPrice:10}];
  await post('duplicate receipt item',M,'inventory/receipts',{supplierName:tag,details:[...details,...details]},400);
  const receiptBody={supplierName:tag,details:[...details,{inventoryItemId:ample.id,quantity:30,unitPrice:0}]};
  await post('receipt precision',M,'inventory/receipts',{supplierName:tag,details:[{...details[0],quantity:'1.0001'}]},400);
  const receipt=await replay('receipt',M,'inventory/receipts',receiptBody,{...receiptBody,supplierName:tag+'-changed'});
  const recorded=await get('receipt detail',M,'inventory/receipts/'+receipt.id);
  expect('receipt cost, unit and zero price',recorded.details.length===2 && Number(recorded.totalCost)===30 &&
    recorded.details.every(d=>d.inventoryItem.unit==='kg'));
  await post('invalid adjustment',M,stockPath+'/adjustments',{quantityDelta:-4,reason:tag},409);
  await replay('stock adjustment',M,stockPath+'/adjustments',{quantityDelta:-1,reason:tag},{quantityDelta:-2,reason:tag});
  const issue=await post('ingredient signal',K,stockPath+'/unavailable',{reason:tag});
  expect('signal received by manager',(await get('ingredient reports',M,'inventory/unavailable-reports')).some(r=>r.id===issue.id));
  expect('quantity and movement history',Number((await lookup('inventoryItem',stock.id)).currentStock)===2 &&
    (await get('movement ledger',M,stockPath+'/movements')).length===2);
  const sentinel = new Error('rollback');
  try {
    await db.$transaction(async tx=>{
      await tx.inventoryItem.update({where:{id:stock.id},data:{currentStock:9}});
      await tx.auditLog.create({data:{userId:users.MANAGER.id,entityName:'inventory_items',entityId:stock.id,action:tag}});
      throw sentinel;
    });
  } catch (error) { if (error!==sentinel) throw error; }
  expect('real transaction rollback of quantity and audit',Number((await lookup('inventoryItem',stock.id)).currentStock)===2 &&
    (await logs(tag,stock.id)).length===0);

  const date = mins => new Date(Date.now()+(420+mins)*60000).toISOString();
  const shift=await db.shift.create({data:{name:tag,startTime:date(-45).slice(11,16),endTime:date(60).slice(11,16)}});
  const assign={userId:users.CHEF.id,shiftId:shift.id,assignedDate:date(-45).slice(0,10)};
  const assignment=await post('schedule staff',M,'shift-assignments',assign);
  await post('duplicate shift',M,'shift-assignments',assign,409);
  const shiftPath='shift-assignments/'+assignment.id;
  await post('checkout without checkin',K,shiftPath+'/check-out',{},409);
  await post('other staff shift',W,shiftPath+'/check-in',{},403);
  const attendance=await race('employee check-in serialization',K,shiftPath+'/check-in',{},'201,409');
  expect('actual staff checkin',attendance.checkInTime && !attendance.outOfSchedule);
  const checkout=await post('scheduled checkout',K,shiftPath+'/check-out');
  await patch('correction requires reason',M,'attendance/'+attendance.id+'/correction',{checkOutTime:checkout.checkOutTime,reason:' '},422);
  await patch('manager correction',M,'attendance/'+attendance.id+'/correction',{checkOutTime:checkout.checkOutTime,reason:tag});
  expect('correction reason audited',(await logs('ATTENDANCE_CORRECTED',attendance.id))[0]?.newValues.reason===tag);
  await post('unassigned flag off',W,'attendance/check-in',{},403);
  process.env.ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN='true';
  const extra=await post('test-mode exception',W,'attendance/check-in');
  process.env.ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN='false';
  expect('unassigned exception retained',extra.outOfSchedule && !extra.shiftAssignmentId);
  await post('unassigned checkout',W,'attendance/'+extra.id+'/check-out');
  const res=await post('reservation',C,'reservations',{partySize:2,reservationTime:new Date(Date.now()+86400000).toISOString(),specialRequest:tag});
  expect('private reservation',!(await get('other reservations',B,'reservations/mine')).some(r=>r.id===res.id));
  await patch('customer cancellation grant pending',C,'reservations/'+res.id+'/cancel',{},403);
  const confirm='reservations/'+res.id+'/confirm';
  await patch('customer cannot use staff confirmation to cancel',C,confirm,{status:'CANCELLED'},403);
  await patch('confirmation cannot perform cancellation',M,confirm,{status:'CANCELLED'},422);
  const confirmations=await Promise.all([1,2].map(()=>send(M,'PATCH',confirm,{status:'CONFIRMED'})));
  expect('one staff confirmation and one audit',confirmations.map(r=>r.status).sort().join(',')==='200,409' &&
    (await logs('RESERVATION_CONFIRMED',res.id)).length===1);
  await patch('already confirmed',M,'reservations/'+res.id+'/confirm',{status:'CONFIRMED'},409);

  const [table,other]=tables, tableUrl='operations/tables/'+table.id, resolve='customer/qr/resolve';
  const assignments='operations/waiter-assignments';
  const assignTable={tableId:table.id,waiterId:users.WAITER.id,operationId:randomUUID(),expectedRosterVersion:0};
  const primary=await post('Manager assigns waiter',M,assignments,assignTable);
  const replayedAssignment=await post('replay assignment',M,assignments,assignTable);
  expect('one primary assignment audit',primary.id===replayedAssignment.id && (await logs('WAITER_TABLE_ASSIGNED',primary.id)).length===1);
  await get('no waiter roster',W,assignments,403);
  await get('no relief access before handoff','RELIEF',tableUrl,403);
  await post('second primary denied',M,assignments,{...assignTable,operationId:randomUUID()},409);
  const old=table.qrCodeToken;
  await post('inactive QR context',C,resolve,{qrToken:old},409);
  await post('malformed QR',C,resolve,{qrToken:123},400);
  await get('unassigned table',W,'operations/tables/'+other.id,403);
  await post('unassigned session open',W,'operations/sessions',{tableId:other.id},403);
  const otherSession=await post('manager opens second table',M,'operations/sessions',{tableId:other.id});
  await get('unassigned session read',W,'operations/sessions/'+otherSession.id,403);
  const allocate=(booking,t)=>'reservations/'+booking.id+'/table/'+t.id;
  await patch('occupied allocation refused',M,allocate(res,other),{},409);
  const bookConfirmed=async (partySize,reservationTime) => {
    const row=await post('allocation candidate',B,'reservations',{partySize,reservationTime,specialRequest:tag});
    await patch('confirm candidate',M,'reservations/'+row.id+'/confirm',{status:'CONFIRMED'});
    return row;
  };
  const tooLarge=await bookConfirmed(5,res.reservationTime);
  await patch('over-capacity allocation refused',M,allocate(tooLarge,table),{},409);
  const rival=await bookConfirmed(2,res.reservationTime);
  const seats=await Promise.all([res,rival].map(r=>send(M,'PATCH',allocate(r,table),{})));
  const seatCodes=seats.map(x=>x.status).sort().join(',');
  expect('one allocation for identical start',seatCodes==='200,409',seatCodes);
  const winner=seats.find(x=>x.status===200).data;
  await patch('repeat allocation',M,allocate(winner,table),{});
  expect('one allocation audit',(await logs('RESERVATION_TABLE_ALLOCATED',winner.id)).length===1);
  const laterBooking=await bookConfirmed(2,new Date(Date.parse(res.reservationTime)+60000).toISOString());
  await patch('different exact start remains free',M,allocate(laterBooking,table),{});
  const session=await race('single active session',W,'operations/sessions',
    {tableId:table.id,reservationId:winner.id,customerCount:2},'201,409');
  const sessionId=session.id;
  const rotation=await send(A,'POST','admin/tables/'+table.id+'/qr/rotate',{});
  expect('Admin rotation',rotation.status===200 && rotation.headers.get('cache-control')==='no-store',rotation.status);
  const qrToken=rotation.data.qrToken;
  const audit=await logs('TABLE_QR_ROTATED',table.id);
  expect('one rotation and redacted audit',qrToken && qrToken!==old && audit.length===1 &&
    [old,qrToken].every(t=>!JSON.stringify(audit).includes(t)));
  await post('old QR rejected',C,resolve,{qrToken:old},404);
  const context=await post('resolve occupied table',C,resolve,{qrToken},200);
  expect('correct QR context',context.session.id===sessionId && context.table.id===table.id && !JSON.stringify(context).includes(qrToken));
  const items=[{menuItemId:item.id,quantity:2}], payload={sessionId,qrToken,items};
  await post('unavailable order',C,'customer/orders',payload,422);
  await patch('show dish',M,availability,{isAvailable:true});
  await post('mismatched session',C,'customer/orders',{...payload,sessionId:otherSession.id},409);
  await post('unassigned staff order',W,'orders',{sessionId:otherSession.id,items},403);
  const recommendations=await get('customer recommendations',C,'customer/recommendations');
  expect('customer-safe menu projection',recommendations.every(m=>Object.keys(m).every(k=>['id','name','price','imageUrl'].includes(k))));
  await patch('attach recipe',M,menuPath+'/'+item.id,{recipeItems:ingredients.map(i=>({inventoryItemId:i.id,quantityRequired:1}))});
  const side=await post('second dish',M,menuPath,{categoryId:category.id,name:tag+'-side',price:7});
  const more=[...items,{menuItemId:side.id,quantity:1}];
  const otherOrder=await post('other table order',M,'orders',{sessionId:otherSession.id,items});
  await get('unassigned order',W,'orders/'+otherOrder.id,404);
  const order=await post('own QR order',C,'customer/orders',{...payload,items:more});
  const second=await post('shared session second customer',B,'customer/orders',payload);
  const own=await get('own list',C,'orders?sessionId='+sessionId);
  expect('customer order isolation',own.length===1 && own[0].id===order.id);
  await get('foreign order',B,'orders/'+order.id,404);
  await post('foreign cancellation',B,'customer/orders/'+order.id+'/cancel',{},404);
  await post('before preparation cancellation',B,'customer/orders/'+second.id+'/cancel');
  const line=order.orderItems.find(l=>l.menuItemId===item.id).id;
  const serve='orders/'+order.id+'/items/'+line+'/serve';
  const prep=id=>'kitchen/order-items/'+id+'/status';
  await post('not ready',W,serve,{},409);
  await patch('skip cooking rejected',K,prep(line),{status:'READY'},409);
  const reject={status:'REJECTED',rejectionReason:'  '+tag+'  '};
  const rejected=order.orderItems.find(l=>l.menuItemId===side.id).id;
  await patch('reject one pending line',K,prep(rejected),reject);
  const remaining=await lookup('order',order.id);
  const [event]=await logs('KITCHEN_ITEM_STATUS_CHANGED',rejected);
  expect('sibling active and audit complete',Number(remaining.totalAmount)===200 &&
    (await lookup('orderItem',line)).itemStatus==='PENDING' && remaining.status===order.status &&
    event.userId===users.CHEF.id && event.newValues.role===K && event.newValues.rejectionReason===tag &&
    event.oldValues.status==='PENDING' && event.newValues.status==='REJECTED' && !!event.createdAt);
  const removed=await post('extra pending order',C,'customer/orders',payload);
  await patch('Manager rejects last line',M,prep(removed.orderItems[0].id),reject);
  const terminal=await lookup('order',removed.id);
  expect('no active lines cancels order',terminal.status==='CANCELLED' && Number(terminal.totalAmount)===0);
  const balances=async()=>Promise.all(ingredients.map(async i=>Number((await lookup('inventoryItem',i.id)).currentStock)));
  expect('no debit before cooking',(await balances()).join() === '30,2');
  await post('prioritize pending',K,'kitchen/order-items/'+line+'/priority',{});
  const queue=await get('Chef queue',K,'kitchen/queue');
  expect('priority excludes rejected siblings',queue.some(o=>o.id===order.id && o.priority &&
    o.orderItems.length===1 && o.orderItems[0].priority));
  const start=id=>send(K,'PATCH',prep(id),{status:'COOKING'});
  const otherLine=otherOrder.orderItems[0].id;
  const rivals=await Promise.all([start(line),start(otherLine)]);
  const rivalCodes=rivals.map(x=>x.status).sort().join(',');
  expect('one cooking start on limited stock',rivalCodes==='200,409',rivalCodes);
  const loser=[line,otherLine][rivals.findIndex(x=>x.status===409)];
  const debits=id=>db.stockMovement.count({where:{orderItemId:id,movementType:'OUT_COOKING'}});
  expect('failed start rolls back both ingredients and status',(await balances()).join()==='28,0' &&
    (await lookup('orderItem',loser)).itemStatus==='PENDING' && await debits(loser)===0);
  await post('restock',M,stockPath+'/adjustments',{quantityDelta:16,reason:tag});
  const starts=await Promise.all([start(loser),start(loser)]);
  const codes=starts.map(r=>r.status).sort().join(',');
  expect('duplicate start debits once',codes==='200,409' && await debits(line)===2 && await debits(otherLine)===2 &&
    (await balances()).join()==='26,14',codes);
  await patch('no rejection after cooking',K,prep(line),reject,409);
  const conflictSession=await post('race table',M,'operations/sessions',{tableId:tables[2].id});
  const disputed=await post('race line',M,'orders',{sessionId:conflictSession.id,items});
  const conflictId=disputed.orderItems[0].id;
  const contenders=await Promise.all([start(conflictId),send(M,'PATCH',prep(conflictId),reject)]);
  const cooking=contenders[0].status===200;
  expect('cooking versus rejection one winner',contenders.map(r=>r.status).sort().join(',')==='200,409' &&
    (await lookup('orderItem',conflictId)).itemStatus===(cooking?'COOKING':'REJECTED') &&
    await debits(conflictId)===(cooking?2:0) && (await balances()).join()===(cooking?'24,12':'26,14'),
    contenders.map(r=>r.status).join(','));
  await post('during preparation cancellation',C,'customer/orders/'+order.id+'/cancel',{},409);
  await patch('chef ready',K,prep(line),{status:'READY'});
  const handoff=assignments+'/'+primary.id+'/reassign';
  const replacements=await Promise.all([1,2].map(()=>send(M,'POST',handoff,
    {waiterId:users.RELIEF.id,operationId:randomUUID()})));
  expect('one winner for competing handoffs',replacements.map(r=>r.status).sort().join(',')==='201,409');
  const nextWaiter=replacements.find(r=>r.status===201).data;
  const ended=await logs('WAITER_TABLE_ASSIGNMENT_ENDED',primary.id);
  const assigned=await logs('WAITER_TABLE_ASSIGNED',nextWaiter.id);
  expect('one correlated Manager handoff audit pair',ended.length===1 && assigned.length===1 &&
    ended[0].userId===users.MANAGER.id && assigned[0].userId===users.MANAGER.id &&
    assigned[0].newValues.previousId===primary.id && !!ended[0].newValues.operationId &&
    ended[0].newValues.operationId===assigned[0].newValues.operationId);
  const sameTransfer=await post('replay handoff',M,handoff,
    {waiterId:users.RELIEF.id,operationId:assigned[0].newValues.operationId});
  expect('handoff replay creates no duplicate audit',sameTransfer.id===nextWaiter.id &&
    (await logs('WAITER_TABLE_ASSIGNED',nextWaiter.id)).length===1 &&
    (await logs('WAITER_TABLE_ASSIGNMENT_ENDED',primary.id)).length===1);
  await get('outgoing table revoked',W,tableUrl,403);
  await get('outgoing session revoked',W,'operations/sessions/'+sessionId,403);
  await get('outgoing order revoked',W,'orders/'+order.id,404);
  const call='operations/sessions/'+sessionId+'/payment-call';
  await post('outgoing payment call denied',W,call,{},404);
  await post('outgoing serving revoked',W,serve,{},403);
  await post('outgoing ordering revoked',W,'orders',{sessionId,items},403);
  await patch('outgoing status change revoked',W,tableUrl+'/status',{status:'OCCUPIED'},403);
  await get('replacement owns order scope','RELIEF','orders/'+order.id);
  await patch('stale end denied',M,assignments+'/'+primary.id+'/end',{},409);
  const returned=await post('Manager returns service',M,assignments+'/'+nextWaiter.id+'/reassign',
    {waiterId:users.WAITER.id,operationId:randomUUID()});
  const history=(await get('Manager assignment history',M,assignments)).filter(r=>r.tableId===table.id);
  expect('preserved handoff history', history.length===3 && history.filter(r=>!r.endedAt).length===1 &&
    history.find(r=>!r.endedAt).id===returned.id && history.every(r=>r.rosterVersion===5));
  await post('billing before service',F,'bills',{sessionId},409);
  await post('whole line only',W,serve,{quantity:1},400);
  await race('concurrent whole line serving',W,serve,{},'200,200');
  await post('serve replay',W,serve,{},200);
  expect('one serving audit and served parent', (await logs('ORDER_ITEM_SERVED',line)).length===1 &&
    (await lookup('order',order.id)).status==='SERVED' && (await lookup('orderItem',line)).quantity===2);
  await patch('second table ready',K,prep(otherLine),{status:'READY'});
  await post('unassigned ready service',W,'orders/'+otherOrder.id+'/items/'+otherLine+'/serve',{},403);
  expect('untouched foreign line',(await lookup('orderItem',otherLine)).itemStatus==='READY');
  const signal=await race('concurrent payment calls',W,call,{},'201,201');
  expect('one assigned call reaches cashier',(await logs('PAYMENT_CALLED',sessionId)).length===1 &&
    (await get('cashier payment inbox',F,'operations/payment-calls')).some(r=>r.id===signal.id &&
      r.userId===users.WAITER.id && r.newValues.assignmentId===returned.id && r.newValues.orderIds.includes(order.id)));
  const bill=await race('one bill under contention',F,'bills',{sessionId},'201,409');
  const billPath='bills/'+bill.id, pay=billPath+'/payments', close=billPath+'/close';
  expect('bill excludes cancelled lines',Number(bill.finalAmount)===200);
  await post('paying QR rejected',C,resolve,{qrToken},409);
  const cash={paymentMethod:'CASH',amountPaid:25};
  const part=await replay('cash',F,pay,cash,{...cash,amountPaid:26});
  const equal=await post('another equal tender',F,pay,cash);
  expect('two legitimate equal partial payments',part.id!==equal.id &&
    await db.payment.count({where:{billId:bill.id,amountPaid:25}})===2);
  await post('partial cannot close',F,close,{},409);
  const payment=await race('single final payment',F,pay,{paymentMethod:'CASH',amountPaid:160},'201,409');
  expect('change and paid status',Number(payment.changeAmount)===10 && (await lookup('bill',bill.id)).status==='PAID');
  const snapshot=async()=>JSON.stringify(await Promise.all([lookup('bill',bill.id),lookup('diningSession',sessionId),
    lookup('table',table.id),db.auditLog.count({where:{userId:users.CASHIER.id}})]));
  await db.payment.update({where:{id:payment.id},data:{status:'REFUNDED'}});
  const prior=await snapshot();
  const unresolved=await post('unknown refund evidence',F,close,{},409);
  expect('unknown obligation leaves state intact',unresolved.code==='BILL_PAYMENT_HISTORY_INCONSISTENT' && prior===await snapshot());
  await db.payment.update({where:{id:payment.id},data:{status:'SUCCESS'}});
  await db.refund.create({data:{paymentId:payment.id,managerId:users.MANAGER.id,amount:1,reason:tag}});
  await post('net outstanding after a legacy refund',F,close,{},409);
  const reconciliation=(await get('Manager sees refund balance',M,billPath)).reconciliation;
  expect('actual refunds deducted once',Number(reconciliation.outstanding)===1 && Number(reconciliation.credited)===199);
  await race('collect exactly the remainder',F,pay,{paymentMethod:'CASH',amountPaid:1},'201,409');
  await race('concurrent close with legacy history',F,close,{},'200,200');
  const closed=await lookup('diningSession',sessionId);
  expect('single audited close',closed.status==='CLOSED' && closed.closedById===users.CASHIER.id &&
    (await logs('DINING_SESSION_CLOSED',sessionId)).length===1 && (await logs('TABLE_STATUS_CHANGED',table.id)).length===1);
  expect('linked reservation completed',(await lookup('reservation',winner.id)).status==='COMPLETED');
  // Disposable historical data for reporting only. No calls to the four
  // ungranted actions and no real-world transfer, verification or execution.
  const partial={paymentId:part.id,amount:5,reason:tag};
  const pending=await replay('refund request',F,'refund-requests',partial,{...partial,amount:6});
  const distinct=await post('distinct partial refund request',F,'refund-requests',partial);
  expect('two separate partial claims',pending.id!==distinct.id &&
    await db.refundRequest.count({where:{paymentId:part.id,status:'PENDING'}})===2);
  const today=new Date(Date.now()+7*3600000).toISOString().slice(0,10);
  const reportPath='analytics/revenue/overview?startDate='+today+'&endDate='+today;
  const totals=async()=> (await get('manager refund analytics',M,reportPath)).collected;
  const preReview=await totals();
  const sample={paymentId:equal.id,requesterId:users.CASHIER.id,reviewerId:users.MANAGER.id,
    amount:3,reason:tag,requestedAt:new Date(),reviewedAt:new Date()};
  await db.refundRequest.create({data:{...sample,status:'APPROVED'}});
  const reviewed=await totals();
  expect('approval has no cash effect',reviewed.periodRefundsIssued===preReview.periodRefundsIssued &&
    reviewed.netCollectedRevenue===preReview.netCollectedRevenue);
  await db.refundRequest.create({data:{...sample,status:'EXECUTED',executorId:users.CASHIER.id,
    executionReference:tag+'-synthetic',executedAt:new Date()}});
  const afterExecution=await totals();
  const net=(await get('post-close refund history',M,billPath)).reconciliation;
  expect('executed fixture counted once across bill and analytics',
    afterExecution.periodRefundsIssued===reviewed.periodRefundsIssued+3 &&
    afterExecution.netCollectedRevenue===reviewed.netCollectedRevenue-3 &&
    Number(net.refunded)===4 && Number(net.outstanding)===3,
    [reviewed.periodRefundsIssued,afterExecution.periodRefundsIssued,Number(net.refunded),Number(net.outstanding)]);
  const cleaning=await get('read cleaning version',W,tableUrl);
  expect('cleaning required',cleaning.status==='CLEANING');
  const clean={status:'AVAILABLE',expectedUpdatedAt:cleaning.updatedAt};
  await patch('missing cycle',W,tableUrl+'/status',{status:'AVAILABLE'},409);
  await patch('assigned cleaning',W,tableUrl+'/status',clean);
  const next=await post('reuse table',W,'operations/sessions',{tableId:table.id});
  const reusable=await snapshot();
  await post('old close replay',F,close,{},200);
  await patch('stale completion',W,tableUrl+'/status',clean,409);
  expect('new session unchanged',reusable===await snapshot() && (await lookup('diningSession',next.id)).status==='OPEN');

  // Exercise restaurant operations on the same run's records.
  const adminCategory = await post('Manager category',M,catPath,{name:tag+'-admin'});
  await patch('Manager category order',M,catPath+'/'+adminCategory.id,{displayOrder:7});
  const dish = await post('Manager dish',M,menuPath,{categoryId:adminCategory.id,name:tag+'-dish',price:50});
  const adminMenu = menuPath+'/'+dish.id;
  await patch('Manager dish details',M,adminMenu,{description:tag});
  await patch('Chef availability',K,adminMenu+'/availability',{isAvailable:false});
  await patch('Manager availability',M,adminMenu+'/availability',{isAvailable:true});
  await post('Manager receipt',M,'inventory/receipts',{supplierName:tag,details});
  await post('Manager adjustment',M,stockPath+'/adjustments',{quantityDelta:-1,reason:tag});
  const booking=await post('another reservation',B,'reservations',{partySize:2,reservationTime:new Date(Date.now()+172800000).toISOString(),specialRequest:tag});
  await patch('Manager confirms',M,'reservations/'+booking.id+'/confirm',{status:'CONFIRMED'});
  let cycle=next;
  for (const iteration of [1,2,3]) {
    const orderer = iteration===1 ? W : M;
    const manager=M;
    const placed=await post(orderer+' staff order',orderer,'orders',{sessionId:cycle.id,items:[...items,{menuItemId:dish.id,quantity:1}]});
    expect(manager+' two distinct lines',placed.orderItems.length===2);
    for (const [index,part] of placed.orderItems.entries()) {
      for (const status of ['COOKING','READY']) await patch(manager+' '+status,manager,prep(part.id),{status});
      await post(manager+' order served by waiter',W,'orders/'+placed.id+'/items/'+part.id+'/serve',{},200);
      expect('only last line advances parent', (await lookup('order',placed.id)).status===(index===0?'IN_PROGRESS':'SERVED'));
    }
    if (iteration===3) {
      const refundBill=await post('cashier starts final cycle',F,'bills',{sessionId:cycle.id});
      const code='bills/'+refundBill.id;
      const tender=await post('cashier collects',F,code+'/payments',{paymentMethod:'CASH',amountPaid:Number(refundBill.finalAmount)});
      const claim=await race('concurrent claims cannot exceed cash captured',F,'refund-requests',
        {paymentId:tender.id,amount:Number(refundBill.finalAmount),reason:tag},'201,409');
      const summary=await get('cashier bill detail',F,code);
      expect('cashier sees receipt without review history',summary.receiptLines.length===2 &&
        summary.reconciliation.state==='REFUND_OPEN' && !('refundRequests' in summary.payments[0]));
      const review=await get('Manager reconciliation',M,code);
      expect('Manager sees all transactions and refund status',review.payments[0].refundRequests.length===1 &&
        review.payments[0].refundRequests[0].status==='PENDING' && !Number(review.reconciliation.outstanding));
      const decisionPath='refund-requests/'+claim.id+'/decision';
      for (const who of [M,F,A]) await patch('no live review grant '+who,who,decisionPath,{decision:'APPROVED',note:tag},403);
      expect('Manager sees pending refund', (await get('Manager refund history',M,'refund-requests'))
        .some(r=>r.id===claim.id && r.status==='PENDING'));
      const frozen=await post('pending claim blocks closure',F,code+'/close',{},409);
      expect('pending refund preserved',frozen.code==='BILL_CLOSURE_REFUND_PENDING' &&
        (await lookup('diningSession',cycle.id)).status==='PAYING' && (await lookup('table',table.id)).status==='OCCUPIED');
      break;
    }
    const invoice=await post('cashier billing',F,'bills',{sessionId:cycle.id});
    const base='bills/'+invoice.id, original=Number(invoice.finalAmount);
    if(orderer===W) {
      const initial=await post('fixed amount request',F,base+'/discount-requests',{amount:1,reason:tag});
      const initialPath=base+'/discount-requests/'+initial.id;
      await patch('manager rejects discount',M,initialPath+'/decision',{decision:'REJECTED',reason:tag});
      await post('cannot apply rejection',F,initialPath+'/apply',{},409);
      const req=await race('one discount request',F,base+'/discount-requests',{percentage:10,reason:tag},'201,409');
      const path=base+'/discount-requests/'+req.id;
      await post('pending discount prevents payment',F,base+'/payments',{paymentMethod:'CASH',amountPaid:5},409);
      await patch('cashier cannot self-approve',F,path+'/decision',{decision:'APPROVED',reason:tag},403);
      const reviews=await Promise.all([1,2].map(()=>send(M,'PATCH',path+'/decision',{decision:'APPROVED',reason:tag})));
      expect('one manager decision',reviews.map(x=>x.status).sort().join(',')==='200,409');
      const own=await get('cashier checks own decision',F,base);
      expect('cashier sees own approval on original bill',own.discounts.some(d=>d.id===req.id && d.status==='APPROVED'));
      await post('reject amount substitution',F,path+'/apply',{amount:15},400);
      const updated=await race('one application',F,path+'/apply',{},'201,409');
      expect('reviewed terms only',Number(updated.finalAmount)===original*0.9 &&
        (await get('Manager discount history',M,'discount-requests')).some(r=>r.id===req.id && r.status==='APPLIED'));
      await post('cashier payment after application',F,base+'/payments',{paymentMethod:'CASH',amountPaid:original});
      await post('cashier closes discounted bill',F,base+'/close',{},200);
    } else {
      const promo=await post('authorize existing code',M,'promotions',{code:tag,discountAmount:5,
        startDate:new Date(Date.now()-60000).toISOString(),endDate:new Date(Date.now()+3600000).toISOString()});
      await post('cashier code without approval',F,base+'/promotion',{code:tag});
      await patch('deactivate for future transactions',M,'promotions/'+promo.id+'/active',{isActive:false});
      const split=await race('single direct split',F,base+'/split',{parts:[{amount:20,discountAmount:5},{amount:original-25}]},'201,409');
      const [first,last]=split.children.map(b=>'bills/'+b.id);
      const parent=await get('Manager original bill',M,base);
      const child=await get('Manager child bill',M,first);
      expect('bidirectional history and exact allocation',parent.status==='VOIDED' &&
        parent.history.some(h=>h.action==='BILL_SPLIT' && h.newValues.children.length===2) &&
        child.history.some(h=>h.action==='BILL_SPLIT_CHILD' && h.newValues.originalBillId===invoice.id) &&
        Number(child.reconciliation.outstanding)===20);
      await post('first part payment',F,first+'/payments',{paymentMethod:'CASH',amountPaid:20});
      await post('cannot close with unpaid sibling',F,first+'/close',{},409);
      await post('second part payment',F,last+'/payments',{paymentMethod:'CASH',amountPaid:original-25});
      const pair=await Promise.all([first,last].map(p=>send(F,'POST',p+'/close',{})));
      expect('siblings close once with coherent replay',pair.every(r=>r.status===200) &&
        pair[0].data.billId===pair[1].data.billId && (await logs('DINING_SESSION_CLOSED',cycle.id)).length===1);
    }
    const version=(await get(manager+' reads cleaning table',manager,tableUrl)).updatedAt;
    await patch('prior cleaning cycle rejected',manager,tableUrl+'/status',clean,409);
    await patch(manager+' completes cleaning',manager,tableUrl+'/status',{status:'AVAILABLE',expectedUpdatedAt:version});
    cycle=await post('Manager opens new session',M,'operations/sessions',{tableId:table.id});
  }
  for (const role of [M,F,W]) {
    const slot=await post('Manager schedules '+role,M,'shift-assignments',{...assign,userId:users[role].id});
    await post('assigned in '+role,role,'shift-assignments/'+slot.id+'/check-in');
    await post('assigned out '+role,role,'shift-assignments/'+slot.id+'/check-out');
  }
  await patch('Manager correction',M,'attendance/'+attendance.id+'/correction',{checkOutTime:checkout.checkOutTime,reason:tag});
  process.env.ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN='true';
  for (const role of [M,F,K]) {
    const special=await post('unassigned in '+role,role,'attendance/check-in');
    await post('unassigned out '+role,role,'attendance/'+special.id+'/check-out');
  }
  const roster=await get('Manager employee roster',M,'staff');
  expect('system accounts excluded',!roster.some(u=>u.id===users.ADMIN.id) && roster.some(u=>u.id===users.WAITER.id));
  const leave=await db.leaveRequest.create({data:{userId:users.WAITER.id,reason:tag,startDate:new Date(),endDate:new Date()}});
  await patch('Manager leave decision',M,'leave-requests/'+leave.id+'/decision',{decision:'APPROVED',note:tag});
  await patch('stale leave decision denied',M,'leave-requests/'+leave.id+'/decision',{decision:'REJECTED'},409);
  for(const ingredient of ingredients) {
    const ledger=await get('full fixture ledger',M,'inventory/items/'+ingredient.id+'/movements');
    const actual=Number((await lookup('inventoryItem',ingredient.id)).currentStock);
    const expected=ledger.reduce((sum,m)=>sum+(m.movementType==='OUT_COOKING'?-1:1)*Number(m.quantity),0);
    expect('movement reconciliation',actual===expected && actual>=0,[actual,expected,ledger.length]);
  }
  const audits=await get('system metadata only',A,'admin/audit-logs');
  expect('audit payloads excluded',audits.items.length>0 && audits.items.every(e=>!('newValues' in e || 'oldValues' in e)));
  process.env.ATTENDANCE_ALLOW_OUT_OF_SHIFT_CHECKIN='false';
  let attempts=0, limit;
  const creates=await Promise.all([1,2].map(()=>send(M,'POST',assignments,
    {...assignTable,tableId:other.id,operationId:randomUUID()})));
  expect('one winner for competing creates',creates.map(r=>r.status).sort().join(',')==='201,409');
  const extraAssignment=creates.find(r=>r.status===201).data;
  let duplicateBlocked=false;
  try {
    await db.$transaction(async tx=>{
      await tx.tableWaiterAssignment.create({data:{
        tableId:other.id,waiterId:users.RELIEF.id,assignedById:users.MANAGER.id,
      }});
      throw Error('unexpected duplicate primary');
    });
  } catch(error) { if(error.code!=='P2002') throw error; duplicateBlocked=true; }
  expect('partial index rejects a second active waiter',duplicateBlocked);
  await post('new assignment serves the second table',W,'orders/'+otherOrder.id+'/items/'+otherLine+'/serve',{},200);
  const otherBill=await post('second table bill',F,'bills',{sessionId:otherSession.id});
  const priced=await post('server priced reservation',C,'reservations',{partySize:2,
    reservationTime:new Date(Date.now()+86400000).toISOString(),preOrderItems:[{menuItemId:item.id,quantity:4000}]});
  expect('deposit stays pending with no payment',Number(priced.depositAmount)===Number(item.price)*2000 && priced.depositStatus==='PENDING');
  const otherPay='bills/'+otherBill.id+'/payments';
  const transfer={paymentMethod:'BANK_TRANSFER',receivingAccount:tag,amountPaid:50,transactionCode:tag+'-pending'};
  await post('numeric bank reference rejected',F,otherPay,{...transfer,transactionCode:123},400);
  await post('empty bank reference rejected',F,otherPay,{...transfer,transactionCode:'  '},422);
  const pendingTransfer=await race('one submission for a duplicate reference',F,otherPay,transfer,'201,409');
  const verification='payments/'+pendingTransfer.id+'/transfer-verification';
  for(const role of [A,M,F,W,K,C]) {
    await patch('ungranted verification denied '+role,role,verification,{status:'FAILED',note:'test only'},403);
  }
  await post('pending credit still reserves capacity',F,otherPay,
    {...transfer,amountPaid:Number(otherBill.finalAmount),transactionCode:tag+'-extra'},422);
  const unchanged=await lookup('payment',pendingTransfer.id);
  expect('one pending submission, no bank verification or bill credit',unchanged.status==='PENDING' &&
    !unchanged.transferVerifiedAt && !unchanged.transferVerifiedById && (await lookup('bill',otherBill.id)).status==='UNPAID' &&
    (await logs('BANK_TRANSFER_SUBMITTED',pendingTransfer.id)).length===1);
  const ends=await Promise.all([1,2].map(()=>send(M,'PATCH',assignments+'/'+extraAssignment.id+'/end',{})));
  expect('one manual end and one termination audit',ends.map(r=>r.status).sort().join(',')==='200,409' &&
    (await logs('WAITER_TABLE_ASSIGNMENT_ENDED',extraAssignment.id)).length===1);
  await post('outdated empty roster version rejected',M,assignments,
    {...assignTable,tableId:other.id,operationId:randomUUID()},409);
  await get('terminated waiter loses access',W,'operations/tables/'+other.id,403);
  do { limit=await send(B,'POST',resolve,{qrToken:randomUUID()}); attempts++; }
  while (attempts<32 && limit.status===404);
  expect('QR user limit and retry header',attempts===31 && limit.status===429 && Number(limit.headers.get('retry-after'))>0,attempts);
  return {'inventory/receipts/:id':receipt.id,'inventory/items/:id':stock.id,'inventory/items/:id/movements':stock.id,'admin/users/:id':users.TARGET.id,
    'catalog/menu-items/:id':item.id,'operations/tables/:id':table.id,'operations/sessions/:id':sessionId,
    'orders/:id':order.id,'bills/:id':bill.id};
}
