// Runs only against the local web scratch copy. Never attach to a user's profile.
import {spawn} from 'node:child_process'
import fs from 'node:fs'
import path from 'node:path'
import {setTimeout as delay} from 'node:timers/promises'

export const site='http://127.0.0.1:3000/web'
export async function openBrowser(report){
  const profile=path.resolve(fs.mkdtempSync('node_modules/.cache/roms-edge-'))
  const edge=spawn('C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',[
    '--headless=new','--remote-debugging-address=127.0.0.1','--remote-debugging-port=0',
    '--no-first-run','--no-default-browser-check','--disable-background-networking',
    '--disable-extensions','--disable-sync','--disable-gpu','--window-size=1440,960',
    '--user-data-dir='+profile,'about:blank'],{stdio:'ignore',windowsHide:true})
  const active=path.join(profile,'DevToolsActivePort')
  let ws
  const close=async()=>{
    if(ws?.readyState===1)ws.send(JSON.stringify({id:999999,method:'Browser.close'}))
    ws?.close()
    for(let i=0;i<40&&edge.exitCode===null;i++)await delay(75)
    if(edge.exitCode===null)edge.kill()
  }
  try{
    for(let i=0;i<200&&!fs.existsSync(active);i++)await delay(100)
    const port=Number(fs.readFileSync(active,'utf8').split('\n')[0])
    const tabs=await (await fetch('http://127.0.0.1:'+port+'/json/list')).json()
    const target=tabs.find(t=>t.type==='page'&&t.url==='about:blank')
    ws=new WebSocket(target.webSocketDebuggerUrl)
    await new Promise((resolve,reject)=>{ws.onopen=resolve;ws.onerror=reject})
    let seq=0
    const callbacks=new Map()
    const issues=report.issues=[]
    report.responses={}
    ws.onmessage=e=>{
      const m=JSON.parse(e.data)
      if(m.id){callbacks.get(m.id)?.(m);callbacks.delete(m.id);return}
      if(m.method==='Runtime.exceptionThrown')issues.push('browser exception')
      if(m.method==='Runtime.consoleAPICalled'&&m.params.type==='error')issues.push('console error')
      if(m.method==='Network.responseReceived'){
        const {url,status}=m.params.response
        if(url.startsWith('http://127.0.0.1:3000/role-api/')){
          const key=new URL(url).pathname.replace(/[a-f0-9-]{36}/g,':id')
          ;(report.responses[key]??=[]).push(status)
        }
        if(status>=400&&url.startsWith('http://127.0.0.1:3000/'))issues.push('HTTP '+status+' '+new URL(url).pathname.split('/')[1])
      }
    }
    const call=(method,params={})=>new Promise((resolve,reject)=>{
      const id=++seq
      const timer=setTimeout(()=>{callbacks.delete(id);reject(Error('browser timeout'))},35000)
      callbacks.set(id,m=>{clearTimeout(timer);if(m.error)reject(Error(method));else resolve(m.result)})
      ws.send(JSON.stringify({id,method,params}))
    })
    for(const name of ['Page','Runtime','Network'])await call(name+'.enable')
    const evaluate=async expression=>{
      const result=await call('Runtime.evaluate',{expression,returnByValue:true,awaitPromise:true})
      if(result.exceptionDetails)throw Error('browser expression')
      return result.result.value
    }
    const wait=async (label,expr,timeout=30000)=>{
      report.step=label
      const until=Date.now()+timeout
      while(Date.now()<until){
        try{if(await evaluate(expr)){report.passed.push(label);return}}catch{}
        await delay(150)
      }
      report.alert=await evaluate("document.querySelector('[role=alert]')?.textContent?.slice(0,140)").catch(()=>null)
      throw Error('browser assertion')
    }
    const quote=JSON.stringify
    const has=(label,value)=>wait(label,'document.body.innerText.includes('+quote(value)+')')
    const click=async (selector,within='')=>{
      const script='[...document.querySelectorAll('+quote(selector)+')].find(e=>!e.disabled && e.getClientRects().length && e.innerText.includes('+quote(within)+'))'
      await wait('available '+selector.replace(/p2-[a-f0-9-]+/g,'fixture'), '!!('+script+')')
      await evaluate('('+script+').click()')
    }
    const press=label=>click('button',label)
    const fill=async(selector,value)=>{
      await wait('editable '+selector,'!!document.querySelector('+quote(selector)+')')
      await evaluate(`(()=>{const el=document.querySelector(${quote(selector)});Object.getOwnPropertyDescriptor(Object.getPrototypeOf(el),'value').set.call(el,${quote(String(value))});el.dispatchEvent(new Event('input',{bubbles:true}));el.dispatchEvent(new Event('change',{bubbles:true}))})()`)
    }
    const go=async hash=>{await evaluate('location.hash='+quote(hash));await delay(160)}
    const reload=async()=>{await call('Page.reload',{ignoreCache:true});await delay(600)}
    const narrow=async()=>{await call('Emulation.setDeviceMetricsOverride',{width:390,height:844,deviceScaleFactor:1,mobile:false});await delay(350)
      await wait('narrow web viewport','document.documentElement.scrollWidth<=innerWidth+1')
      await call('Emulation.clearDeviceMetricsOverride')}
    const navigate=async hash=>{await call('Page.navigate',{url:site+'#'+hash})}
    async function receipt(){
      await call('Emulation.setEmulatedMedia',{media:'print'})
      const onlyReceipt=await evaluate(`getComputedStyle(document.querySelector('.pos-receipt')).visibility==='visible' &&
        ![...document.querySelectorAll('button')].some(b=>getComputedStyle(b).visibility==='visible'&&b.getClientRects().length)`)
      const pdf=await call('Page.printToPDF',{printBackground:true})
      await call('Emulation.setEmulatedMedia',{media:''})
      return onlyReceipt && pdf.data.startsWith('JVBERi0') && pdf.data.length>1000
    }
    return {receipt,wait,click,fill,press,has,go,reload,narrow,evaluate,close,navigate}
  }catch(error){await close();throw error}
}
