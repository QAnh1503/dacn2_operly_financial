import { useEffect, useRef, type ReactNode } from 'react'
import { X } from 'lucide-react'

export function Feedback({error,notice,busy}:{error?:string;notice?:string;busy?:boolean}){
  if(error)return <p role="alert" className="rounded-xl bg-red-50 text-red-800 p-3 text-sm">{error}</p>
  return notice||busy?<p role="status" className="rounded-xl bg-emerald-50 text-emerald-900 p-3 text-sm">{busy?'Saving…':notice}</p>:null
}
export function Loading({resource}:{resource:{error?:string;reload:()=>void}}){
  return resource.error?<div className="stack p-4"><Feedback error={resource.error}/><button className="minor" onClick={resource.reload}>Try again</button></div>
    :<p role="status" className="p-6 text-slate-500">Loading…</p>
}
export function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:ReactNode}){
  const ref=useRef<HTMLDialogElement>(null)
  useEffect(()=>{const d=ref.current!;d.showModal();return ()=>d.close()},[])
  return <dialog ref={ref} onCancel={onClose} aria-label={title}>
    <div className="row justify-between mb-4"><h2 className="title">{title}</h2><button aria-label="Close" onClick={onClose}><X/></button></div>{children}
  </dialog>
}
export function Photo({dish}:{dish:{imageUrl?:string;name:string}}){
  return <img className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
    src={dish.imageUrl||'/web-images/default-dish.jpg'} alt={dish.name} referrerPolicy="no-referrer"
    onError={e=>{e.currentTarget.src='/web-images/default-dish.jpg'}}/>
}
