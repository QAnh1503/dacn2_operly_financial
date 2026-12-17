import { useCallback, useEffect, useRef, useState } from 'react'

export type Role = 'CUSTOMER'|'CHEF'|'WAITER'|'CASHIER'|'ADMIN'
export type Profile = {id:string; fullName:string; phone:string; email?:string; role:Role; permissions:string[]}
export type Dish = {id:string; name:string; price:string; imageUrl?:string; description?:string; category:{id:string;name:string};isAvailable:boolean}
export type Table = {id:string; tableNumber:string; floor:number; capacity:number; status:string; updatedAt:string;
  diningSessions:{id:string;sessionCode:string;status:string;customerCount:number}[]}
export type Line = {id:string;quantity:number;itemStatus:string;menuItem:{name:string};notes?:string;priority?:boolean;unitPrice:string}
export type Order = {id:string;orderCode:string;status:string;totalAmount:string;createdAt:string;sessionId:string;
  session:{table:{tableNumber:string}};orderItems:Line[];priority?:boolean}

export function money(value:string|number) {
  return Number(value).toLocaleString('vi-VN',{maximumFractionDigits:2})+' ₫'
}
export const when=(v:string)=>new Date(v).toLocaleString('en-GB',{timeZone:'Asia/Ho_Chi_Minh',dateStyle:'medium',timeStyle:'short'})
export const message=(error:unknown)=>error instanceof Error?error.message:'Could not complete the request.'
let refresh:Promise<unknown>|undefined
export async function api<T=unknown>(path:string, method='GET', body?:unknown, key?:string):Promise<T> {
  const send=()=>fetch('/role-api/'+path,{method,cache:'no-store',headers:{'Content-Type':'application/json',
    'X-ROMS-Web':'1',...(key?{'Idempotency-Key':key}:{})},body:method==='GET'?undefined:JSON.stringify(body??{})})
  let res=await send()
  if(res.status===401 && !['auth/login','auth/register','auth/refresh','auth/logout'].includes(path)){
    try{
      refresh ??= api('auth/refresh','POST').finally(()=>{refresh=undefined})
      await refresh
      res=await send()
    }catch(e){
      if(e instanceof SessionExpired) window.dispatchEvent(new Event('roms-expired'))
      throw e
    }
  }
  const data=await res.json()
  if(!res.ok){
    if(res.status===401 && path==='auth/refresh') throw new SessionExpired('Please sign in again.')
    throw new Error(data.message||'Request declined')
  }
  return data as T
}
class SessionExpired extends Error {}

export async function menu(){
  const all:Dish[]=[]
  for(let page=1;;page++){
    const response=await api<{data:Dish[];pagination:{pageCount:number}}>('catalog/menu-items?pageSize=100&page='+page)
    all.push(...response.data)
    if(page>=response.pagination.pageCount)return all
  }
}

export function useData<T>(key:string, load:()=>Promise<T>, interval=0){
  const loader=useRef(load)
  loader.current=load
  const [version,setVersion]=useState(0)
  const [state,setState]=useState<{key:string;data?:T;error?:string}>({key:''})
  const reload=useCallback(()=>setVersion(v=>v+1),[])
  useEffect(()=>{
    let cancelled=false
    let timer:number|undefined
    async function run(){
      try{
        const data=await loader.current()
        if(!cancelled)setState({key,data})
      }catch(e){if(!cancelled)setState({key,error:message(e)})}
      if(!cancelled && interval) timer=window.setTimeout(run,interval)
    }
    if(key)void run()
    return ()=>{cancelled=true;window.clearTimeout(timer)}
  },[key,version,interval])
  return {data:key===state.key?state.data:undefined,error:key===state.key?state.error:undefined,reload}
}

export function useAction(reload?:()=>void){
  const lock=useRef(false)
  const [busy,setBusy]=useState(false)
  const [error,setError]=useState('')
  const [notice,setNotice]=useState('')
  const run=async(work:()=>Promise<unknown>,success:string)=>{
    if(lock.current)return
    lock.current=true
    setBusy(true);setError('');setNotice('')
    try{await work();setNotice(success)}
    catch(e){setError(message(e))}
    finally{lock.current=false;setBusy(false);reload?.()}
  }
  return {run,busy,error,notice}
}
