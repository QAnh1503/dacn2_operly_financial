'use client'

import {useEffect,useState} from 'react'
import {api,useData,type Profile} from './api'
import {Loading} from './Common'
import LoginPage from './LoginPage'
import Chef from './chef/Chef'
import Waiter from './waiter/Waiter'
import Cashier from './cashier/Cashier'
import Admin from './admin/Admin'
import Customer from './customer/Customer'

export default function Workspace(){
  const session=useData('profile',()=>api<Profile|null>('auth/me'))
  const [view,setView]=useState('')
  const [qr,setQr]=useState('')
  const [signingOut,setSigningOut]=useState(false)
  useEffect(()=>{
    function route(){
      const hash=window.location.hash.slice(1)
      if(hash.startsWith('qr=')){
        setQr(new URLSearchParams(hash).get('qr')||'')
        history.replaceState(null,'',location.pathname+'#cart')
        setView('cart')
      }else setView(hash)
      window.scrollTo(0,0)
    }
    function expired(){location.replace('/web#login');location.reload()}
    route()
    window.addEventListener('hashchange',route)
    window.addEventListener('roms-expired',expired)
    return ()=>{window.removeEventListener('hashchange',route);window.removeEventListener('roms-expired',expired)}
  },[])
  const user=session.data
  const logout=async()=>{
    setSigningOut(true)
    try{await api('auth/logout','POST')}
    finally{window.location.replace('/web#login');window.location.reload()}
  }
  const done=()=>{location.hash=qr?'cart':'';session.reload()}
  function screen(){
    if(signingOut)return <p role="status" className="p-6 text-slate-500">Signing out…</p>
    if(user===undefined)return <Loading resource={session}/>
    if(!user && view==='login')return <LoginPage done={done} close={()=>{location.hash='menu'}}/>
    const props={user,logout,view}
    if(!user||user.role==='CUSTOMER')return <Customer key={user?.id||'guest'} {...props} qr={qr}/>
    if(user.role==='CHEF')return <Chef {...props} user={user}/>
    if(user.role==='WAITER')return <Waiter {...props} user={user}/>
    if(user.role==='CASHIER')return <Cashier {...props} user={user}/>
    if(user.role==='ADMIN')return <Admin {...props} user={user}/>
    return <section className="wrap stack"><p>Workspace unavailable for this account.</p><button className="minor" onClick={logout}>Sign out</button></section>
  }
  return <div className="roms-web">{screen()}</div>
}
