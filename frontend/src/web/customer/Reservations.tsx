import {useState} from 'react'
import {api,money,useAction,useData,when} from '../api'
import {Feedback,Loading} from '../Common'
import type {Selection} from './Customer'

type Booking={id:string;reservationTime:string;partySize:number;status:string;depositAmount:string;depositStatus:string;specialRequest?:string}

export default function Reservations({list,items,total,clear}:{list:boolean;items:Selection[];total:number;clear:()=>void}){
  const mine=useData(list?'mine':'',()=>api<Booking[]>('reservations/mine'),15000)
  const [date,setDate]=useState('')
  const [party,setParty]=useState('2')
  const [include,setInclude]=useState(true)
  const [request,setRequest]=useState('')
  const [availability,setAvailability]=useState<number>()
  const action=useAction()
  const details={partySize:Number(party),reservationTime:date+':00+07:00'}
  return <div className="wrap stack">
    <h1 className="font-serif text-3xl font-bold sm:text-4xl">{list?'My reservations':'Reserve & Pre-Order'}</h1>
    {list?<><Feedback {...action}/>{!mine.data?<Loading resource={mine}/>:!mine.data.length?<p>No bookings yet.</p>:mine.data.map(b=>
      <details key={b.id} className="panel" open><summary>{when(b.reservationTime)} · {b.partySize} guests · {b.status}</summary>
        <div className="mt-3 stack"><p>{b.specialRequest}</p>
          {Number(b.depositAmount)>0?<p>Deposit {money(b.depositAmount)} · {b.depositStatus}. Deposit payment and refund are unavailable without a linked reservation payment.</p>:<p>No deposit required.</p>}
          {b.status==='PENDING'&&<p className="muted">Online cancellation is unavailable pending authorization.</p>}
        </div></details>)}</>:
    <form className="grid gap-8 lg:grid-cols-3" onSubmit={e=>{e.preventDefault()
      const check=(e.nativeEvent as SubmitEvent).submitter?.getAttribute('value')==='check'
      void action.run(async()=>{
        if(check){
          const result=await api<{tables:unknown[]}>('reservations/availability?partySize='+party+'&reservationTime='+encodeURIComponent(details.reservationTime))
          setAvailability(result.tables.length);return
        }
        await api('reservations','POST',{...details,specialRequest:request.trim()||undefined,preOrderItems:include?items:[]})
        if(include)clear()
        setAvailability(undefined);setDate('');setRequest('');location.hash='bookings'
      },check?'Availability checked.':'Reservation requested.')
    }}>
      <section className="panel stack lg:col-span-2">
        <label className="stack">Date and time · Asia/Ho_Chi_Minh<input className="field" type="datetime-local" name="reservationTime" required value={date} onChange={e=>{setDate(e.target.value);setAvailability(undefined)}}/></label>
        <label className="stack">Guests<input className="field" type="number" min="1" max="50" required value={party} onChange={e=>{setParty(e.target.value);setAvailability(undefined)}}/></label>
        <label className="stack">Special request<textarea className="field" maxLength={2000} value={request} onChange={e=>setRequest(e.target.value)}/></label>
        <button className="minor" value="check" disabled={action.busy}>Check availability</button>
        {availability!==undefined&&<p>{availability} matching tables now. Availability is provisional.</p>}
      </section>
      <aside className="panel stack">
        <h2 className="title">Pre-order</h2>
        {items.length?<label><input type="checkbox" checked={include} onChange={e=>setInclude(e.target.checked)}/> Include cart · {money(total)}</label>:<a className="minor" href="#menu">Choose dishes</a>}
        <p className="muted">A 50% deposit applies above 300,000 ₫. The restaurant calculates the amount. Online deposit payment is unavailable.</p>
        <Feedback {...action}/>
        <button className="action" disabled={action.busy}>Request reservation</button>
      </aside>
    </form>}
  </div>
}
