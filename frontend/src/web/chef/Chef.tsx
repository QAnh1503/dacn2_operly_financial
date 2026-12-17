import { useState } from 'react'
import { ChefHat, Flag, Search } from 'lucide-react'
import ChefSidebar from './ChefSidebar'
import { api, menu, useAction, useData, when, type Dish, type Order, type Profile } from '../api'
import { Feedback, Loading, Modal } from '../Common'

type Ingredient={id:string;itemName:string;unit:string;currentStock:string;minAlertThreshold:string}
const columns=[['PENDING','Incoming'],['COOKING','In Progress'],['READY','Window']]
const tabs=['dashboard','queue','menu','inventory','analytics']

export default function Chef({user,view,logout}:{user:Profile;view:string;logout:()=>void}){
  const page=tabs.includes(view)?view:'dashboard'
  const [query,search]=useState('')
  const [dialog,open]=useState<{id:string;name:string;ingredient:boolean}>()
  const queue=useData('queue',()=>api<Order[]>('kitchen/queue'),5000)
  const inventory=useData('ingredients',()=>api<Ingredient[]>('inventory/items'),15000)
  const catalog=useData('menu',menu)
  const [hidden,setHidden]=useState<Dish[]>([])
  const act=useAction(()=>{queue.reload();inventory.reload()})
  const matches=(...fields:string[])=>fields.join(' ').toLowerCase().includes(query.trim().toLowerCase())
  const requires=(p:string)=>user.permissions.includes(p)
  const update=(id:string,status:string,reason?:string)=>api('kitchen/order-items/'+id+'/status','PATCH',{status,rejectionReason:reason})
  function tickets(){
    if(!queue.data)return <Loading resource={queue}/>
    return <div className="grid lg:grid-cols-3 gap-6">
      {columns.map(([status,label])=>{
        const cards=queue.data!.map(order=>({...order,orderItems:order.orderItems.filter(l=>
          l.itemStatus===status&&matches(l.menuItem.name,order.orderCode,order.session.table.tableNumber))})).filter(o=>o.orderItems.length)
        return <section className="stack" key={status}>
          <div className="row justify-between"><h2 className="text-xl font-serif font-bold text-slate-900">{label}</h2>
            <b className="grid place-items-center w-6 h-6 rounded-full bg-amber-500 text-white text-xs">{cards.length}</b></div>
          {!cards.length&&<p className="muted">No tickets in this queue.</p>}
          {cards.map(o=><article key={o.id} className={'bg-white rounded-2xl shadow-sm border-l-4 overflow-hidden '+(o.priority?'border-red-500':'border-amber-400')}>
            <header className="border-b border-slate-100 px-5 py-4">
              <b>Table {o.session.table.tableNumber}</b><p className="muted break-all">{o.orderCode} · {when(o.createdAt)}</p>
            </header>
            {o.orderItems.map(l=><div className="stack p-4 border-b border-slate-100" key={l.id}>
              <strong className="row">{l.priority&&<Flag size={16} className="text-red-600"/>}{l.quantity} × {l.menuItem.name}</strong>
              {l.notes&&<p className="muted">{l.notes}</p>}
              {requires('KITCHEN_MANAGE')&&status!=='READY'&&<div className="row">
                {!l.priority?<button disabled={act.busy} className="minor" onClick={()=>act.run(()=>api('kitchen/order-items/'+l.id+'/priority','POST'),'Prioritized.')}>Prioritize</button>:<b className="text-red-600">Priority</b>}
                {status==='PENDING'&&<button className="minor" disabled={act.busy} onClick={()=>open({id:l.id,name:l.menuItem.name,ingredient:false})}>Reject</button>}
                <button className="action" disabled={act.busy} onClick={()=>act.run(()=>update(l.id,status==='PENDING'?'COOKING':'READY'),status==='PENDING'?'Cooking started.':'Ready for service.')}>
                  {status==='PENDING'?'Start cooking':'Mark ready'}</button>
              </div>}
            </div>)}
          </article>)}
        </section>
      })}
    </div>
  }
  function stock(){
    if(!inventory.data)return <Loading resource={inventory}/>
    const rows=inventory.data.filter(i=>matches(i.itemName))
    return <section className="panel stack">{!rows.length&&<p>No matching ingredients.</p>}
      {rows.map(i=><article key={i.id} className="row justify-between border-b border-slate-100 py-3">
        <b>{i.itemName}</b><span className={Number(i.currentStock)<=Number(i.minAlertThreshold)?'text-red-700':''}>{i.currentStock} {i.unit}</span>
        <button className="minor" disabled={act.busy} onClick={()=>open({id:i.id,name:i.itemName,ingredient:true})}>Report unavailable</button>
      </article>)}</section>
  }
  function dishes(){
    if(!catalog.data)return <Loading resource={catalog}/>
    const rows=[...catalog.data,...hidden.filter(d=>!catalog.data!.some(m=>m.id===d.id))].filter(d=>matches(d.name))
    return <section className="panel stack"><p className="muted">Available dishes and dishes hidden in this view. The public catalog omits other unavailable dishes.</p>
      {!rows.length&&<p>No matching dishes.</p>}
      {rows.map(d=><article className="row justify-between border-b border-slate-100 py-3" key={d.id}>
        <b>{d.name}</b><span>{d.category.name}</span>
        {requires('MENU_AVAILABILITY_MANAGE')&&<button className="minor" disabled={act.busy} onClick={()=>act.run(async()=>{
          const row=await api<Dish>('catalog/manage/menu-items/'+d.id+'/availability','PATCH',{isAvailable:!d.isAvailable})
          setHidden(old=>[...old.filter(x=>x.id!==d.id),...(row.isAvailable?[]:[row])])
          catalog.reload()
        },'Menu availability saved.')}>{d.isAvailable?'Mark unavailable':'Make available'}</button>}
      </article>)}</section>
  }
  return <div className="flex min-h-screen bg-[#f8f9fa] text-slate-800 font-sans">
    <ChefSidebar view={page} name={user.fullName} logout={logout}/>
    <main className="min-w-0 flex-1">
      <nav className="lg:hidden flex flex-wrap gap-3 p-4 text-sm bg-white">{tabs.map(t=><a href={'#'+t} key={t}>{t}</a>)}<button onClick={logout}>Sign out</button></nav>
      <header className="bg-white border-b border-slate-200 px-5 py-3 row justify-between">
        <label className="row"><Search size={16}/><input className="field" type="search" placeholder="Search orders, dishes, or stock" value={query} onChange={e=>search(e.target.value)}/></label>
        <span className="row"><ChefHat size={18}/>{user.fullName}</span>
      </header>
      <div className="wrap stack"><h1 className="font-serif text-3xl font-bold text-slate-900">{({dashboard:'Kitchen Dashboard',queue:'Kitchen Queue',menu:'Service Menu',inventory:'Inventory',analytics:'AI Analytics'} as Record<string,string>)[page]}</h1>
        <Feedback {...act}/>
        {page==='dashboard'&&queue.data&&<div className="grid sm:grid-cols-3 gap-4">{columns.map(([status,label])=>
          <a className="panel" href="#queue" key={status}>{label}<p className="title mt-2">{queue.data?.flatMap(o=>o.orderItems).filter(l=>l.itemStatus===status).reduce((n,l)=>n+l.quantity,0)}</p></a>)}</div>}
        {page==='inventory'?stock():page==='menu'?dishes():page==='analytics'?<p>The Chef role has no analytics permission.</p>:tickets()}
      </div>
    </main>
    {dialog&&<Modal title={dialog.name} onClose={()=>open(undefined)}>
      <form className="stack" onSubmit={e=>{e.preventDefault()
        const reason=String(new FormData(e.currentTarget).get('reason')).trim()
        if(!reason)return
        void act.run(async()=>{
          if(dialog.ingredient)await api('inventory/items/'+dialog.id+'/unavailable','POST',{reason})
          else await update(dialog.id,'REJECTED',reason)
          open(undefined)
        },dialog.ingredient?'Ingredient reported.':'Line rejected.')
      }}>
        <label className="stack">Reason<input className="field" required pattern=".*\S.*" name="reason" maxLength={500}/></label>
        <Feedback error={act.error}/><button disabled={act.busy} className="action">{dialog.ingredient?'Send report':'Confirm rejection'}</button>
      </form>
    </Modal>}
  </div>
}
