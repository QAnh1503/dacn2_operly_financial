import { api } from '../api'

export type Bill = {
  id:string; billCode:string; sessionId:string; finalAmount:string; discountAmount:string; subtotalAmount:string
  status:string; createdAt:string; session:{status:string;table:{tableNumber:string}}
  reconciliation:{state:string;outstanding:string|null;pending:string|null}
  payments:{id:string;paymentMethod:string;amountPaid:string;changeAmount:string;status:string;createdAt:string}[]
  receiptLines:{quantity:number;unitPrice:string;menuItem:{name:string}}[]|null
  discounts:{id:string;status:string;terms:{amount?:string;percentage?:string;reason?:string}}[]
}
export type Refund={id:string;paymentId:string;reason:string;amount:string;status:string;requestedAt:string;reviewNote?:string}

// One logical submission per tab. Retain the UUID across reloads and ambiguous
// responses. Only the digest and UUID are stored, never the request contents.
export async function submitIntent(actor:string,path:string,body:object){
  const bytes=new TextEncoder().encode(JSON.stringify([actor,path,body]))
  const digest=new Uint8Array(await crypto.subtle.digest('SHA-256',bytes))
  const slot='roms.intent.'+Array.from(digest).join('.')
  const key=sessionStorage.getItem(slot)??crypto.randomUUID()
  sessionStorage.setItem(slot,key)
  await api(path,'POST',body,key)
  sessionStorage.removeItem(slot)
}
