import {labs,steps,schema,network,flight,fit,history,question,points} from './models.mjs'

function download(name,content){
  const a=document.createElement('a')
  a.href=URL.createObjectURL(new Blob([content],{type:'text/plain;charset=utf-8'}))
  a.download=name
  a.click()
  setTimeout(()=>URL.revokeObjectURL(a.href),1000)
}
export function workshop(root,index,complete){
  const q=id=>root.querySelector('#u-'+id)
  const button=(id,name)=>'<button id="u-'+id+'">'+name+'</button>'
  const input=(id,name,value)=>'<label>'+name+'<input id="u-'+id+'" maxlength="100" value="'+value+'"></label>'
  const slider=(id,name,min,max,v)=>'<label>'+name+' <output id="u-'+id+'out"></output><input id="u-'+id+'" type="range" min="'+min+'" max="'+max+'" value="'+v+'"></label>'
  const diagram=content=>'<svg viewBox="0 0 500 230" aria-hidden="true">'+content+'</svg>'
  const panel=(prompt,fields,actions)=>{
    root.innerHTML='<h2>'+labs[index][1]+'</h2><p>'+prompt+'</p><div class="u-fields">'+fields+'</div><div id="u-live"></div><div class="u-actions">'+actions+'</div><p role="status" id="u-note"></p>'
  }
  const draw=s=>{q('live').innerHTML=s}
  const note=s=>{q('note').textContent=s}
  const read=id=>q(id).value.trim()
  const listen=fn=>{
    const update=()=>{
      root.querySelectorAll('input[type=range]').forEach(e=>{q(e.id.slice(2)+'out').textContent=e.value})
      fn()
    }
    root.oninput=update
    update()
  }
  const finish=msg=>{complete(index);note('✦ '+msg)}
  root.oninput=null
  if(index===0){
    let log,k
    panel('Bubble sort compares neighboring values. Step through your array and watch larger values move to the right.',input('nums','2–12 integers from 1 to 99','6, 3, 9, 1, 7, 4'),button('prev','Back')+button('next','Step →'))
    const show=()=>{
      const {values,j,swap}=log[k]
      const width=460/values.length
      draw(diagram(values.map((v,n)=>{
        const h=v*165/Math.max(...values),x=20+n*width
        return '<rect x="'+x+'" y="'+(206-h)+'" width="'+(width-6)+'" height="'+h+'" rx="6" fill="'+(j>=0&&(n===j||n===j+1)?'#ffae69':'currentColor')+'"/><text fill="white" x="'+(x+7)+'" y="'+(198-h)+'">'+v+'</text>'
      }).join('')))
      q('prev').disabled=k===0
      q('next').disabled=j===-1
      if(j===-1)finish('Sorted in '+k+' comparisons.')
      else note(values[j]+' and '+values[j+1]+(swap?' · Swap this pair.':' · Already ordered.'))
    }
    listen(()=>{
      const a=read('nums').split(',').map(Number)
      if(a.length<2||a.length>12||a.some(v=>!Number.isInteger(v)||v<1||v>99)){
        q('prev').disabled=q('next').disabled=true;draw('');note('Enter 2–12 comma-separated integers from 1 to 99.');return
      }
      log=steps(a);k=0;show()
    })
    q('prev').onclick=()=>{k--;show()}
    q('next').onclick=()=>{k++;show()}
  }else if(index===1){
    panel('Model a one-to-many relationship. Generate a schema and a query that counts child rows, including parents with none.',input('parent','Parent table','authors')+input('child','Child table','books')+input('field','Parent field','name'),button('export','Download SQL'))
    let sql
    listen(()=>{
      try{
        sql=schema(read('parent'),read('child'),read('field'))
        draw('<strong></strong><pre></pre>')
        q('live').firstChild.textContent=read('parent')+'  1 ───── ∞  '+read('child')
        q('live').lastChild.textContent=sql
        q('export').disabled=false;note('LEFT JOIN keeps unmatched parent rows.')
      }catch(e){draw('');note(e.message);q('export').disabled=true}
    })
    q('export').onclick=()=>{download('schema.sql',sql);finish('Schema exported. Try it in the SQL Code Lab.')}
  }else if(index===2){
    panel('Survive one server outage at 600 requests/s or more for at most $210. Servers handle 150 requests/s each. The database handles 180 cache misses/s.',slider('rate','Requests/s',600,1000,600)+slider('servers','Servers · $35 each',2,10,3)+slider('hit','Cache hit % · $30 when enabled',0,90,30),button('test','Fail one server'))
    function simulate(down){
      const r=network(+read('rate'),+read('servers'),+read('hit'),down)
      draw('<div class="u-flow">Gateway → '+r.servers+' live servers → Cache → Database</div><strong>'+r.requests+' misses/s · $'+r.cost+'</strong>')
      if(down&&r.ok&&r.cost<=210)finish('Service survived within budget.')
      else note(!r.ok?'Capacity exceeded. Check server count and cache misses.':r.cost>210?'Over budget.':'Ready for a failure drill.')
    }
    listen(()=>simulate(false));q('test').onclick=()=>simulate(true)
  }else if(index===3){
    const repo=history()
    panel('Commit on feature, switch to main and merge feature. This model uses explicit merge commits and does not simulate file conflicts.','<label>Current branch<select id="u-branch"><option>feature</option><option>main</option></select></label>',button('commit','Commit')+button('merge','Merge other branch'))
    const render=()=>draw('<pre>'+repo.nodes.map((n,i)=>'C'+i+' · '+n.branch+'  ←  '+(n.parents.map(p=>'C'+p).join(' + ')||'root')).join('\n')+'</pre><strong>main → C'+repo.heads.main+' · feature → C'+repo.heads.feature+'</strong>')
    function add(merge){
      if(!repo.add(read('branch'),merge)){note('Already up to date. Create a new commit on the other branch.');return}
      render()
      if(merge&&read('branch')==='main')finish('Both histories are now reachable from main.')
      else note('Created C'+(repo.nodes.length-1)+'.')
    }
    render()
    q('commit').onclick=()=>add(false)
    q('merge').onclick=()=>add(true)
  }else if(index===4){
    panel('Land between 48 and 52 metres. The projectile starts and ends at ground level. Air resistance is ignored.',slider('v','Velocity m/s',10,30,18)+slider('angle','Angle °',10,80,45)+slider('g','Gravity m/s²',5,15,10),button('fire','Launch'))
    function show(fire){
      const path=flight(+read('v'),+read('angle'),+read('g'))
      const range=path[60][0],scale=Math.min(455/Math.max(60,range),175/Math.max(...path.map(p=>p[1])))
      const d='M'+path.map(([x,y])=>(15+x*scale)+','+(205-y*scale)).join(' L')
      draw(diagram('<path d="M15 205H490" stroke="#878bb8"/><rect x="'+(15+48*scale)+'" y="196" width="'+4*scale+'" height="14" fill="#ffad60"/><path d="'+d+'" fill="none" stroke="currentColor" stroke-width="2" stroke-dasharray="5 4"/>'+(fire?'<circle r="7" fill="white"><animateMotion path="'+d+'" dur="'+(matchMedia('(prefers-reduced-motion: reduce)').matches?'0.01':'1.3')+'s" fill="freeze"/></circle>':'')))
      if(fire&&range>=48&&range<=52)finish('Target hit at '+range.toFixed(2)+' m.')
      else note((fire?'Landed at ':'Predicted range ')+range.toFixed(2)+' m.')
    }
    listen(()=>show(false));q('fire').onclick=()=>show(true)
  } else if(index===5){
    panel('Build a responsive welcome screen. Adjust the preview, then export a React Native component.',input('headline','Heading','Welcome aboard')+input('cta','Button','Start learning')+slider('radius','Corner radius',0,36,14)+slider('padding','Spacing',10,40,22)+'<label>Background<input type="color" id="u-color" value="#4631ad"></label>',button('export','Export JSX'))
    let source
    listen(()=>{
      const color=read('color'),padding=+read('padding'),radius=+read('radius')
      draw('<div class="u-phone"><strong></strong><span></span></div>')
      const phone=q('live').firstChild
      Object.assign(phone.style,{background:color,padding:padding+'px'})
      phone.firstChild.textContent=read('headline')
      phone.lastChild.textContent=read('cta')
      phone.lastChild.style.borderRadius=radius+'px'
      const rgb=color.slice(1).match(/../g).map(s=>parseInt(s,16)/255).map(v=>v<=.04045?v/12.92:((v+.055)/1.055)**2.4)
      const contrast=1.05/(.2126*rgb[0]+.7152*rgb[1]+.0722*rgb[2]+.05)
      const valid=contrast>=4.5&&read('headline')&&read('cta')
      q('export').disabled=!valid
      note('White text contrast '+contrast.toFixed(2)+':1 · '+(valid?'Ready to export.':'Use both labels and a darker color for 4.5:1.'))
      source=[
        "import { View, Text, Pressable } from 'react-native'",
        'export default function Welcome({onStart}) {',
        '  return <View style={{flex:1,justifyContent:"center",padding:'+padding+',backgroundColor:"'+color+'"}}>',
        '    <Text style={{fontSize:26,color:"white",marginBottom:24}}>{'+JSON.stringify(read('headline'))+'}</Text>',
        '    <Pressable accessibilityRole="button" onPress={onStart} style={{padding:16,borderRadius:'+radius+',backgroundColor:"white"}}>',
        '      <Text style={{textAlign:"center",color:"#101228"}}>{'+JSON.stringify(read('cta'))+'}</Text>',
        '    </Pressable>',
        '  </View>',
        '}'
      ].join('\n')
    })
    q('export').onclick=()=>{download('Welcome.jsx',source);finish('Connect the onStart callback in your app.')}
  }else if(index===6){
    const cases=[
      ['A teammate receives repeated MFA prompts without signing in.','Approve one to stop the prompts','Deny, revoke sessions and report the incident',1,'Unrequested prompts can indicate a stolen password.'],
      ['A production token appears in a public repository.','Revoke it, rotate it and review access logs','Delete the visible line only',0,'Copies may persist in history and third-party caches.'],
      ['A contractor needs to read one project for two days.','Grant permanent administrator access','Grant time-limited read access to that project',1,'Limit both the scope and lifetime of access.']
    ]
    let turn=0
    panel('Choose the safest response to each fictional incident.','','')
    function show(){
      const row=cases[turn]
      draw('<strong>'+row[0]+'</strong>'+button('a',row[1])+button('b',row[2]))
      ;['a','b'].forEach((id,j)=>{q(id).onclick=()=>{
        if(j!==row[3]){note('Try again. '+row[4]);return}
        note('Correct. '+row[4])
        if(++turn===cases.length){draw('3 / 3 incidents resolved');finish(row[4])}else show()
      }})
    }
    show()
  }else if(index===7){
    panel('Fit y = mx + b. Each update moves downhill on mean squared error. Reach an error below 0.3.',slider('lr','Learning rate × 1000',1,80,30),button('one','Train once')+button('ten','Train 10 steps')+button('restart','Reset'))
    let m=0,b=0,n=0
    function train(count){
      const rate=+read('lr')/1000
      for(let j=0;j<count;j++){const next=fit(m,b,rate);m=next.m;b=next.b;n++}
      const loss=fit(m,b,rate).loss
      draw(diagram('<path d="M28 12V210H488" fill="none" stroke="#828bb3"/><path d="M28 '+(210-b*17)+' L468 '+(210-(m*5.5+b)*17)+'" stroke="currentColor" stroke-width="3"/>'+points.map(([x,y])=>'<circle cx="'+(28+x*80)+'" cy="'+(210-y*17)+'" r="6" fill="#ffb462"/>').join(''))+'<strong>y = '+m.toFixed(3)+'x + '+b.toFixed(3)+' · MSE '+loss.toFixed(4)+'</strong>')
      if(loss<.3)finish('Target reached in '+n+' updates.')
      else note('Updates: '+n)
    }
    listen(()=>train(0))
    q('one').onclick=()=>train(1)
    q('ten').onclick=()=>train(10)
    q('restart').onclick=()=>{m=b=n=0;train(0)}
  }else if(index===8){
    panel('Pass the device after each turn. Each player predicts five JavaScript results. One point per correct answer.',input('answer','Your numerical answer',''),button('check','Lock answer')+button('pass','Next player'))
    const scores=[0,0],offset=Math.floor(Math.random()*7)
    let round=0
    function present(){
      q('check').disabled=false;q('pass').disabled=true;q('answer').value=''
      draw('<strong>Player '+(1+round%2)+' · '+(1+Math.floor(round/2))+'/5</strong><pre>'+question(round,offset)[0]+'</pre>')
      note('Score · '+scores.join(' : '))
    }
    q('check').onclick=()=>{
      if(!read('answer')||!Number.isFinite(Number(read('answer')))){note('Enter a number.');return}
      const answer=question(round,offset)[1],ok=Number(read('answer'))===answer
      if(ok)scores[round%2]++
      q('check').disabled=true
      note((ok?'Correct! ':'Result: ')+answer)
      if(++round===10){
        const result=scores[0]===scores[1]?'Draw':'Player '+(scores[0]>scores[1]?1:2)+' wins'
        draw(result+' · '+scores.join(' : '));finish('Final result: '+answer+'. '+result+'.')
      }else q('pass').disabled=false
    }
    q('pass').onclick=present;present()
  }else{
    panel('Write a project story for a hiring manager. Include your role, the trade-off and an outcome you can substantiate.',input('name','Project','')+input('role','Your role','')+input('stack','Tools','')+'<label>Problem<textarea id="u-problem"></textarea></label><label>Decision and trade-off<textarea id="u-choice"></textarea></label><label>Measured outcome<textarea id="u-impact"></textarea></label>',button('export','Export Markdown')+'<a href="#/portfolio">My portfolio ↗</a>')
    q('export').onclick=()=>{
      const fields=['name','role','stack','problem','choice','impact'].map(read)
      if(fields.some(s=>!s)){note('Complete all six fields first.');return}
      const [name,role,stack,problem,choice,impact]=fields
      download('case-study.md',['# '+name,role+' · '+stack,'## Problem',problem,'## Decision',choice,'## Outcome',impact].join('\n\n'))
      finish('Case study downloaded. Nothing was published.')
    }
  }
}
