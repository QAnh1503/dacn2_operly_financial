import { useState } from 'react'
import { Bell, LogOut, RefreshCw, Search } from 'lucide-react'
import { api, money, useAction, useData, when, type Profile, type Table } from '../api'
import { Feedback, Loading } from '../Common'
import CashierSidebar from './CashierSidebar'
import Checkout from './Checkout'
import type { Bill, Refund } from './billing'

type Call={entityId:string;createdAt:string;newValues:{tableId:string}}
export default function Cashier({user,view,logout}:{user:Profile;view:string;logout:()=>void}){
  const page=['tables','history-refund'].includes(view)?view:'checkout'
  const [id,choose]=useState('')
  const [query,search]=useState('')
  const desk=useData('pos',async()=>{
    const [tables,calls,bills,refunds]=await Promise.all([api<Table[]>('operations/tables'),
      api<Call[]>('operations/payment-calls'),api<Bill[]>('bills'),api<Refund[]>('refund-requests/mine')])
    return {tables,calls,bills,refunds}
  },10000)
  const details=useData(id,()=>api<Bill>('bills/'+id),10000)
  const refresh=()=>{desk.reload();details.reload()}
  const act=useAction(refresh)
  const match=(s:string)=>s.toLowerCase().includes(query.trim().toLowerCase())
  function show(billId:string){choose(billId);location.hash='checkout'}
  function content(){
    if(!desk.data)return <Loading resource={desk}/>
    const {tables,calls,bills,refunds}=desk.data
    const history=page==='history-refund'
    const rows=bills.filter(b=>(history||b.session.status==='PAYING'&&b.status!=='VOIDED')&&match(b.billCode+' '+b.session.table.tableNumber))
    const billList=<section className="panel stack">
      <h2 className="font-bold">{history?'Bill history':'Open bills'}</h2>
      {!rows.length&&<p className="muted">No matching bills.</p>}
      {rows.map(b=><button key={b.id} className={'text-left text-sm break-all p-3 rounded-xl '+(id===b.id?'bg-orange-50':'hover:bg-slate-100')}
        onClick={()=>show(b.id)}>
        <b>Table {b.session.table.tableNumber} · {money(b.finalAmount)}</b><br/>{b.billCode}
        <p className="muted">{b.status} · {when(b.createdAt)}</p>
      </button>)}
    </section>
    if(history)return <div className="grid md:grid-cols-2 gap-4">{billList}
      <section className="panel self-start stack"><h2 className="title">My refund requests</h2>
        {!refunds.length&&<p className="muted">No requests.</p>}
        {refunds.map(r=>{
          const bill=bills.find(b=>b.payments.some(p=>p.id===r.paymentId))
          return <div key={r.id} className="stack border-b pb-4 border-slate-200"><b>{r.status} · {money(r.amount)}</b>
            <span>{when(r.requestedAt)} · {r.reason} {r.reviewNote}</span>
            {bill&&<button className="minor break-all" onClick={()=>show(bill.id)}>{bill.billCode}</button>}
          </div>
        })}
        <p className="muted">Approval and execution permissions are pending deployment.</p>
      </section></div>
    const create=(sessionId:string)=>act.run(async()=>{
      const result=await api<{id:string}>('bills','POST',{sessionId})
      show(result.id)
    },'Bill created.')
    if(page==='tables')return <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
      {!tables.length&&<p className="muted">No tables.</p>}
      {tables.filter(t=>match(t.tableNumber)).map(t=><section className="panel stack" key={t.id}>
        <b>Table {t.tableNumber} · Floor {t.floor}</b><p>{t.status}</p>
        {t.diningSessions.map(s=>s.status==='OPEN'?
          <button className="action" key={s.id} disabled={act.busy} onClick={()=>create(s.id)}>Create bill</button>:
          bills.filter(b=>b.sessionId===s.id&&b.status!=='VOIDED').map(b=>
            <button className="minor break-all" key={b.id} onClick={()=>show(b.id)}>{b.billCode}</button>))}
      </section>)}
    </div>
    return <div className="grid grid-cols-1 items-start gap-4 xl:grid-cols-[minmax(230px,.9fr)_minmax(320px,1.25fr)_280px]">
      <div className="stack">
        <section className="panel stack">
          <h2 className="row font-bold"><Bell size={18}/>Payment requests</h2>
          {!calls.length&&<p className="muted">No pending calls.</p>}
          {calls.map(c=>{
            const table=tables.find(t=>t.id===c.newValues.tableId)?.tableNumber
            return table&&match(table)?<button className="minor flex-col" key={c.entityId} disabled={act.busy}
              onClick={()=>create(c.entityId)}>Table {table} · Create bill<span className="muted">{when(c.createdAt)}</span></button>:null
          })}
        </section>{billList}
      </div>
      {!id?<p className="panel muted">Select a payment request or open bill.</p>:!details.data?<Loading resource={details}/>:
        <Checkout key={id} actor={user.id} bill={details.data} refunds={refunds} refresh={refresh} choose={show}/>}
    </div>
  }
  return <div className="flex min-h-screen bg-[#f8fafc] text-slate-800">
    <CashierSidebar view={page}/>
    <main className="flex-1 min-w-0">
      <header className="row min-h-[76px] border-b border-slate-200 bg-white p-4 xl:px-6">
        <h1 className="title">{page==='tables'?'Tables & Areas':page==='checkout'?'Checkout':'History & Refunds'}</h1>
        <label className="row"><Search size={15}/><input type="search" className="field" placeholder="Find table or bill" value={query} onChange={e=>search(e.target.value)}/></label>
        <button className="minor" aria-label="Refresh" onClick={refresh}><RefreshCw size={16}/></button>
        <span className="ml-auto">{user.fullName}</span><button aria-label="Sign out" onClick={logout}><LogOut size={18}/></button>
      </header>
      <nav className="lg:hidden p-4 flex gap-4 flex-wrap"><a href="#tables">Tables</a><a href="#checkout">Checkout</a><a href="#history-refund">History & Refunds</a></nav>
      <div className="stack p-4 xl:p-5"><Feedback {...act}/>{content()}</div>
    </main>
  </div>
}
