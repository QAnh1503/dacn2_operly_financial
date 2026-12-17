import { useState } from 'react'
import { Banknote, Printer, Split, WalletCards } from 'lucide-react'
import { api, money, useAction, when } from '../api'
import { Feedback, Modal } from '../Common'
import { submitIntent, type Bill, type Refund } from './billing'

const amountField={type:'number',className:'field w-full',min:0.01,max:9999999999.99,step:0.01,required:true}
const actions={cash:'Record cash',bank:'Record pending transfer',refund:'Request refund',promotion:'Apply code',
  discount:'Request discount',split:'Split bill',close:'Close visit'}

export default function Checkout({bill:b,actor,refresh,choose,refunds}:{
  bill:Bill;actor:string;refresh:()=>void;choose:(id:string)=>void;refunds:Refund[]
}){
  const act=useAction(refresh)
  const [dialog,open]=useState<keyof typeof actions>()
  const [paymentId,select]=useState('')
  const [parts,count]=useState(2)
  const path='bills/'+b.id
  const due=b.reconciliation.outstanding
  const hasRequest=b.discounts.some(d=>['PENDING','APPROVED'].includes(d.status))
  const collect=b.session.status==='PAYING'&&b.reconciliation.state==='OUTSTANDING'&&!hasRequest&&Number(due)>0
  const untouched=collect&&!b.payments.length&&b.status==='UNPAID'
  const discount=Number(b.discountAmount)>0
  async function submit(fields:FormData){
    const value=(name:string)=>String(fields.get(name)??'').trim()
    const amount=Number(value('amount'))
    const reason=value('reason')
    switch(dialog){
      case 'cash': await submitIntent(actor,path+'/payments',{paymentMethod:'CASH',amountPaid:amount});break
      case 'bank': await api(path+'/payments','POST',{paymentMethod:'BANK_TRANSFER',amountPaid:amount,
        receivingAccount:value('account'),transactionCode:value('reference')});break
      case 'refund': await submitIntent(actor,'refund-requests',{paymentId,amount,reason});break
      case 'promotion': await api(path+'/promotion','POST',{code:value('code')});break
      case 'discount': await api(path+'/discount-requests','POST',{[value('unit')]:amount,reason});break
      case 'split': {
        const allocation=Array.from({length:parts},(_,i)=>({amount:Number(value('part'+i)),discountAmount:Number(value('discount'+i))}))
        const total=(key:'amount'|'discountAmount')=>allocation.reduce((n,p)=>n+Math.round(p[key]*100),0)
        if(total('amount')!==Math.round(Number(b.finalAmount)*100)||total('discountAmount')!==Math.round(Number(b.discountAmount)*100))
          throw Error('Allocate the full net total and discount across the parts.')
        const result=await api<{children:{id:string}[]}>(path+'/split','POST',{parts:allocation})
        choose(result.children[0].id)
        break
      }
      case 'close': await api(path+'/close','POST');break
    }
    open(undefined)
  }
  return <>
    <section className="panel stack min-w-0">
      <div className="row justify-between"><h2 className="title break-all">Table {b.session.table.tableNumber}</h2>
        <button className="minor" onClick={()=>window.print()}><Printer size={15}/>Print bill</button></div>
      <div className="stack pos-receipt">
        <header className="muted break-all">Bistro POS · Table {b.session.table.tableNumber}<br/>{b.billCode} · {when(b.createdAt)}<br/>{b.status} · {b.session.status}</header>
        {b.receiptLines?<div>
          <div className="grid grid-cols-[1fr_45px_95px] border-b border-slate-100 py-3 text-xs uppercase text-slate-500">
            <span>Item</span><span>Qty</span><span className="text-right">Amount</span>
          </div>
          {b.receiptLines.map((l,i)=><div key={i} className="grid grid-cols-[1fr_45px_95px] gap-y-1 py-3 text-sm">
            <b>{l.menuItem.name}</b><span>{l.quantity}</span><span className="text-right">{money(l.quantity*Number(l.unitPrice))}</span>
          </div>)}
        </div>:<p className="muted">Split bill · Amount allocation only</p>}
        <div className="border-t border-dashed border-slate-300 pt-4 stack text-sm">
          <p className="row justify-between">Subtotal <b>{money(b.subtotalAmount)}</b></p>
          <p className="row justify-between">Discount <b>{money(b.discountAmount)}</b></p>
          <p className="row justify-between text-xl font-bold">Total <span>{money(b.finalAmount)}</span></p>
          {b.payments.map(p=><p key={p.id}>{p.paymentMethod} · {p.status} · {money(p.amountPaid)}<br/>
            {when(p.createdAt)} · Change {money(p.changeAmount)}</p>)}
          <p className="row justify-between">Outstanding <b>{due===null?'Unavailable':money(due)}</b></p>
          <b>{b.reconciliation.state}</b>
        </div>
      </div>
      {b.discounts.map(d=><div key={d.id} className="stack text-sm">
        <p>Discount · {d.status} · {d.terms.percentage?d.terms.percentage+'%':money(d.terms.amount??'0')} {d.terms.reason}</p>
        {d.status==='APPROVED'&&<button className="minor" disabled={act.busy}
          onClick={()=>act.run(()=>api(path+'/discount-requests/'+d.id+'/apply','POST'),'Approved discount applied.')}>Apply approved discount</button>}
      </div>)}
    </section>
    <section className="stack min-w-0">
      <div className="panel stack">
        <h2 className="font-bold">Payment</h2>
        {!dialog&&<Feedback {...act}/>}
        {collect&&<>
          <button className="action" onClick={()=>open('cash')}><Banknote size={16}/>Cash</button>
          <button className="minor" onClick={()=>open('bank')}><WalletCards size={16}/>Bank transfer</button>
        </>}
        {untouched&&b.receiptLines&&<button className="minor" onClick={()=>open('split')}><Split size={16}/>Split bill</button>}
        {untouched&&!discount&&<>
          <button className="minor" onClick={()=>open('promotion')}>Promotion code</button>
          <button className="minor" onClick={()=>open('discount')}>Special discount</button>
        </>}
        {b.session.status==='PAYING'&&b.status==='PAID'&&b.reconciliation.state==='RECONCILED'&&
          <button className="action" onClick={()=>open('close')}>Close visit</button>}
        {hasRequest&&<p className="muted">Resolve the discount request before collecting payment.</p>}
        <p className="muted">Transfers stay pending until verified. Manager bank verification is unavailable.</p>
      </div>
      <div className="panel stack">
        <h2 className="font-bold">Refunds</h2>
        {b.payments.map(p=><div key={p.id} className="stack text-sm">
          {refunds.filter(r=>r.paymentId===p.id).map(r=><p key={r.id}>{money(r.amount)} · {r.status} · {r.reason}</p>)}
          {p.status==='SUCCESS'&&<button className="minor" onClick={()=>{select(p.id);open('refund')}}>
            Refund from {money(p.amountPaid)} · {when(p.createdAt)}</button>}
        </div>)}
        <p className="muted">Requests require Manager approval. Approval and Cashier execution are currently unavailable.</p>
      </div>
    </section>
    {dialog&&<Modal title={actions[dialog]} onClose={()=>{if(!act.busy)open(undefined)}}>
      <form className="stack" onSubmit={e=>{
        e.preventDefault()
        const fields=new FormData(e.currentTarget)
        void act.run(()=>submit(fields),dialog==='refund'?'Refund request submitted.':dialog==='bank'?'Transfer recorded as pending.':'Bill updated.')
      }}>
        <p className="muted break-all">{b.billCode} · {money(b.finalAmount)}</p>
        {dialog==='discount'&&<select className="field" aria-label="Discount unit" name="unit">
          <option value="amount">VND</option><option value="percentage">Percent</option></select>}
        {['cash','bank','discount','refund'].includes(dialog)&&<label>Amount<input {...amountField} name="amount"
          defaultValue={dialog==='bank'||dialog==='cash'?due??'':undefined}/></label>}
        {dialog==='bank'&&<>
          <p>Record transfer information only. Credit verification is unavailable.</p>
          <input className="field" name="account" required maxLength={128} placeholder="Receiving account"/>
          <input className="field" name="reference" required maxLength={200} placeholder="Transaction reference"/>
        </>}
        {dialog==='promotion'&&<input className="field" name="code" required maxLength={200} placeholder="Promotion code"/>}
        {(dialog==='discount'||dialog==='refund')&&<textarea className="field" name="reason" maxLength={1000} placeholder="Reason" required/>}
        {dialog==='split'&&<>
          <p>Allocate {money(b.finalAmount)} net and {money(b.discountAmount)} discount.</p>
          {Array.from({length:parts},(_,i)=><div key={i} className="grid grid-cols-2 gap-2">
            <label>Part {i+1} net<input {...amountField} name={'part'+i}/></label>
            {discount&&<label>Discount<input {...amountField} min={0} name={'discount'+i}/></label>}
          </div>)}
          <div className="row"><button className="minor" type="button" onClick={()=>count(parts+1)}>Add part</button>
            {parts>2&&<button className="minor" type="button" onClick={()=>count(parts-1)}>Remove part</button>}</div>
        </>}
        {dialog==='close'&&<p>Close this visit once all bills have been settled?</p>}
        <Feedback {...act}/>
        <button className="action" disabled={act.busy}>{actions[dialog]}</button>
      </form>
    </Modal>}
  </>
}
