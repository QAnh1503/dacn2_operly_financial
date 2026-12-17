import { NextRequest, NextResponse } from 'next/server'

// Only the five-role web workspace uses these session cookies. No Manager storage
// or shared API interceptors are involved. Authorization stays in Nest.
const base = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/+$/, '')
const read = /^(auth\/me|catalog\/(categories|menu-items(\/[\da-f-]+)?)|customer\/recommendations|orders(\/[\da-f-]+)?|reservations\/(mine|availability)|kitchen\/queue|inventory\/items|operations\/(tables|sessions|payment-calls)|shift-assignments|bills(\/[\da-f-]+)?|refund-requests\/mine|admin\/(users(\/[\da-f-]+)?|roles|permissions|audit-logs))$/
const create = /^(auth\/(login|register|refresh|logout)|customer\/(qr\/resolve|orders(\/[\da-f-]+\/cancel)?)|reservations|kitchen\/order-items\/[\da-f-]+\/priority|inventory\/items\/[\da-f-]+\/unavailable|operations\/sessions(\/[\da-f-]+\/payment-call)?|orders(\/[\da-f-]+\/items\/[\da-f-]+\/serve)?|shift-assignments\/[\da-f-]+\/check-(in|out)|bills(\/[\da-f-]+\/(payments|split|promotion|discount-requests(\/[\da-f-]+\/apply)?|close))?|refund-requests)$/
const patch = /^(kitchen\/order-items\/[\da-f-]+\/status|catalog\/manage\/menu-items\/[\da-f-]+\/availability|operations\/tables\/[\da-f-]+\/status|admin\/users\/[\da-f-]+\/(active|role))$/
const noCache = { 'Cache-Control':'no-store' }
const reply = (message: string, status: number) => NextResponse.json({message}, { status, headers:noCache })

async function relay(req: NextRequest, context: {params: Promise<{path:string[]}>}) {
  const path = (await context.params).path.join('/')
  const method = req.method
  if (!(method === 'GET' ? read : method === 'POST' ? create : patch).test(path)) return reply('Unsupported operation',404)
  if (method !== 'GET' && (req.headers.get('x-roms-web') !== '1' ||
      (req.headers.has('origin') && new URL(req.headers.get('origin')!).host !== req.headers.get('host')))) {
    return reply('Invalid request origin',403)
  }
  const access = req.cookies.get('roms_web_access')?.value
  const refresh = req.cookies.get('roms_web_refresh')?.value
  if (path === 'auth/me' && !access && !refresh) return NextResponse.json(null, {headers:noCache})
  const setSession = (res:NextResponse, pair?:{accessToken:string;refreshToken:string}) => {
    const options = {path:'/role-api', httpOnly:true, sameSite:'strict' as const,
      secure:req.nextUrl.protocol==='https:', ...(pair ? {} : {maxAge:0})}
    res.cookies.set('roms_web_access',pair?.accessToken || '',options)
    res.cookies.set('roms_web_refresh',pair?.refreshToken || '',options)
    return res
  }
  const logout = path === 'auth/logout'
  const rotating = path === 'auth/refresh'
  if ((logout || rotating) && !refresh) return setSession(reply('Session expired',401))
  const headers: Record<string,string> = { 'Content-Type':'application/json' }
  if (access && !rotating && path!=='auth/login') headers.Authorization = 'Bearer '+access
  const operation = req.headers.get('idempotency-key')
  if (operation) headers['Idempotency-Key'] = operation
  const call = (url:string,verb:string,body?:string) => fetch(base+'/api/v1/'+url,{
    method:verb,body,headers,cache:'no-store',redirect:'error',signal:AbortSignal.timeout(15000),
  })
  try {
    const data = method==='GET' ? undefined : rotating || logout ? {refreshToken:refresh} : await req.json()
    if (method==='PATCH' && path.startsWith('admin/users/')) {
      const user = await call(path.substring(0,path.lastIndexOf('/')), 'GET')
      if (!user.ok) return reply('Account unavailable',user.status)
      if ((await user.json()).role?.name==='MANAGER') return reply('Manager account is protected',403)
      if (path.endsWith('/role')) {
        const roles = await call('admin/roles','GET')
        if (!roles.ok || !(await roles.json()).some((r:{id:string;name:string})=>r.id===data.roleId && r.name!=='MANAGER')) {
          return reply('Role unavailable',403)
        }
      }
    }
    if (method==='GET' && path==='admin/users') {
      const roleId = req.nextUrl.searchParams.get('roleId')
      const rolesRes = await call('admin/roles', 'GET')
      if (rolesRes.ok) {
        const rolesList = await rolesRes.json() as Array<{id:string;name:string;_count?:{users?:number}}>
        const managerRole = rolesList.find(r => r.name === 'MANAGER')
        if (roleId && managerRole && roleId === managerRole.id) {
          return reply('Manager accounts are protected', 403)
        }
        const res = await call(path+req.nextUrl.search, method, undefined)
        const result = await res.json()
        if (!res.ok) {
          const error = reply(res.status>=500 ? 'Restaurant service unavailable' :
            Array.isArray(result.message) ? result.message.join(' ') : result.message || 'Request declined', res.status)
          return error
        }
        const items = Array.isArray(result.items)
          ? result.items.filter((u: {role?:{name?:string}}) => u.role?.name !== 'MANAGER')
          : []
        const hiddenCount = !roleId ? (managerRole?._count?.users ?? 0) : 0
        const total = typeof result.total === 'number' ? Math.max(items.length, result.total - hiddenCount) : result.total
        return NextResponse.json({ ...result, items, ...(total !== undefined ? { total } : {}) }, { status: res.status, headers: noCache })
      }
    }
    const res = await call(path+req.nextUrl.search,method,JSON.stringify(data))
    if (logout) return setSession(NextResponse.json({success:res.ok},{headers:noCache}))
    const result = await res.json()
    if (!res.ok) {
      const error = reply(res.status>=500 ? 'Restaurant service unavailable' :
        Array.isArray(result.message) ? result.message.join(' ') : result.message || 'Request declined',res.status)
      if (res.headers.has('retry-after')) error.headers.set('retry-after',res.headers.get('retry-after')!)
      return rotating && res.status===401 ? setSession(error) : error
    }
    if (method==='GET' && /^admin\/users\/[\da-f-]+$/.test(path) && result?.role?.name==='MANAGER') {
      return reply('Manager account is protected',403)
    }
    if (path==='auth/login' || rotating) {
      if (!['CUSTOMER','CHEF','WAITER','CASHIER','ADMIN'].includes(result.user.role)) {
        await fetch(base+'/api/v1/auth/logout',{method:'POST',headers:{'Content-Type':'application/json',
          Authorization:'Bearer '+result.accessToken},body:JSON.stringify({refreshToken:result.refreshToken}),redirect:'error'})
        return setSession(reply('Use the existing Manager workspace for this account.',403))
      }
      return setSession(NextResponse.json({role:result.user.role},{headers:noCache}),result)
    }
    return NextResponse.json(result,{status:res.status,headers:noCache})
  } catch {
    const failure = reply('Could not confirm the request. Check the connection and reload the latest status.',502)
    return logout ? setSession(failure) : failure
  }
}

export {relay as GET, relay as POST, relay as PATCH}
