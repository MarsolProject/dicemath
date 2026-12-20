const T=THREE,el=s=>document.querySelector(s),canvas=el('canvas'),maps=el('#world')
const renderer=new T.WebGLRenderer({canvas,antialias:true}),camera=new T.OrthographicCamera(-1,1,1,-1,.1,150)
const scene=new T.Scene(), light=new T.DirectionalLight(0xfff6ec,2.2)
light.position.set(-6,15,6);scene.add(light,new T.HemisphereLight(0xffffff,0x999cca,1.85))
const PI=Math.PI,rand=n=>Math.floor(Math.random()*n),clamp=(x,a,b)=>Math.max(a,Math.min(x,b))
const palette=['#f5395e','#267aff','#00b697','#9242ee','#ff8913','#ec3489']
const themes=[['#100e36','#34276a','#68efff'],['#54ad68','#495372','#ffdc36'],['#71ceff','#a4dcfb','#ffda3b'],['#339876','#95d568','#ffdf62']]
const cube=new T.BoxGeometry(),ball=new T.SphereGeometry(1,24,16),tube=new T.CylinderGeometry(1,1,1,24),cone=new T.ConeGeometry(1,1,16)
const materials=new Map()
function mesh(parent,geo,color,x,y,z,w=1,h=1,d=1){
 if(typeof color==='string'){
 if(!materials.has(color))materials.set(color,new T.MeshStandardMaterial({color}))
 color=materials.get(color)
 }
 const o=new T.Mesh(geo,color);o.position.set(x,y,z);o.scale.set(w,h,d);parent.add(o);return o
}
function group(parent,x=0,y=0,z=0){let o=new T.Group();parent.add(o);o.position.set(x,y,z);return o}
function paint(n,draw){
 let a=document.createElement('canvas');a.width=a.height=n;draw(a.getContext('2d'),n)
 let t=new T.CanvasTexture(a);t.colorSpace=T.SRGBColorSpace;t.anisotropy=4;return t
}
const rounded=new T.BoxGeometry(1,1,1,12,12,12),pos=rounded.attributes.position,norm=rounded.attributes.normal
for(let i=0;i<pos.count;i++){
 let p=new T.Vector3().fromBufferAttribute(pos,i),q=p.clone().clampScalar(-.36,.36),n=p.sub(q).normalize()
 q.addScaledVector(n,.14);pos.setXYZ(i,q.x,q.y,q.z);norm.setXYZ(i,n.x,n.y,n.z)
}
const makeFaces=colors=>colors.map(color=>Array.from({length:7},(_,v)=>new T.MeshStandardMaterial({roughness:.38,map:paint(128,c=>{
 c.fillStyle=color;c.fillRect(0,0,128,128);c.fillStyle='#fff'
 function dot(x,y){c.beginPath();c.arc(64+x,64+y,10,0,2*PI);c.fill()}
 if(v%2)dot(0,0)
 for(let i of [-31,31]){if(v>=2)dot(i,i);if(v>=4)dot(i,-i);if(v===6)dot(i,0)}
})})))
let faces=makeFaces(palette)
function face(v){
 const a=[v<=3?v:7-v,1,2,3].filter((x,i)=>i&&x!==Math.min(v,7-v))
 let [x,z]=a;if([2,4,6].includes(v))x=7-x
 return [x,7-x,v,7-v,z,7-z].map(n=>faces[v-1][n])
}
const hole=group(scene),plane=new T.PlaneGeometry(1,1)
const rimMat=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
const rim=mesh(hole,plane,rimMat,0,.025,0,3.2,3.2);rim.rotation.x=-PI/2
const well=mesh(hole,new T.CylinderGeometry(1,1,6,80,1,true),new T.MeshBasicMaterial({color:0x090925,side:T.DoubleSide}),0,-3,0)
mesh(hole,tube,new T.MeshBasicMaterial({color:0x050516}),0,-6,0,1,.1,1)
const cut=new T.Vector3(),floorMat=new T.MeshBasicMaterial()
floorMat.onBeforeCompile=s=>{
 s.uniforms.cut={value:cut}
 s.vertexShader='varying vec2 ground;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nground=(modelMatrix*vec4(position,1.)).xz;')
 s.fragmentShader='uniform vec3 cut; varying vec2 ground;\n'+s.fragmentShader.replace('void main() {','void main() { if(distance(ground,cut.xy)<cut.z) discard;')
}
const floor=mesh(scene,plane,floorMat,0,0,0);floor.rotation.x=-PI/2
let theme,arena,width,depth,dice,parts,wins,target,freeze,warning,drag,time=0,last=0,boats=[],particles=[],scale=1
function redraw(){
 let sum=parts.reduce((a,b)=>a+b,0),accent=bonus?'#ffdd45':freeze?'#69ff98':warning?'#ff9961':(rings[db.ring][2]||theme[2])
 rimMat.map?.dispose()
 rimMat.map=paint(512,c=>{
 c.translate(256,256)
 function arc(r,w,color,f=1){c.strokeStyle=color;c.lineWidth=w;c.beginPath();c.arc(0,0,r,-PI/2,2*PI*f-PI/2);c.stroke()}
 arc(202,91,'#131434');arc(202,83,accent);arc(239,3,'#ffffffaa')
 arc(164,8,'#393959');arc(164,8,'#41ffbb',sum/target)
 c.textAlign='center';c.textBaseline='middle';c.fillStyle='#10142c';c.font='1000 65px Arial'
 for(let i=0;i<4;i++){let a=i*PI/2;c.fillText(bonus?"★":target,202*Math.cos(a),202*Math.sin(a)+4)}
 for(let i=0;i<4;i++){c.rotate(PI/2);c.fillRect(136,136,14,14)}
 c.font='900 123px Arial';c.fillStyle='white';c.fillText(bonus?countdown:sum,0,6)
 })
 el('#undo').hidden=bonus
 el('#stars').textContent=wins;el('#score').textContent=points||0
 el('#sum').textContent=parts.length?parts.join(' + ')+(parts.length>1?' = '+sum:'')+'   ·   Goal '+target:'Make '+target+' with 2+ dice'
 el('#help').textContent=freeze?'★ +'+award+' points · '+(notice||(streak?streak+' in a row':'Great job!')):warning?warning.msg:parts.length&&run.level===0?'Find '+(target-sum)+' more!':'Drag or use arrow keys to move'
 if(bonus)showBonus()
}
function truck(x,z,color,angle){
 let g=group(arena,x,0,z);g.rotation.y=angle
 mesh(g,cube,color,0,.74,0,2.5,.48,1.25);mesh(g,cube,'#16254a',0,1.17,0,1.2,.55,1.08)
 mesh(g,cube,color,0,1.47,0,1.34,.13,1.19)
 for(let i of [-1,1])for(let j of [-1,1]){
 mesh(g,tube,'#16182a',i*.86,.5,j*.72,.55,.52,.55).rotation.x=PI/2
 mesh(g,tube,color,i*.86,.5,j*.72,.29,.56,.29).rotation.x=PI/2
 mesh(g,cube,'#fff7aa',i*1.25,.83,j*.43,.09,.17,.29)
 }
 return g
}
function dinosaur(x,z){
 let g=group(arena,x,0,z),green='#38bb83';g.rotation.y=x>0?-.52:.52
 mesh(g,ball,green,0,.83,0,1.45,.81,.74)
 mesh(g,ball,green,1,1.66,0,.45,1.18,.44).rotation.z=-.34
 mesh(g,ball,green,1.42,2.58,0,.78,.53,.54)
 mesh(g,cone,green,-1.7,.84,0,.52,1.9,.52).rotation.z=PI/2
 for(let i of [-1,1]){
 mesh(g,ball,'#fff',1.46,2.72,i*.49,.19,.2,.12);mesh(g,ball,'#142344',1.5,2.72,i*.58,.09,.12,.06)
 for(let j of [-1,1])mesh(g,tube,green,j*.68,.35,i*.47,.28,.83,.28)
 }
 for(let i=0;i<5;i++)mesh(g,cone,'#ffae2e',-.98+i*.38,1.55-.14*Math.abs(2-i),0,.24,.58,.24)
 return g
}
// Moving scenery stays separate from the arithmetic and pickup system.
let visitors=[],worldTime=0,bonus=false,caught=0,countdown=0
const bonusSeconds=6
const snacks=['saucers','trucks','robots','dinosaurs','ships','penguins']
function showBonus(){
 el('#sum').textContent='★ Eat the '+snacks[run.map]+'! · '+countdown+'s'
 el('#help').textContent=caught?'Caught '+caught+' · +'+(caught*25)+' bonus points':'Move under them for +25 points each!'
 el('#score').textContent=points
}
// Keep models full-size. Bend their routes smoothly around dice and the player.
function steer(x,z){
 let shift=0
 function avoid(px,pz,r){
  const dx=Math.abs(x-px),dz=z-pz
  if(dx>=r*1.6||Math.abs(dz)>=r)return
  const u=dx/(r*1.6)
  const push=(dz<0?-1:1)*(r-Math.abs(dz))*(1-u*u)**2
  if(Math.abs(push)>Math.abs(shift))shift=push
 }
 for(const d of dice)if(!d.fall)avoid(d.x,d.z,2.05)
 avoid(hole.position.x,hole.position.z,1.5*scale+1.7)
 return shift
}
function swallow(a){
 a.eaten=time;a.origin=a.body.position.clone()
 a.body.children[1].visible=false
 caught++;points+=25;db.bests[key(run)]=Math.max(points,db.bests[key(run)]||0)
 showBonus();tone(460,95,0,.28);tone(700+50*caught,950,.14,.18);checkpoint()
}
function populateWorld(id){
 visitors=[];worldTime=0;bonus=false;caught=countdown=0
 const colors=['#ff5720','#24b57c','#ffba22','#7041e0','#ec3477']
 const routes=id===1?[-14,0,14]:[-15,-7,0,7,15]
 for(let row of routes)for(let j=0;j<3;j++){
  const n=visitors.length,paint=colors[n%colors.length]
  const body=group(arena),model=group(body)
  const wheels=[],legs=[],wings=[]
  let head,tail
  if(id===1){
   const car=truck(0,0,paint,0);model.add(car)
   for(const part of car.children.slice()){
    if(part.geometry!==tube||part.scale.x<.5)continue
    const axle=group(car,...part.position.toArray())
    wheels.push(axle)
    for(let k=0;k<10;k++){
     let a=k*PI/5
     mesh(axle,cube,'#272b40',.54*Math.cos(a),.54*Math.sin(a),0,.11,.18,.54).rotation.z=a
    }
    for(let k=0;k<3;k++)mesh(axle,cube,'#fff4cd',0,0,Math.sign(part.position.z)*.29,.42,.06,.045).rotation.z=k*PI/3
   }
   mesh(car,cube,'#18213b',1,.95,0,.5,.09,1.2)
   for(let k of [-1,1])mesh(car,cube,'#fff3ad',.58,1.57,k*.35,.18,.18,.22)
  }else if(id===3){
   const d=dinosaur(0,0);model.add(d);d.rotation.y=0
   const skin=['#37b57b','#8785ed','#38b4cf','#e99042','#69af42'][n%5]
   for(const part of d.children){
    if(part.geometry===tube)legs.push(part)
    if(part.geometry===tube||part.scale.x>1||part.scale.y>1||part.scale.x===.78){
     if(!materials.has(skin))materials.set(skin,new T.MeshStandardMaterial({color:skin}))
     part.material=materials.get(skin)
    }
   }
   tail=d.children[3]
   head=group(d,1.1,1.9,0)
   for(let part of d.children.slice())if(part.position.y>2){
    part.position.sub(head.position);head.add(part)
   }
  }else if(id===0){
   mesh(model,ball,'#d9ebff',0,.53,0,1.35,.26,.92)
   mesh(model,ball,'#03caeb',0,.75,0,.68,.57,.62)
   for(let k=0;k<8;k++)mesh(model,ball,paint,1.22*Math.cos(k*PI/4),.54,.85*Math.sin(k*PI/4),.13,.13,.13)
   for(let k of [-1,1])mesh(model,ball,'#142444',.58,.93,k*.22,.09,.14,.09)
  }else if(id===2){
   mesh(model,cube,paint,0,.85,0,1.15,1,1.15)
   head=group(model,0,1.88,0)
   mesh(head,cube,'#fff2b1',0,0,0,1.48,1.12,1.54)
   mesh(head,cube,'#192445',.74,0,0,.1,.65,1.34)
   for(let k of [-1,1]){
    mesh(head,cube,'#56ffdd',.81,0,k*.33,.08,.34,.16)
    mesh(head,tube,paint,0,.62,k*.38,.22,.23,.22)
    legs.push(mesh(model,cube,'#192445',0,.26,k*.39,.7,.46,.48))
    wings.push(mesh(model,cube,paint,0,1,k*.82,.45,.73,.4))
   }
  }else if(id===4){
   mesh(model,ball,'#7c371f',0,.33,0,1.74,.58,.72)
   mesh(model,cube,'#ffad36',0,.65,0,2.48,.19,1.17)
   mesh(model,tube,'#442832',0,1.6,0,.09,2.6,.09)
   for(let k=0;k<5;k++)mesh(model,cube,k%2?paint:'#fff3cf',0,1.77,(k-2)*.34,.15,1.36,.34)
   wings.push(mesh(model,cube,paint,-.45,2.83,0,.94,.45,.12))
   for(let k of [-1,1])for(let i of [-1,0,1])mesh(model,ball,'#ffe2a0',i*.67,.39,k*.64,.13,.13,.13)
  }else{
   mesh(model,ball,'#182950',0,.95,0,.75,.94,.71)
   mesh(model,ball,'#fffaff',.34,.9,0,.57,.8,.61)
   head=group(model,0,1.9,0)
   mesh(head,ball,'#17264a',0,0,0,.73,.62,.69)
   mesh(head,cone,'#ff9e2a',.88,-.04,0,.2,.63,.2).rotation.z=-PI/2
   mesh(model,tube,paint,0,1.43,0,.79,.2,.77)
   for(let k of [-1,1]){
    mesh(head,ball,'white',.57,.12,k*.32,.14,.16,.14)
    mesh(head,ball,'#101130',.68,.13,k*.32,.08,.1,.08)
    wings.push(mesh(model,ball,'#17264a',0,1,k*.75,.29,.62,.15))
    legs.push(mesh(model,ball,'#ff9226',.29,.1,k*.34,.48,.13,.25))
   }
  }
  const shade=mesh(body,shadowGeo,shadowMat,0,.014,0,2,1.3,1)
  shade.rotation.x=-PI/2
  const direction=row<0||row===7?-1:1
  visitors.push({id,body,model,head,tail,wheels,legs,wings,row,direction,
   speed:[2.5,4.3,1.7,1.38,1.85,2.2][id],x:(j-1)*18+(row===0?7.7:row<0?-3:3),jump:0,near:false})
 }
}
function animateWorld(dt){
 worldTime+=dt
 for(const a of visitors){
  const {id,body,model,head,tail,wheels,legs,wings,row,direction,speed}=a
  const race=id===1,normalSize=id===3?.78:.9
  if(a.eaten){
   const t=Math.min(1,(time-a.eaten)/.5)
   body.position.copy(a.origin).lerp(hole.position,1-(1-t)**3)
   body.position.y=.35*Math.sin(PI*t)-3*t*t
   body.rotation.z=2.3*t*direction
   body.scale.setScalar(normalSize*(1-t*t))
   body.visible=t<1
   if(t===1&&!bonus){
    a.eaten=0;a.x=-direction*28;body.rotation.z=0;body.children[1].visible=true
   }
   continue
  }
  a.x+=direction*speed*dt*(race&&a.jump>0?1.65:1)
  if(a.x*direction>29)a.x-=58*direction
  const x=a.x,angle=x*.26+row,z=row+(race?3:1.9)*Math.sin(angle)
  const offset=bonus?0:steer(x,z)
  a.offset=dt&&a.offset!=null?a.offset+(offset-a.offset)*(1-Math.exp(-dt*10)):offset
  body.position.set(x,0,clamp(z+a.offset,-18.9,18.9))
  body.rotation.y=(direction<0?PI:0)-Math.atan((race?.78:.494)*Math.cos(angle))
  const distance=Math.hypot(x-hole.position.x,body.position.z-hole.position.z)
  if(bonus&&distance<scale+1.05){swallow(a);continue}
  if(!bonus&&distance<4.6&&!a.near){a.near=true;a.jump=1}
  if(distance>5.3)a.near=false
  a.jump=Math.max(0,a.jump-dt*1.15)
  const hop=Math.sin(PI*a.jump),phase=worldTime*speed*4+row
  body.visible=true
  body.scale.setScalar(normalSize)
  model.position.y=(id===0?.62+.23*Math.sin(phase*.3):.07*Math.abs(Math.sin(phase)))+hop*(race?.85:.45)
  model.rotation.z=hop*(race?.29:.1)
  if(id===0)model.rotation.y=worldTime*1.5+hop*PI
  if(id===4)model.rotation.x=.13*Math.sin(phase*.55)
  for(const wheel of wheels)wheel.rotation.z=-x*direction/.55
  legs.forEach((leg,k)=>{leg.rotation.z=Math.sin(phase)*([0,3].includes(k)?1:-1)*.45})
  if(head)head.rotation.z=.1*Math.sin(phase)+hop*.39
  if(tail)tail.rotation.y=.27*Math.sin(phase*.5)
  wings.forEach((w,k)=>{w.rotation.x=(k?1:-1)*(.26+.22*Math.sin(phase)+hop*.94)})
 }
}

function scenery(id){
 let a=width/2,b=depth/2
 scene.background=new T.Color(theme[0])
 floor.scale.set(width,depth,1)
 floorMat.map?.dispose()
 floorMat.map=paint(2048,(c,n)=>{
 c.scale(n/width,n/depth);c.translate(a,b)
 c.fillStyle=theme[1];c.fillRect(-a,-b,width,depth)
 function stroke(color,w,dash=[]){c.strokeStyle=color;c.lineWidth=w;c.setLineDash(dash);c.stroke()}
 function dot(x,z,r,color){c.fillStyle=color;c.beginPath();c.arc(x,z,r,0,2*PI);c.fill()}
 if(id>=4){landscape(c,id)}else if(id===0){
 const sky=c.createLinearGradient(-a,-b,a,b)
 sky.addColorStop(0,'#151948');sky.addColorStop(.52,'#41267c');sky.addColorStop(1,'#122c59')
 c.fillStyle=sky;c.fillRect(-a,-b,width,depth)
 for(let j=0;j<1300;j++)dot(Math.random()*width-a,Math.random()*depth-b,Math.random()*.05,'#ffffff99')
 for(let i of [-1,1]){
 let x=i*10,z=-i*4
 for(let r of [4,8,13]){c.beginPath();c.arc(x,z,r,0,2*PI);stroke('#97dcff40',.045)}
 dot(x,z,2.4,'#806dec');dot(x+.43,z+.22,2.28,'#554095')
 c.beginPath();c.ellipse(x,z,3.4,.84,-.5,0,2*PI);stroke('#ffd184',.19)
 }
 }else if(id===2){
 for(let i=-7;i<7;i++)for(let j=-5;j<5;j++){
 let x=i*4,z=j*4
 c.fillStyle=['#9cddff','#ffcf91','#b1edcd','#d5bdff'][(i+2*j+40)%4]
 c.beginPath();c.roundRect(x+.04,z+.04,3.92,3.92,.22);c.fill()
 for(let u of [1,3])for(let v of [1,3]){
 dot(x+u,z+v+.07,.49,'#11114417');dot(x+u,z+v,.49,'#ffffff36')
 }
 }
 }else{
 let race=id===1
 c.fillStyle=race?'#459d79':'#87cd68';c.fillRect(-a,-b,width,depth)
 for(let j=0;j<800;j++)dot(Math.random()*width-a,Math.random()*depth-b,.03+Math.random()*.12,'#15573320')
 for(let row of [-14,0,14]){
 c.beginPath()
 for(let x=-a;x<=a;x+=.125)c.lineTo(x,row+3*Math.sin(x*.26+row))
 if(race){stroke('#fffbe7',6);stroke('#ed5754',6,[.7,.7]);stroke('#454960',5.35);stroke('#ffe784',.105,[.9,.65])}
 else stroke('#e9ce8d',3.6)
 }
 if(race){
 c.rotate(.62)
 for(let i=0;i<10;i++)for(let j=0;j<2;j++){c.fillStyle=(i+j)%2?'#22243a':'#fff';c.fillRect(j*.5+3,i*.5-3,.51,.51)}
 }else for(let i=-15;i<16;i++){
 let x=Math.sin(i*.45)*4+(i%2)*.75,z=i*1.5
 dot(x,z,.35,'#38835388')
 for(let k of [-1,0,1])dot(x+k*.32,z-.56+Math.abs(k)*.12,.135,'#38835388')
 }
 }
 })
 if(id===0){
 for(let i=0;i<250;i++){let x=rand(84)-42,z=rand(68)-34;if(Math.abs(x)>a||Math.abs(z)>b)mesh(arena,ball,'#ffffff',x,-1,z,.04,.04,.04)}
 for(let i of [-1,1]){
 let p=group(arena,i*(a+1.9),0,-b*.58)
 mesh(p,ball,i>0?'#9972ff':'#ff8832',0,0,0,1.55,1.55,1.55)
 mesh(p,new T.TorusGeometry(2.1,.14,10,64),'#ffd463',0,0,0).rotation.x=1.2
 let r=group(arena,i*(a+1.45),0,b*.6);r.rotation.z=i*.45;boats.push(r)
 mesh(r,tube,'#fafaff',0,1,0,.57,2,.57);mesh(r,cone,'#ff3652',0,2.54,0,.58,1.12,.58)
 mesh(r,ball,'#187aff',0,1.28,.5,.32,.32,.16)
 for(let j of [-1,1])mesh(r,cone,'#ff3652',j*.6,.46,0,.32,1.12,.32)
 mesh(r,cone,'#ffbf19',0,-.5,0,.38,1,.38).rotation.x=PI
 }
 }
 for(let i of [-1,1]){
 mesh(arena,cube,theme[2],0,-.09,i*(b+.1),width+.4,.28,.2)
 mesh(arena,cube,theme[2],i*(a+.1),-.09,0,.2,.28,depth)
 if(id===1){
 mesh(arena,cube,'#292c41',i*(a+2),-.27,0,4,.2,depth+8)
 mesh(arena,cube,'#292c41',0,-.27,i*(b+2),width,.2,4)
 for(let k=-b;k<b;k+=2)mesh(arena,cube,'#ffffff',i*(a+2),-.14,k,.13,.04,1)
 for(let k=-a;k<a;k+=2)mesh(arena,cube,'#ffffff',k,-.14,i*(b+2),1,.04,.13)
 truck(i*(a+2),i*2,i>0?'#ff5724':'#43db46',i*1.38)
 truck(i*a*.55,i*(b+2),i>0?'#fd2677':'#39bfff',0)
 for(let j=0;j<8;j++)for(let k=0;k<2;k++)mesh(arena,cube,(k+j)%2?'#ffffff':'#111324',k*.48,-.1,i*(b+.35+j*.46),.48,.08,.46)
 }
 if(id===2)for(let j=0;j<2;j++)for(let k=-16;k<=16;k++){
 let h=.45+rand(4)*.45,color=palette[rand(6)],x=j?k*1.6:i*(a+1.15),z=j?i*(b+1.15):k*1.6
 if(!j&&Math.abs(z)>b)continue
 mesh(arena,cube,color,x,h/2,z,1.55,h,1.55)
 for(let u of [-.37,.37])for(let v of [-.37,.37])mesh(arena,tube,color,x+u,h,z+v,.23,.29,.23)
 }
 if(id===3){
 dinosaur(i*(a+2.3),i*b*.33)
 for(let k=-13;k<=13;k++){
 let x=k*2,z=i*(b+2.6+Math.random()),h=1+Math.random()*1.5
 mesh(arena,tube,'#925035',x,.7,z,.21,1.5,.21)
 mesh(arena,cone,k%2?'#16825d':'#6ab92a',x,1.6,z,1.05,h,1.05)
 }
 }
 }
}
const keys=new Set(),shadowMat=new T.MeshBasicMaterial({color:0x0f1234,transparent:true,opacity:.26,depthWrite:false})
const shadowGeo=new T.CircleGeometry(.65,24)
let audio,muted=false
function wake(){if(!muted&&window.AudioContext){audio??=new AudioContext();audio.resume()}}
addEventListener('pointerdown',wake)
function tone(f,end,delay=0,duration=.2){
 if(!audio||muted)return
 let o=audio.createOscillator(),g=audio.createGain(),t=audio.currentTime+delay
 o.frequency.setValueAtTime(f,t);o.frequency.exponentialRampToValueAtTime(end,t+duration)
 g.gain.setValueAtTime(.001,t);g.gain.exponentialRampToValueAtTime(.115,t+.015);g.gain.exponentialRampToValueAtTime(.001,t+duration)
 o.connect(g).connect(audio.destination);o.start(t);o.stop(t+duration)
}
el('#sound').onclick=()=>{muted=!muted;db.muted=muted;save();el('#sound').textContent=muted?'🔇':'🔊';if(!muted){wake();tone(600,900)}}
function start(slot){
 if(arena){scene.remove(arena);arena.traverse(o=>{if(o.geometry&&![ball,tube,cube,cone,rounded,shadowGeo].includes(o.geometry))o.geometry.dispose()})}
 arena=group(scene);boats=[];particles=[];dice=[];parts=[];drag=null;wins=freeze=warning=0;target=run.mode===2?run.bond:4;scale=1;hole.position.set(0,0,0)
 width=52;depth=40
 focus.x=focus.z=0;camera.zoom=1
 theme=themes[run.map];scenery(run.map)
 // Keep a clear starting area and a guaranteed pair for the first goal.
 let spots=[{x:-4.3,z:-1.8},{x:4.5,z:1.6}]
 for(let i=0;i<5000&&spots.length<58;i++){
 let x=(Math.random()-.5)*(width-5),z=(Math.random()-.5)*(depth-5)
 if(Math.hypot(x,z)<4.3||spots.some(p=>Math.hypot(p.x-x,p.z-z)<5.6))continue
 spots.push({x,z})
 }
 let bag=Array.from({length:spots.length-2},(_,i)=>1+i%6)
 for(let i=bag.length-1;i;i--){let j=rand(i+1);[bag[i],bag[j]]=[bag[j],bag[i]]}
 bag.push(3,1)
 if(slot)spots=slot.dice.map(([x,z,v,inside,fall])=>({x,z,v,inside,fall}))
 for(let {x,z,v:stored,inside,fall} of spots){
 let v=stored||bag.pop(),o=mesh(arena,rounded,face(v),x,.5,z),shadow=mesh(arena,shadowGeo,shadowMat,x+.07,.009,z-.04)
 shadow.rotation.x=-PI/2;if(fall)o.visible=shadow.visible=false;dice.push({x,z,v,o,shadow,inside,fall:fall?time-1:0})
 }
 populateWorld(run.map);redraw();resize()
}
let unit,offset,baseUnit
const tilt=.86,focus={x:0,z:0}
function resize(){
 renderer.setPixelRatio(Math.min(devicePixelRatio,2));renderer.setSize(innerWidth,innerHeight,false)
 offset=innerHeight*.5-10
 baseUnit=unit=Math.max(Math.min(32,innerWidth/12,innerHeight/10),Math.sqrt(innerWidth*Math.max(180,innerHeight-115)/(465*tilt)))
 Object.assign(camera,{left:-innerWidth/2/unit,right:innerWidth/2/unit,top:offset/unit,bottom:(offset-innerHeight)/unit})
 camera.position.set(focus.x,40*tilt,focus.z+40*Math.sqrt(1-tilt*tilt));camera.lookAt(focus.x,0,focus.z);camera.updateProjectionMatrix()
}
function eat(d){
 let total=parts.reduce((a,b)=>a+b,d.v)
 if(total>target||(!parts.length&&total===target)){
 warning={end:time+.88,msg:total>target?total+' is too much! Try a smaller die.':'Use at least two dice!'}
 clean=false;streak=0
 if(run.level>=2){parts=[];warning.msg='Try a new sum!'}
 if(run.level===3){
 if(run.mode===1){remaining=Math.max(0,remaining-5);warning.msg+=' −5 seconds';updateClock()}
 else{points=Math.max(0,points-50);warning.msg+=' −50 pts'}
 }
 checkpoint();d.bounce=time;tone(300,145);redraw();return
 }
 parts.push(d.v);warning=0;d.bounce=0;d.fall=time;d.shadow.visible=false
 tone(500+d.v*60,130,0,.34);tone(240,80,.32,.14)
 if(total===target){
 streak=clean?streak+1:0
 award=100+(clean?50:0)+(streak===3?100:streak===5?250:0)+(target===20?200:0)
 points+=award;reward();db.bests[key(run)]=Math.max(points,db.bests[key(run)]||0)
 wins++;board();freeze=time+bonusSeconds+.9;caught=countdown=0;drag=null
 for(let i=0;i<4;i++){let f=[523,659,784,1046][i];tone(f,f,.33+i*.1,.38)}
 for(let i=0;i<30;i++){
 let a=i*2.4,p=mesh(arena,cube,palette[i%6],hole.position.x,.2,hole.position.z,.14,.24,.06)
 particles.push({p,v:new T.Vector3(3*Math.cos(a),4+Math.random()*4,3*Math.sin(a))})
 }
 }
 redraw();checkpoint()
}
function update(dt){
 if(freeze&&time>=freeze){
 bonus=false;drag=null
 for(const d of dice){
  if(!d.fall)d.o.visible=d.shadow.visible=true
  d.inside=Math.hypot(d.x-hole.position.x,d.z-hole.position.z)<1.85
 }
 nextGoal();redraw();checkpoint()
 }else if(freeze&&freeze-time<=bonusSeconds){
  bonus=true
  const left=Math.ceil(freeze-time)
  if(left!==countdown){countdown=left;redraw();checkpoint()}
 }
 if(warning&&time>warning.end){warning=0;redraw()}
 let p=hole.position,x=+keys.has('ArrowRight')-keys.has('ArrowLeft'),z=+keys.has('ArrowDown')-keys.has('ArrowUp')
 if(drag){x=focus.x+(drag.x-innerWidth/2)/unit-p.x;z=focus.z+(drag.y-offset)/(unit*tilt)-p.z}
 let len=Math.hypot(x,z),step=Math.min(dt*(bonus?9.5:6.5),drag?len:Infinity)
 if((!freeze||bonus)&&len&&!dice.some(d=>d.fall&&time-d.fall<.39)){
 p.x=clamp(p.x+x/len*step,2.35-width/2,width/2-2.35);p.z=clamp(p.z+z/len*step,2.35-depth/2,depth/2-2.35)
 }
 scale+=(1+Math.min(10,wins)*.043-scale)*(1-Math.exp(-dt*5))
 // Exponential tracking keeps the same response at different frame rates.
 const follow=1-Math.exp(-dt*8)
 focus.x+=(p.x-focus.x)*follow;focus.z+=(p.z-focus.z)*follow
 camera.position.x=focus.x;camera.position.z=focus.z+40*Math.sqrt(1-tilt*tilt)
 let zoom=1-(scale-1)*.15; if(Math.abs(camera.zoom-zoom)>.0001){camera.zoom=zoom;camera.updateProjectionMatrix()}unit=baseUnit*camera.zoom;hole.scale.set(scale,1,scale);cut.set(p.x,p.z,hole.scale.x*well.scale.x)
 for(let d of dice){
 let dist=Math.hypot(d.x-p.x,d.z-p.z),o=d.o
 if(bonus){o.visible=d.shadow.visible=false;continue}
 if(dist>Math.max(1.55,cut.z+.15))d.inside=false
 if(d.fall){
 let t=time-d.fall
 if(t<.6){
 let k=Math.max(0,1-t*4)**2
 o.position.set(p.x+(d.x-p.x)*k,.5+1.35*t-16*t*t,p.z+(d.z-p.z)*k)
 o.rotation.set((p.z-d.z)*t*6,t*2,(d.x-p.x)*t*6)
 }else o.visible=false
 if(t>2&&dist>3.4){
 let counts=Array(7).fill(0);for(let other of dice)if(!other.fall)counts[other.v]++
 let min=Math.min(...counts.slice(1)),choices=[1,2,3,4,5,6].filter(v=>counts[v]===min);d.v=choices[rand(choices.length)]
 o.material=face(d.v);o.rotation.set(0,0,0);o.position.set(d.x,.5,d.z);o.visible=d.shadow.visible=true;d.fall=0
 }
 }else{
 if(d.bounce){let t=Math.min(1,(time-d.bounce)*3);o.position.y=.5+1.8*t*(1-t);o.rotation.z=.19*Math.sin(t*PI*2);if(t===1)d.bounce=0}
 o.visible=d.shadow.visible=true
 if(!freeze&&!d.inside&&dist<cut.z*.94){d.inside=true;eat(d)}
 }
 }
 for(const b of bots)b.o.visible=!freeze
 animateWorld(dt)
 for(let r of boats)r.position.y=.6+.19*Math.sin(time*2)
 particles=particles.filter(({p,v})=>{v.y-=15*dt;p.position.addScaledVector(v,dt);p.rotation.x+=dt*8;p.rotation.z+=dt*6;if(p.position.y<0){arena.remove(p);return false}return true})
}
const names=['Learning','Timed','Number Bonds'], levels=['Beginner','Normal','Challenge','Expert']
const modes=[...document.querySelectorAll('.mode')],saveKey='diceMath.v3'
let db={ring:0,die:0,cap:20,seconds:120,allow:true,race:false,visits:[],longest:0,practice:{},stars:0,bests:{},mode:0,level:0,map:0,bond:10},playing=false,selected,run,points,remaining,clean,streak,award,tick,storedSecond
function unavailable(){el('#storage').textContent='Browser storage unavailable. Progress lasts for this visit only.'}
const familyKey='diceMath.family.v1'
function freshPlayer(){
 return {ring:0,die:0,cap:20,seconds:120,allow:true,race:false,visits:[],longest:0,practice:{},stars:0,bests:{},mode:0,level:0,map:0,bond:10}
}
let family={active:0,children:[{name:'Player 1',data:db}]},readable=true
try{
 const existing=localStorage.getItem(familyKey)
 if(existing){
 const loaded=JSON.parse(existing)
 if(!loaded.children?.[loaded.active]?.data)throw Error()
 family=loaded;db=family.children[family.active].data
 }else Object.assign(db,JSON.parse(localStorage.getItem(saveKey)||'{}'))
}catch{readable=false;unavailable()}
function save(){
 try{if(!readable)throw Error();localStorage.setItem(familyKey,JSON.stringify(family));return true}
 catch{unavailable();return false}
}
const child=()=>family.children[family.active]
function refreshPlayers(){
 const select=el('#players')
 select.replaceChildren(...family.children.map((p,i)=>new Option(p.name,i)))
 select.selectedIndex=family.active
}
function switchChild(i){
 family.active=i;db=child().data
 muted=!!db.muted;el('#sound').textContent=muted?'🔇':'🔊'
 equip();menu();run=choice();start();update(0);renderer.render(scene,camera)
}
el('#players').onchange=e=>switchChild(e.target.selectedIndex)
function editPlayer(add){
 const field=el(add?'#newName':'#childName'),name=field.value.trim()
 if(!name||family.children.some((p,i)=>(add||i!==family.active)&&p.name.toLowerCase()===name.toLowerCase())){
 el('#nameMsg').textContent='Choose a unique name.';return
 }
 if(add){
 const data={...freshPlayer(),allow:db.allow,seconds:db.seconds,cap:db.cap,bond:Math.min(10,db.cap)}
 family.children.push({name,data});switchChild(family.children.length-1)
 }else{
 child().name=name;refreshPlayers();el('#who').textContent=name
 if(save())el('#nameMsg').textContent='Name saved.'
 }
}
el('#addChild').onclick=()=>editPlayer(true)
el('#rename').onclick=()=>editPlayer(false)
let attempt=0
function gate(change=false){
 screen('gate')
 el('#pinForm').reset();el('#pinError').textContent=''
 el('#pinHeading').textContent=change?'Change adult PIN':family.pin?'Adult PIN':'Set an adult PIN'
 el('#setup').hidden=!!family.pin&&!change
 el('#pinNote').textContent=family.pin&&!change?'Enter the adult PIN to view reports and settings.':'Choose 4–8 digits for all profiles. Keep the PIN somewhere safe. There is no recovery service.'
 el('#pinGo').textContent=family.pin&&!change?'Unlock':'Save PIN'
 el('#pin').focus()
}
async function fingerprint(value,salt){
 const encoder=new TextEncoder(),api=crypto.subtle
 const key=await api.importKey('raw',encoder.encode(value),'PBKDF2',false,['deriveBits'])
 const bits=await api.deriveBits({name:'PBKDF2',hash:'SHA-256',iterations:600000,salt:new Uint8Array(salt)},key,256)
 return Array.from(new Uint8Array(bits)).join('.')
}
el('#pinForm').onsubmit=async e=>{
 e.preventDefault()
 const pin=el('#pin').value,setup=!el('#setup').hidden,error=el('#pinError')
 if(Date.now()<family.until){error.textContent='Please wait '+Math.ceil((family.until-Date.now())/1000)+' seconds.';return}
 if(!/^[0-9]{4,8}$/.test(pin)){error.textContent='Use 4–8 digits.';return}
 if(setup&&pin!==el('#confirmPin').value){error.textContent='The PINs do not match.';return}
 const current=++attempt
 error.textContent='Checking…'
 try{
 const salt=setup?Array.from(crypto.getRandomValues(new Uint8Array(16))):family.pin.salt
 const hash=await fingerprint(pin,salt)
 if(current!==attempt)return
 if(!setup&&hash!==family.pin.hash){
 family.failed=(family.failed||0)+1
 if(family.failed>=5){family.until=Date.now()+30000;family.failed=0}
 save();error.textContent=family.until>Date.now()?'Try again in 30 seconds.':'Incorrect PIN. Try again.'
 el('#pin').value='';el('#pin').focus();return
 }
 const old=family.pin
 if(setup)family.pin={salt,hash}
 family.failed=family.until=0
 if(!save()&&setup){family.pin=old;error.textContent='Could not save PIN. Enable browser storage.';return}
 settings()
 }catch{error.textContent='PIN checks need a browser with Web Crypto. Open the game in Edge or Chrome.'}
}
el('#pinBack').onclick=menu
el('#changePin').onclick=()=>gate(true)
addEventListener('blur',()=>{if(!el('#adults').hidden||!el('#gate').hidden)menu()})
function choice(){return {cap:db.cap,seconds:db.seconds,race:db.allow&&el("#race").checked,mode:selected,level:el('#level').selectedIndex,map:maps.selectedIndex,bond:+el('#bond').value}}
function key(r){return [r.mode,r.level,r.mode===2?r.bond:0].join('-')+((r.cap||20)!==20&&r.mode!==2?'-cap'+r.cap:'')+(r.mode===1&&(r.seconds||120)!==120?'-sec'+r.seconds:'')+(r.race?'-race':'')}
function title(r){return r.mode===2?'Make '+r.bond:names[r.mode]}
function configure(){
 let r=choice()
 modes.forEach((b,i)=>b.setAttribute('aria-pressed',i===selected))
 el('#description').textContent=['Grow at your own pace. Goals increase up to '+r.cap+'.','Solve as many goals as you can in '+r.seconds+' seconds.','Choose one goal and find different ways to make it.'][selected]
 el('#bondLabel').hidden=selected!==2
 el('#rules').textContent=['Get hints and keep your dice after a mistake.','Keep your dice and work out the remainder yourself.','A mistake clears your current sum.','A mistake clears your sum and costs '+(selected===1?'5 seconds.':'50 points.')][r.level]
 el('#record').textContent='Best for this challenge · '+(db.bests[key(r)]||0)+' pts'
 Object.assign(db,r);save()
}
function screen(id){
 attempt++;el('#pinForm').reset()
 el('#ranking').hidden=true;playing=false;drag=null;keys.clear()
 el('#cover').hidden=false;el('#hud').hidden=el('footer').hidden=true
 for(let s of ['menu','guide','results','closet','adults','gate'])el('#'+s).hidden=s!==id
 el('#cover').scrollTop=0
}
function menu(){
 refreshPlayers();el('#openAdults').textContent=family.pin?'🔒 Parents & teachers':'Set adult PIN'
 screen('menu')
 el('#raceLine').hidden=!db.allow;el('#race').checked=db.allow&&db.race
 for(const option of el('#bond').options)option.disabled=+option.value>db.cap
 if(!maps.options[db.map])db.map=0
 if(db.slot&&!maps.options[db.slot.run.map])db.slot.run.map=0
 selected=db.mode;maps.selectedIndex=db.map;el('#level').selectedIndex=db.level;el('#bond').value=db.bond
 el('#stats').textContent='⭐ '+db.stars+' goals solved'
 let slot=db.slot
 el('#resume').hidden=!slot
 if(slot)el('#resume').textContent='Continue · '+maps.options[slot.run.map].text+' · '+title(slot.run)+' · '+slot.points+' pts'
 el('#replace').textContent=slot?'A new game replaces your paused game. Your records stay saved.':'100 points per goal · 50 extra for a clean sum'
 el('#play').textContent=slot?'New game':'Play'
 configure()
}
function checkpoint(){
 if(!playing)return
 db.slot={bots:bots.map(({x,z,wins,sum,goal,last,wait})=>({x,z,wins,sum,goal,last,wait})),run,points,remaining,clean,streak,wins,target,parts:[...parts],solved:!!freeze,
 rewardState:freeze?{left:freeze-time,caught,award,notice,actors:visitors.map(a=>[a.x,!!a.eaten])}:null,
 x:hole.position.x,z:hole.position.z,dice:dice.map(({x,z,v,inside,fall})=>[x,z,v,!!inside,!!fall])}
 storedSecond=Math.ceil(remaining);save()
}
function pause(){if(playing){checkpoint();menu()}}
function updateClock(){
 let n=Math.max(0,Math.ceil(remaining))
 el('#clock').textContent=Math.floor(n/60)+':'+String(n%60).padStart(2,'0')
 el('#clock').style.color=n<=15?'#ff948c':''
}
function begin(slot){
 run=slot?slot.run:choice();maps.selectedIndex=run.map
 points=streak=award=0;remaining=run.seconds||120;clean=true;time=1
 equip();start(slot)
 if(slot){
 points=slot.points;remaining=slot.remaining;clean=slot.clean;streak=slot.streak;wins=slot.wins;target=slot.target;parts=[...slot.parts]
 scale=1+Math.min(wins,10)*.043
 hole.position.set(slot.x,0,slot.z);focus.x=slot.x;focus.z=slot.z
 if(slot.solved&&slot.rewardState){
  const r=slot.rewardState;freeze=time+r.left;caught=r.caught;award=r.award;notice=r.notice
  bonus=r.left<=bonusSeconds;countdown=Math.ceil(r.left)
  visitors.forEach((a,i)=>{
   const [x,gone]=r.actors[i];a.x=x
   if(gone){a.eaten=time-.6;a.origin=hole.position.clone();a.body.visible=false}
  })
 }else if(slot.solved)nextGoal()
 }
 rivals(slot);el('#cover').hidden=true;el('#hud').hidden=el('footer').hidden=false
 el('#session').textContent=maps.options[run.map].text+' · '+title(run)
 el('#clock').hidden=run.mode!==1
 keys.clear();drag=null;playing=true;tick=performance.now();updateClock();redraw();checkpoint()
}
function nextGoal(){
 let old=target;freeze=0;parts=[];clean=true
 target=goalAfter(wins,old)
}
function finish(){
 const victory=bots.length&&bots.every(b=>wins>b.wins)
 if(victory)db.champ=true
 db.slot=null;save();screen('results')
 el('#summary').textContent=points+' points · '+wins+' goals · Best '+(db.bests[key(run)]||0)+' points'+(bots.length?' · '+el('#ranking').textContent+(victory?' · You won!':''):'')
 tone(650,330,0,.6)
}
function frame(t){
 if(playing){
 let elapsed=Math.max(0,(t-tick)/1000);tick=t;time+=elapsed
 if(run.mode===1&&!freeze){remaining-=elapsed;updateClock()}
 if(remaining>0){update(Math.min(.05,elapsed));if(!freeze)raceStep(Math.min(.05,elapsed))}
 if(remaining<=0)finish()
 else if(storedSecond!==Math.ceil(remaining))checkpoint()
 renderer.render(scene,camera)
 }
 requestAnimationFrame(frame)
}
canvas.onpointerdown=e=>{if(playing){canvas.setPointerCapture(e.pointerId);drag={x:e.clientX,y:e.clientY}}}
canvas.onpointermove=e=>{if(drag)drag={x:e.clientX,y:e.clientY}}
canvas.onpointerup=canvas.onpointercancel=canvas.onlostpointercapture=()=>drag=null
onkeydown=e=>{
 if(!playing)return
 if(e.key==='Escape')pause()
 else if(e.key.startsWith('Arrow')){wake();e.preventDefault();keys.add(e.key)}
}
onkeyup=e=>keys.delete(e.key);onblur=pause
document.addEventListener('visibilitychange',()=>{if(document.hidden)pause()})
addEventListener('pagehide',checkpoint)
el('#pause').onclick=pause
el('#undo').onclick=()=>{if(!freeze&&parts.length){parts.pop();warning=0;redraw();checkpoint()}}
el('#resume').onclick=()=>begin(db.slot)
el('#play').onclick=el('#retry').onclick=()=>begin()
el('#home').onclick=el('#back').onclick=menu
for(let i=2;i<=20;i++)el('#bond').add(new Option(i,i))
modes.forEach((b,i)=>b.onclick=()=>{selected=i;configure()})
maps.onchange=()=>{
 configure()
 run=choice();equip();start();update(0);renderer.render(scene,camera)
}
el('#level').onchange=el('#bond').onchange=configure
let demo=[]
function lesson(){
 screen('guide');demo=[];el('#demo').textContent='? + ? = 4'
 el('#tip').textContent='Tap a die here to start. Try one dot first.'
}
el('#learn').onclick=el('#again').onclick=lesson
document.querySelectorAll('#tutorialDice button').forEach((b,i)=>b.onclick=()=>{
 let v=[1,3,5][i],n=demo.reduce((a,b)=>a+b,0)
 if(n===4)return
 if(v+n>4){el('#tip').textContent=(n+v)+' is too much. Try a smaller die.';tone(300,140);return}
 demo.push(v);n+=v;el('#demo').textContent=demo.join(' + ')+' = '+n
 el('#tip').textContent=n===4?'You made 4! You’re ready to play.':'Now add '+(4-n)+' more.'
 tone(520,n===4?1040:660)
})
muted=!!db.muted;el('#sound').textContent=muted?'🔇':'🔊'
onresize=()=>{resize();renderer.render(scene,camera)}
// Rewards are permanent milestones. Equipping a skin never spends stars.
const rings=[['World',0,''],['Sunburst',3,'#ffe164'],['Bubblegum',10,'#ff98df'],['Laser lime',25,'#acff60']]
const sets=[['Classic',0,palette],['Ocean',5,['#005bbe','#048681','#4848bf','#027899','#16458a','#087463']],['Volcano',15,['#bc1439','#d45000','#902033','#ef4412','#68172b','#ae3020']],['Midnight',30,['#151536','#312466','#152f52','#541f72','#101424','#303158']]]
const collections=[faces]
function equip(){
 const i=db.die
 if(!collections[i])collections[i]=makeFaces(sets[i][2])
 faces=collections[i]
}
const badges=[
 ['🚀 First launch','Solve one goal',()=>db.stars>=1],
 ['🔥 Hat trick','Three clean goals in a row',()=>db.longest>=3],
 ['🎯 Perfect 20','Make 20 without a mistake',()=>db.twenty],
 ['🧭 Explorer','Solve a goal in all six worlds',()=>db.visits.length>=6],
 ['🏆 Speedster','Finish a timed race ahead of both rivals',()=>db.champ],
 ['💎 Star collector','Solve 50 goals',()=>db.stars>=50]]
function earned(){return badges.filter(b=>b[2]())}
function reward(){
 const before=earned().length
 db.stars++;db.longest=Math.max(db.longest,streak)
 if(clean&&target===20)db.twenty=true
 if(!db.visits.includes(run.map))db.visits.push(run.map)
 db.practice[target]??=[0,0]
 db.practice[target][0]++;if(clean)db.practice[target][1]++
 const unlock=[...sets,...rings].find(s=>s[1]===db.stars)
 notice=unlock?'Unlocked '+unlock[0]:earned().length>before?'Achievement earned!':''
}
function wardrobe(){
 screen('closet')
 for(const [id,list] of [['ring',rings],['die',sets]]){
 const parent=el('#'+id);parent.replaceChildren()
 list.forEach(([name,cost,color],i)=>{
 const b=document.createElement('button')
 b.disabled=cost>db.stars;b.setAttribute('aria-pressed',db[id]===i)
 const chip=document.createElement('i')
 chip.style.background=id==='ring'?(color||'#67f5ff'):'linear-gradient(120deg,'+color.join(',')+')'
 chip.className=id;b.append(chip,name,document.createElement('br'),b.disabled?'🔒 '+cost+' ★':db[id]===i?'✓ On':'Equip')
 b.onclick=()=>{db[id]=i;save();wardrobe()};parent.append(b)
 })
 }
 el('#medals').replaceChildren()
 badges.forEach(([name,desc,test])=>{
 const item=document.createElement('div');item.className=test()?'won':'locked'
 item.textContent=name+(test()?' ✓':'');let info=document.createElement('small');info.textContent=desc;item.append(info);el('#medals').append(item)
 })
 el('#balance').textContent=db.stars+' stars · '+earned().length+' of '+badges.length+' achievements'
}
function settings(){
 el('#who').textContent=el('#childName').value=child().name;el('#newName').value=el('#nameMsg').textContent=''
 screen('adults')
 el('#limit').value=db.cap;el('#minutes').value=db.seconds
 el('#allow').checked=db.allow
 const report=el('#report');report.replaceChildren()
 for(const [goal,[total,first]] of Object.entries(db.practice)){
 let row=report.insertRow()
 for(const value of [goal,total,first])row.insertCell().textContent=value
 }
 el('#empty').hidden=report.rows.length>0
}
el('#apply').onclick=()=>{
 db.cap=+el('#limit').value;db.seconds=+el('#minutes').value;db.allow=el('#allow').checked
 if(!db.allow)db.race=false
 db.bond=Math.min(db.cap,db.bond);save();menu()
}
el('#openCloset').onclick=wardrobe;el('#openAdults').onclick=()=>gate()
el('#closeCloset').onclick=el('#cancel').onclick=menu
el('#race').onchange=configure
for(let i=4;i<=20;i++)el('#limit').add(new Option(i,i))
let notice='',bots=[]
function goalAfter(count,old){
 if(run.mode===2)return run.bond
 const high=Math.min(run.cap||20,5+count*2)
 let n;do{n=high-rand(Math.min(4,high-1))}while(n===old)
 return n
}
function board(){
 el('#ranking').hidden=!bots.length
 el('#ranking').textContent='You '+wins+bots.map(b=>'   ·   '+b.name+' '+b.wins).join('')
}
function rivals(slot){
 for(const b of bots){b.skin.map.dispose();b.skin.dispose()}
 bots=[]
 if(run.race)for(let i=0;i<2;i++){
 const data=slot?.bots?.[i]||{x:i?14:-14,z:i?8:-8,wins:0,sum:0,goal:run.mode===2?run.bond:4,last:-1,wait:0}
 const skin=new T.MeshBasicMaterial({transparent:true,depthWrite:false})
 const o=mesh(arena,plane,skin,data.x,.045,data.z,2.45,2.45);o.rotation.x=-PI/2
 const b={...data,skin,o,name:i?'Zip':'Ace',color:i?'#ff9ea2':'#fff17c',speed:i?2.1:2.55}
 bots.push(b);paintBot(b)
 }
 board()
}
function paintBot(b){
 b.skin.map?.dispose()
 b.skin.map=paint(256,c=>{
 c.fillStyle=b.color;c.beginPath();c.arc(128,128,123,0,7);c.fill()
 c.fillStyle='#1c2147';c.beginPath();c.arc(128,128,108,0,7);c.fill()
 c.textAlign='center';c.fillStyle=b.color;c.font='bold 48px Arial';c.fillText(b.name,128,106)
 c.fillStyle='white';c.font='bold 54px Arial';c.fillText(b.sum+'/'+b.goal,128,175)
 })
}
function raceStep(dt){
 for(const b of bots){
 b.o.visible=Math.hypot(b.x-hole.position.x,b.z-hole.position.z)>3.5
 if((b.wait-=dt)>0)continue
 let best=Infinity,index=-1
 dice.forEach((d,i)=>{
 const left=b.goal-b.sum
 if(i===b.last||d.fall||d.v>left||(!b.sum&&d.v===left))return
 const cost=Math.hypot(d.x-b.x,d.z-b.z)+(left===d.v?0:2)
 if(cost<best){index=i;best=cost}
 })
 if(index<0){b.last=-1;continue}
 const d=dice[index],x=d.x-b.x,z=d.z-b.z,l=Math.hypot(x,z)
 if(l<.45){
 b.last=index;b.sum+=d.v;b.wait=.65
 if(b.sum===b.goal){b.wins++;b.sum=0;b.goal=goalAfter(b.wins,b.goal);b.wait=1.4;board()}
 paintBot(b)
 }else{b.x+=x/l*b.speed*dt;b.z+=z/l*b.speed*dt;b.o.position.set(b.x,.045,b.z)}
 }
}
function landscape(c,id){
 const ice=id===5
 c.fillStyle=ice?'#9cdef3':'#10a9ba';c.fillRect(-26,-20,52,40)
 for(let i=0;i<400;i++){
 c.beginPath();c.arc(rand(52)-26,rand(40)-20,.4,0,PI);c.lineWidth=.055;c.strokeStyle='#ffffff54';c.stroke()
 }
 for(let x of [-21,-7,7,21])for(let z of [-14,0,14]){
 c.save();c.translate(x,z);c.rotate(.4*Math.sin(z+x))
 c.beginPath();c.ellipse(0,0,6,4.8,0,0,7);c.strokeStyle='#ffffff88';c.lineWidth=.42;c.stroke()
 c.fillStyle=ice?'#dfefff':'#ffd382';c.fill()
 if(ice){
 c.strokeStyle='#a0d6f8';c.lineWidth=.18
 for(let j=0;j<6;j++){c.rotate(PI/3);c.beginPath();c.moveTo(0,0);c.lineTo(0,3);c.moveTo(-.8,1.6);c.lineTo(0,2.4);c.lineTo(.8,1.6);c.stroke()}
 }else{
 c.strokeStyle='#b44e26';c.lineWidth=.28;c.beginPath();c.moveTo(-.9,-.9);c.lineTo(.9,.9);c.moveTo(-.9,.9);c.lineTo(.9,-.9);c.stroke()
 c.setLineDash([.45,.45]);c.beginPath();c.moveTo(1,0);c.quadraticCurveTo(2,-3,5,.2);c.stroke()
 }
 c.restore()
 }
 for(let side of [-1,1])for(let k=-4;k<=4;k++){
 let x=side*27,z=k*5
 if(ice){
 for(let j=0;j<3;j++)mesh(arena,cone,['#6c88eb','#b5faff','#ffffff'][j],x+j*side,1,z+j*.75,.95,2+rand(4),.95)
 }else{
 mesh(arena,tube,'#994322',x,1,z,.24,2.6,.24)
 for(let j=0;j<5;j++){let a=j*1.257;mesh(arena,ball,'#36b773',x+Math.cos(a),2.4,z+Math.sin(a),1.35,.24,.5).rotation.y=-a}
 }
 if(k%2===0){
 const g=group(arena,k*5,0,side*21.6)
 if(ice){
 mesh(g,ball,'#24315e',0,.85,0,.68,1,.62);mesh(g,ball,'#ffffff',0,.73,.28,.54,.72,.42)
 for(let j of [-1,1])mesh(g,ball,'#172136',j*.21,1.25,.59,.075,.082,.08)
 mesh(g,cone,'#ff9226',0,1,.77,.18,.38,.18).rotation.x=PI/2
 }else{
 mesh(g,ball,'#823f23',0,.3,0,2,.64,.76);mesh(g,tube,'#602819',0,1.5,0,.1,3,.1)
 mesh(g,cube,'#fff0ce',0,2,.12,2.1,1.4,.11);mesh(g,cube,'#ff3d54',0,3,.1,.9,.5,.15)
 }
 }
 }
}

themes.push(['#157ca3','#26bccc','#fff090'],['#428bcd','#9cdef3','#dbfeff'])
equip();menu();run=choice();start();update(0);renderer.render(scene,camera);requestAnimationFrame(frame)
