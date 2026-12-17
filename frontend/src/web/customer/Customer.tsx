import {useEffect,useState} from 'react'
import {CalendarDays, ChefHat, LogOut, Menu, ShoppingBag, QrCode} from 'lucide-react'
import {api,menu,money,useAction,useData,when,type Dish,type Order,type Profile} from '../api'
import {Feedback,Loading,Photo} from '../Common'
import {ClientLocaleProvider,useClientLocale} from './ClientLocaleContext'
import Home from './HomePage'
import MenuPage from './MenuPage'
import Reservations from './Reservations'

type Props={user:Profile|null;view:string;logout:()=>void;qr:string}
type Context={table:{id:string;tableNumber:string};session:{id:string};qrToken:string}
export type Selection={menuItemId:string;quantity:number}
export default function Customer(props:Props){
  return <ClientLocaleProvider><ClientLayout {...props}/></ClientLocaleProvider>
}
function ClientLayout({user,view,logout,qr}:Props){
  const {t,toggleLocale,locale}=useClientLocale()
  const [expanded,setExpanded]=useState(false)
  const [table,setTable]=useState<Context>()
  const [token,setToken]=useState(qr)
  const [cart,setCart]=useState<Record<string,number>>({})
  const [added,setAdded]=useState('')
  const action=useAction()
  const catalog=useData('catalog',async()=>({dishes:await menu(),categories:await api<{id:string;name:string}[]>('catalog/categories')}))
  const rows=(catalog.data?.dishes||[]).filter(d=>cart[d.id]>0)
  const items=rows.map(d=>({menuItemId:d.id,quantity:cart[d.id]}))
  const change=(dish:Dish,n:number)=>setCart(old=>({...old,[dish.id]:Math.min(100,Math.max(0,(old[dish.id]||0)+n))}))
  const count=items.reduce((sum,row)=>sum+row.quantity,0)
  const total=rows.reduce((sum,d)=>sum+Math.round(Number(d.price)*100)*cart[d.id],0)/100
  const links=[['home',t('Trang chủ','Home')],['menu',t('Thực đơn','Menu')],['about',t('Giới thiệu','About Us')],
    ['reservation',t('Đặt bàn','Reservation')],['orders',t('Đơn của tôi','My orders')],['bookings',t('Lịch đặt','My bookings')]]
  useEffect(()=>{setExpanded(false);setAdded('')},[view])
  useEffect(()=>{if(qr){setToken(qr);setTable(undefined)}},[qr])
  const guest=<div className="panel stack"><p>Sign in to use your table or manage your own bookings.</p><a className="action" href="#login">Sign in or register</a></div>
  function cartPage(){
    return <div className="wrap stack"><h1 className="font-serif text-3xl font-bold row"><ShoppingBag className="text-orange-500"/>Your cart</h1>
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        <section className="stack lg:col-span-2">
          {!rows.length&&<div className="panel">Your cart is empty. <a href="#menu" className="text-orange-700 underline">Explore menu</a></div>}
          {rows.map(d=><article className="panel row" key={d.id}><div className="w-20 h-20 overflow-hidden rounded-xl"><Photo dish={d}/></div>
            <div className="flex-1"><b>{d.name}</b><p>{money(d.price)}</p></div>
            <button className="minor" aria-label={'Remove one '+d.name} onClick={()=>change(d,-1)}>−</button>
            {cart[d.id]}<button className="minor" aria-label={'Add one '+d.name} onClick={()=>change(d,1)}>+</button></article>)}
        </section>
        <aside className="panel stack">
          <h2 className="title">Table order</h2><p className="row justify-between">Total <b>{money(total)}</b></p>
          {!user?guest:<>
            {table?<div className="row">Table {table.table.tableNumber}<button className="minor" onClick={()=>setTable(undefined)}>Change table</button></div>:
            <form className="stack" onSubmit={e=>{e.preventDefault();void action.run(async()=>{
              const ctx=await api<Omit<Context,'qrToken'>>('customer/qr/resolve','POST',{qrToken:token})
              setTable({...ctx,qrToken:token});setToken('')
            },'Table verified.')}}>
              <label className="stack">Table QR token<input className="field" type="password" autoComplete="off" value={token} onChange={e=>setToken(e.target.value)} required maxLength={512}/></label>
              <button className="minor" disabled={action.busy}><QrCode size={18}/>Verify table</button>
            </form>}
            <Feedback {...action}/>
            <button className="action" disabled={action.busy||!table||!count} onClick={()=>table&&action.run(async()=>{
              await api('customer/orders','POST',{sessionId:table.session.id,qrToken:table.qrToken,items})
              setCart({});location.hash='orders'
            },'Order sent.')}>Place order</button>
          </>}
          <a href="#reservation" className="minor"><CalendarDays size={16}/>Reserve with pre-order</a>
        </aside>
      </div>
    </div>
  }
  function content(){
    if(!view||view==='home'||view==='about')return <Home about={view==='about'}/>
    if(!catalog.data)return <Loading resource={catalog}/>
    if(view==='cart')return cartPage()
    if(view==='reservation'||view==='bookings'||view==='orders'){
      if(!user)return <div className="wrap">{guest}</div>
      if(view==='orders')return <Orders/>
      return <Reservations list={view==='bookings'} items={items} total={total} clear={()=>setCart({})}/>
    }
    return <MenuPage menuItems={catalog.data.dishes} menuCategories={catalog.data.categories}
      addItem={(dish,n)=>{change(dish,n);setAdded(dish.name)}} loggedIn={!!user}/>
  }
  return <div className="min-h-screen bg-[#fffaf2] text-stone-900">
    <header className="sticky top-0 z-40 border-b border-stone-200/70 bg-white/95 backdrop-blur">
      <div className="mx-auto flex h-20 max-w-7xl items-center justify-between px-5 sm:px-8 lg:px-12">
        <a className="row" href="#home"><ChefHat size={38} className="text-orange-500"/><span className="leading-tight"><strong className="block font-serif text-lg tracking-wide">ROMS</strong>
          <small className="block text-[10px] font-bold uppercase tracking-[0.15em] text-orange-500">Restaurant</small></span></a>
        <nav className={expanded?'absolute top-full left-0 right-0 grid gap-4 p-6 bg-white shadow-lg':'hidden items-center gap-5 lg:flex'}>
          {links.map(([id,label])=><a key={id} href={'#'+id} className={'text-sm font-semibold hover:text-orange-500 '+((view||'home')===id?'text-orange-500':'text-stone-600')}>{label}</a>)}
        </nav>
        <div className="row"><button onClick={toggleLocale} className="rounded-full border px-3 py-1 text-xs uppercase">{locale}</button>
          <a href="#cart" className="row text-orange-600" aria-label="Cart"><ShoppingBag size={20}/>{count}</a>
          {user?<button onClick={logout} title={user.fullName} aria-label="Sign out"><LogOut size={19}/></button>:<a href="#login" className="text-sm font-bold">{t('Đăng nhập','Login')}</a>}
          <button className="lg:hidden" onClick={()=>setExpanded(!expanded)} aria-label="Navigation"><Menu/></button>
        </div>
      </div>
      {added&&view==='menu'&&<div role="status" className="text-center bg-orange-50 py-2 text-sm">{added} · <a href="#cart" className="underline">View cart ({count})</a></div>}
    </header>
    {content()}
  </div>
}

function Orders(){
  const orders=useData('orders',()=>api<Order[]>('orders'),5000)
  const action=useAction(orders.reload)
  return <div className="max-w-2xl mx-auto px-4 py-12 stack"><h1 className="font-serif text-2xl font-bold">My orders</h1>
    <Feedback {...action}/>
    {!orders.data?<Loading resource={orders}/>:!orders.data.length?<p>No orders yet.</p>:orders.data.map(o=>
      <article key={o.id} className="rounded-3xl border border-stone-100 bg-white p-6 shadow-sm sm:p-8 stack">
        <div className="row justify-between"><strong>{o.orderCode} · Table {o.session.table.tableNumber}</strong><span className="text-orange-700">{o.status}</span></div>
        <p className="muted">{when(o.createdAt)}</p>
        {o.orderItems.map(l=><div className="row justify-between" key={l.id}><span>{l.quantity} × {l.menuItem.name}</span><b>{l.itemStatus}</b></div>)}
        <strong>{money(o.totalAmount)}</strong>
        {['CREATED','CONFIRMED'].includes(o.status)&&o.orderItems.every(l=>['PENDING','REJECTED'].includes(l.itemStatus))&&
          <button className="minor" disabled={action.busy} onClick={()=>confirm('Cancel this order?')&&action.run(()=>api('customer/orders/'+o.id+'/cancel','POST'),'Order cancelled.')}>Cancel order</button>}
      </article>)}
  </div>
}
