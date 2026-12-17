import { useState } from 'react'
import { ChevronRight, FileText, LogOut, ShieldCheck, Users } from 'lucide-react'
import { api, useAction, useData, when, type Profile } from '../api'
import { Feedback, Loading, Modal } from '../Common'

type Permission={code:string;name:string;description?:string}
type Role={id:string;name:string;_count:{users:number};rolePermissions:{permission:Permission}[]}
type Account={id:string;phone:string;email?:string;fullName:string;role:Role;isActive:boolean;updatedAt:string}
type Audit={id:string;action:string;entityName:string;userId?:string;entityId?:string;createdAt:string}
type Page<T>={items:T[];page:number;pageSize:number;total?:number}
const nav=[{id:'users',name:'User management',Icon:Users},{id:'permissions',name:'Roles & permissions',Icon:ShieldCheck},
  {id:'audit',name:'System audit log',Icon:FileText}]
const card='bg-gray-900 border border-gray-800 rounded-xl p-5 stack break-words'

function Pager({result,change}:{result:Page<unknown>;change:(n:number)=>void}){
  const more=result.total===undefined?result.items.length===result.pageSize:result.page*result.pageSize<result.total
  return <div className="row justify-between">
    <button className="minor" disabled={result.page===1} onClick={()=>change(result.page-1)}>Previous</button>
    <p>Page {result.page} {result.total!==undefined&&'· '+result.total+' users'}</p>
    <button className="minor" disabled={!more} onClick={()=>change(result.page+1)}>Next</button>
  </div>
}

function AuditLog(){
  const [page,change]=useState(1)
  const result=useData(String(page),()=>api<Page<Audit>>('admin/audit-logs?page='+page))
  if(!result.data)return <Loading resource={result}/>
  return <div className={card}>
    <button className="minor justify-self-start" onClick={result.reload}>Refresh logs</button>
    {!result.data.items.length&&<p>No events on this page.</p>}
    {result.data.items.map(row=><article key={row.id} className="border-b border-gray-800 pb-3 text-sm break-all">
      <div className="row justify-between"><b className="text-orange-400">{row.action}</b>{when(row.createdAt)}</div>
      <p>{row.entityName} {row.entityId}</p><p className="text-gray-400">Actor · {row.userId||'Unspecified'}</p>
    </article>)}
    <Pager result={result.data} change={change}/>
  </div>
}

function Roles({roles}:{roles:Role[]}){
  const catalog=useData('permissions',()=>api<Permission[]>('admin/permissions'))
  return <div className="stack">
    <p className="p-4 rounded-xl bg-orange-500/10 text-orange-200">Read only. Stored grants can differ from effective access.
      Replacing permission mappings requires separate authorization.</p>
    <div className="grid md:grid-cols-2 gap-4">
      {roles.map(role=><details key={role.id} className={card}>
        <summary><strong>{role.name}</strong> · {role._count.users} users · {role.rolePermissions.length} grants</summary>
        {role.rolePermissions.map(({permission:p})=><p className="break-all text-sm text-gray-300" key={p.code}>{p.code}</p>)}
      </details>)}
    </div>
    {!catalog.data?<Loading resource={catalog}/>:<section className={card}>
      <h2 className="title">Permission catalog ({catalog.data.length})</h2>
      {catalog.data.map(p=><p key={p.code} className="text-sm break-all"><b className="text-orange-400">{p.code}</b> · {p.name}</p>)}
    </section>}
  </div>
}

function AccountDetail({id,self,roles,close,refresh}:{id:string;self:string;roles:Role[];close:()=>void;refresh:()=>void}){
  const path='admin/users/'+id
  const result=useData(id,()=>api<Account>(path))
  const act=useAction(()=>{result.reload();refresh()})
  const account=result.data
  const [next,choose]=useState('')
  return <Modal title="Account details" onClose={close}>
    {!account?<Loading resource={result}/>:<div className="stack break-words">
      <b>{account.fullName}</b>
      <p>{account.phone}{account.email?' · '+account.email:''}<br/>{account.role.name} · {account.isActive?'Active':'Inactive'}</p>
      <p className="muted">Updated {when(account.updatedAt)}</p>
      {self===id||account.role.name==='MANAGER'?<p>This account is protected.</p>:<>
        <button className="minor" disabled={act.busy} onClick={()=>act.run(
          ()=>api(path+'/active','PATCH',{isActive:!account.isActive}),'Account status saved.')}>
          {account.isActive?'Deactivate account':'Activate account'}
        </button>
        <label className="stack">Change account role
          <select name="role" className="field" value={next} onChange={e=>choose(e.target.value)}>
            <option value="">Choose a role</option>
            {roles.filter(r=>r.name!=='MANAGER'&&r.id!==account.role.id).map(r=>
              <option key={r.id} value={r.id}>{r.name}</option>)}
          </select>
        </label>
        <button className="action" disabled={!next||act.busy} onClick={()=>act.run(async()=>{
          await api(path+'/role','PATCH',{roleId:next})
          choose('')
        },'Role saved.')}>Save role</button>
      </>}
      <Feedback {...act}/>
    </div>}
  </Modal>
}

function UsersList({user,roles,refresh}:{user:Profile;roles:Role[];refresh:()=>void}){
  const [page,change]=useState(1)
  const [role,filter]=useState('')
  const [id,select]=useState('')
  const path='admin/users?page='+page+(role?'&roleId='+role:'')
  const result=useData(path,()=>api<Page<Account>>(path))
  const visibleRoles=roles.filter(r=>r.name!=='MANAGER')
  const visibleUsers=result.data?.items.filter(a=>a.role?.name!=='MANAGER')??[]
  return <div className={card}>
    <select aria-label="Filter users by role" className="field justify-self-start" value={role} onChange={e=>{filter(e.target.value);change(1)}}>
      <option value="">All roles</option>
      {visibleRoles.map(r=><option value={r.id} key={r.id}>{r.name}</option>)}
    </select>
    {!result.data?<Loading resource={result}/>:<>
      {!visibleUsers.length&&<p>No users on this page.</p>}
      {visibleUsers.map(a=><button key={a.id} className="row text-left justify-between py-3 border-b border-gray-800 hover:bg-gray-800"
        onClick={()=>select(a.id)}>
        <span className="break-all"><b>{a.fullName}</b><br/>{a.phone}</span>
        <span className="row text-sm">{a.role.name}<span className={a.isActive?'text-emerald-400':'text-gray-400'}>
          {a.isActive?'Active':'Inactive'}</span><ChevronRight size={15}/></span>
      </button>)}
      <Pager result={result.data} change={change}/>
    </>}
    {id&&<AccountDetail key={id} id={id} self={user.id} roles={visibleRoles} close={()=>select('')} refresh={()=>{result.reload();refresh()}}/>}
  </div>
}

export default function Admin({user,view,logout}:{user:Profile;view:string;logout:()=>void}){
  const page=nav.find(item=>item.id===view)??nav[0]
  const roles=useData('roles',()=>api<Role[]>('admin/roles'))
  return <div className="lg:flex min-h-screen bg-gray-950 text-gray-100">
    <aside className="lg:w-64 flex-shrink-0 bg-gray-900 border-r border-gray-800 flex flex-col">
      <div className="px-6 py-5 border-b border-gray-800 row">
        <b className="grid place-items-center w-8 h-8 rounded-lg bg-orange-500">R</b>
        <div><b>ROMS</b><p className="text-xs text-gray-400">System administration</p></div>
      </div>
      <nav className="flex-1 py-4 px-3 space-y-1">
        {nav.map(({id,name,Icon})=><a href={'#'+id} key={id}
          className={'flex items-center rounded-lg px-3 py-2 gap-3 text-sm '+(page.id===id?'text-orange-400 bg-orange-500/10':'hover:bg-gray-800')}>
          <Icon size={18}/><span className="flex-1">{name}</span>{page.id===id&&<ChevronRight size={14}/>}
        </a>)}
      </nav>
      <div className="p-4 border-t border-gray-800 row justify-between">
        <div className="min-w-0 flex-1">
          <b className="block truncate">{user.fullName}</b>
          <p className="text-xs text-gray-400 truncate">{user.role} · {user.email||user.phone}</p>
        </div>
        <button aria-label="Sign out" onClick={logout}><LogOut size={18}/></button>
      </div>
    </aside>
    <main className="min-w-0 flex-1">
      <h1 className="bg-gray-900/50 border-b border-gray-800 p-5 title">{page.name}</h1>
      <div className="p-4 md:p-6">{page.id==='audit'?<AuditLog/>:!roles.data?<Loading resource={roles}/>:
        page.id==='permissions'?<Roles roles={roles.data}/>:<UsersList user={user} roles={roles.data} refresh={roles.reload}/>}</div>
    </main>
  </div>
}
