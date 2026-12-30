/* exported campaignQueue, guestCargo */
// Queue only validated wins, scoped to one account and one tab. Each game can
// retry submissions from the other when navigating between the two pages.
function campaignQueue(pilot, apply){
  const key='uni.orbit.pending.'+pilot
  const status=document.getElementById('save'), retry=document.getElementById('retry')
  let pending=[], busy=false
  try{
    const saved=JSON.parse(sessionStorage.getItem(key))
    if(Array.isArray(saved))pending=saved
  }catch{ /* In-memory queue when storage is unavailable. */ }
  function persist(){
    try{sessionStorage.setItem(key,JSON.stringify(pending))}catch{ /* Optional. */ }
  }
  async function sync(){
    if(busy||!pending.length)return
    busy=true
    retry.hidden=true
    status.textContent='Saving campaign…'
    try{
      while(pending.length){
        const response=await fetch('/api/v1/orbit',{
          method:'POST',headers:{'Content-Type':'application/json'},
          body:JSON.stringify({...pending[0],pilot}),keepalive:true,signal:AbortSignal.timeout(10000)
        })
        if(!response.ok)throw Error()
        const result=await response.json()
        if(result.pilot!==pilot)throw Error()
        apply(result)
        pending.shift()
        persist()
      }
      status.textContent='Campaign synced'
    }catch{
      status.textContent='Unsaved campaign · Retry before closing this tab'
      retry.hidden=false
    }finally{busy=false}
  }
  retry.onclick=sync
  window.addEventListener('online',sync)
  sync()
  return attempt=>{
    pending.push(attempt)
    persist()
    sync()
  }
}

function guestCargo(){
  try{
    const data=JSON.parse(localStorage.getItem('uni.orbit.cargo'))
    if(Array.isArray(data))return data.slice(0,8).map(v=>v===true)
  }catch{ /* Optional browser storage. */ }
  return []
}
