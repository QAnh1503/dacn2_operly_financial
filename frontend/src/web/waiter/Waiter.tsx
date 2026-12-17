import { useState } from 'react'
import { BellRing, Clock, LogOut, Plus, Users, UtensilsCrossed } from 'lucide-react'
import { api, menu, money, useAction, useData, when, type Order, type Profile, type Table } from '../api'
import { Feedback, Loading } from '../Common'

type Shift = {id:string; assignedDate:string; shift:{name:string;startTime:string;endTime:string}
  attendances:{checkInTime?:string;checkOutTime?:string}[]}
type Booking = {id:string;tableId:string;status:string;reservationTime:string;partySize:number;guestName:string}

function Attendance(){
  const shifts=useData('shifts',()=>api<Shift[]>('shift-assignments'))
  const act=useAction(shifts.reload)
  return <section className="stack"><h1 className="title">Attendance</h1>
    <Feedback {...act}/>
    {!shifts.data?<Loading resource={shifts}/>:!shifts.data.length?<p>No shifts assigned.</p>:shifts.data.map(s=>{
      const entry=s.attendances[0]
      const step=entry?.checkInTime?'out':'in'
      return <article key={s.id} className="panel row justify-between">
        <div><b>{s.shift.name} · {s.assignedDate.slice(0,10)}</b>
          <p>{s.shift.startTime} – {s.shift.endTime}</p>
          {entry?.checkInTime&&<p className="muted">Arrived {when(entry.checkInTime)}</p>}
          {entry?.checkOutTime&&<p className="muted">Left {when(entry.checkOutTime)}</p>}
        </div>
        {!entry?.checkOutTime&&<button className="action" disabled={act.busy} onClick={()=>act.run(
          ()=>api('shift-assignments/'+s.id+'/check-'+step,'POST'),'Checked '+step+'.')}>Check {step}</button>}
      </article>
    })}
  </section>
}

function GuestCheckIn({table,reload}:{table:Table;reload:()=>void}){
  const bookings=useData(table.id,async()=>(await api<Booking[]>('reservations/mine'))
    .filter(b=>b.tableId===table.id&&b.status==='CONFIRMED'),15000)
  const [reservation,select]=useState('')
  const booking=bookings.data?.find(b=>b.id===reservation)
  const act=useAction(reload)
  return <form className="stack" onSubmit={e=>{
    e.preventDefault()
    const customerCount=Number(new FormData(e.currentTarget).get('guests'))
    void act.run(()=>api('operations/sessions','POST',{tableId:table.id,customerCount,reservationId:booking?.id}),'Guests checked in.')
  }}>
    {!bookings.data?<Loading resource={bookings}/>:<label className="stack">Booking
      <select className="field" value={reservation} onChange={e=>select(e.target.value)}>
        <option value="">Walk-in</option>
        {bookings.data.map(b=><option key={b.id} value={b.id}>{when(b.reservationTime)} · {b.guestName} ({b.partySize})</option>)}
      </select>
    </label>}
    <label className="stack">Guests<input key={reservation} type="number" className="field" name="guests" required
      min="1" max={Math.min(50,table.capacity)} defaultValue={booking?.partySize??1}/></label>
    <button className="action" disabled={act.busy||!bookings.data||!!reservation&&!booking}>Check in guests</button>
    <Feedback {...act}/>
  </form>
}

type Item={menuItemId:string;quantity:number;notes:string}
function Ticket({session,reload}:{session:Table['diningSessions'][number];reload:()=>void}){
  const orders=useData(session.id,()=>api<Order[]>('orders?sessionId='+session.id),4000)
  const dishes=useData('dishes',menu)
  const [draft,setDraft]=useState<Item[]>([])
  const act=useAction(()=>{orders.reload();reload()})
  const available=dishes.data?.filter(d=>d.isAvailable&&!draft.some(l=>l.menuItemId===d.id))
  return <div className="stack">
    <p className="muted">{session.sessionCode} · {session.customerCount} guests · {session.status}</p>
    <Feedback {...act}/>
    {!orders.data?<Loading resource={orders}/>:<>
      {session.status==='OPEN'&&<><form className="stack" onSubmit={e=>{
        e.preventDefault()
        const fields=new FormData(e.currentTarget)
        const menuItemId=String(fields.get('dish'))
        if(!available?.some(d=>d.id===menuItemId))return
        setDraft([...draft,{menuItemId,quantity:Number(fields.get('quantity')),notes:String(fields.get('notes')).trim()}])
        e.currentTarget.reset()
      }}>
        {!available?<Loading resource={dishes}/>:<select required name="dish" className="field w-full" aria-label="Dish" defaultValue="">
          <option value="" disabled>Select a dish</option>
          {available.map(d=><option key={d.id} value={d.id}>{d.name} · {money(d.price)}</option>)}
        </select>}
        <div className="row">
          <input className="field w-20" type="number" name="quantity" defaultValue="1" min="1" max="100" required aria-label="Quantity"/>
          <input className="field flex-1" name="notes" aria-label="Notes" placeholder="Kitchen notes" maxLength={500}/>
          <button className="minor" disabled={!available?.length||act.busy}><Plus size={15}/> Add dish</button>
        </div>
      </form>
      {draft.map(l=><div key={l.menuItemId} className="row justify-between">{l.quantity} × {dishes.data?.find(d=>d.id===l.menuItemId)?.name} {l.notes}
        <button className="minor" disabled={act.busy} onClick={()=>setDraft(draft.filter(row=>l!==row))}>Remove</button></div>)}
      {!!draft.length&&<button className="action" disabled={act.busy} onClick={()=>act.run(async()=>{
        await api('orders','POST',{sessionId:session.id,items:draft})
        setDraft([])
      },'Sent to kitchen.')}>Send order</button>}</>}
      {!orders.data.length&&<p className="muted">No orders for this visit.</p>}
      {orders.data.map(o=><article className="stack border-t border-slate-200 pt-4" key={o.id}>
        <p className="muted">{o.orderCode} · {o.status}</p>
        {o.orderItems.map(l=><div className="row justify-between" key={l.id}>
          <div><b>{l.quantity} × {l.menuItem.name}</b><p className="muted">{l.itemStatus} {l.notes}</p></div>
          {l.itemStatus==='READY'&&<button className="action" disabled={act.busy} onClick={()=>act.run(
            ()=>api('orders/'+o.id+'/items/'+l.id+'/serve','POST'),'Line served.')}>Serve line</button>}
        </div>)}
      </article>)}
      {!!orders.data.length&&session.status==='OPEN'&&<button disabled={act.busy} className="minor" onClick={()=>act.run(
        ()=>api('operations/sessions/'+session.id+'/payment-call','POST'),'Cashier notified.')}><BellRing size={16}/> Call for payment</button>}
    </>}
  </div>
}

export default function Waiter({user,view,logout}:{user:Profile;view:string;logout:()=>void}){
  const tables=useData('tables',()=>api<Table[]>('operations/tables'),5000)
  const [id,choose]=useState('')
  const table=tables.data?.find(t=>t.id===id)
  const visit=table?.diningSessions[0]
  const act=useAction(tables.reload)
  return <>
    <header className="border-b border-amber-100 bg-white"><div className="wrap row justify-between">
      <b className="font-serif text-2xl text-amber-600">Flavoro</b>
      <nav className="row"><a className="minor" href="#tables"><UtensilsCrossed size={16}/> Tables</a>
        <a className="minor" href="#attendance"><Clock size={16}/> Attendance</a></nav>
      <div className="row">{user.fullName}<button aria-label="Sign out" onClick={logout}><LogOut size={18}/></button></div>
    </div></header>
    <main className="wrap">{view==='attendance'?<Attendance/>:<div className="grid gap-6 lg:grid-cols-2">
      <section className="stack">
        <h1 className="font-serif font-bold text-3xl">Assigned tables</h1>
        <Feedback {...act}/>
        {!tables.data?<Loading resource={tables}/>:!tables.data.length?<p>No active assignments.</p>:
          <div className="grid sm:grid-cols-2 gap-4">{tables.data.map(t=>
            <button className={'panel stack text-left '+(t.id===id?'ring-2 ring-amber-500':'')} key={t.id} onClick={()=>choose(t.id)}>
              <b className="break-all">Table {t.tableNumber}</b>
              <span className="row muted"><Users size={16}/> {t.capacity} seats · Floor {t.floor}</span>
              <span className={t.status==='AVAILABLE'?'text-emerald-700':'text-amber-700'}>{t.status}</span>
            </button>)}</div>}
        <p className="muted">Table merging and splitting are unavailable. The server has no table transfer operation.</p>
      </section>
      <section className="panel stack self-start">
        {!table?<p className="muted">Select an assigned table to view service.</p>:<>
          <h2 className="title break-all">Table {table.tableNumber}</h2>
          {visit?<Ticket key={visit.id} session={visit} reload={tables.reload}/>:table.status==='AVAILABLE'?
            <GuestCheckIn key={table.id} table={table} reload={tables.reload}/>:table.status==='CLEANING'?
            <button className="action" disabled={act.busy} onClick={()=>act.run(()=>api('operations/tables/'+table.id+'/status','PATCH',
              {status:'AVAILABLE',expectedUpdatedAt:table.updatedAt}),'Table cleaned.')}>Finish cleaning</button>:<p>{table.status}</p>}
        </>}
      </section>
    </div>}</main>
  </>
}
