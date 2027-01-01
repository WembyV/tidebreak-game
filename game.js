"use strict";
const $ = s => document.querySelector(s);
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(34, 1, .1, 160);
let renderer;
try {
  renderer = new THREE.WebGLRenderer({canvas:$("canvas"),antialias:true});
} catch (error) {
  $("section p").textContent = "瀏覽器未能啟動 WebGL。請啟用硬體加速後重新整理。";
  $("#action").hidden = true;
  throw error;
}
renderer.setPixelRatio(Math.min(devicePixelRatio,2));
scene.background = new THREE.Color(0xeacba6);
scene.fog = new THREE.FogExp2(0x443846,.035);
scene.add(new THREE.HemisphereLight(0xe2daee,0x69505e,1.9));
const sun = new THREE.DirectionalLight(0xf3d3b9,2.0);
sun.position.set(-5,9,5); scene.add(sun);
const materials = new Map();
function material(color) {
  if (!materials.has(color)) materials.set(color,new THREE.MeshStandardMaterial({color,roughness:.76,flatShading:true}));
  return materials.get(color);
}
const cube = new THREE.BoxGeometry(), round = new THREE.SphereGeometry(1,12,8);
const barrel = new THREE.CylinderGeometry(1,1,1,16);
function shape(geo,color,x,y,z,w,h,d,parent=scene) {
  const mesh = new THREE.Mesh(geo,material(color));
  mesh.position.set(x,y,z); mesh.scale.set(w,h,d); parent.add(mesh); return mesh;
}
function box(...params){return shape(cube,...params)}
function beam(a,b,width,color) {
  const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
  const mid=start.clone().lerp(end,.5), delta=end.sub(start);
  const obj=box(color,mid.x,mid.y,mid.z,width,delta.length(),width);
  obj.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),delta.normalize());
}
const suitFinishes = new Map();
function suitMaterial(part){
  if(!suitFinishes.has(part.finish)){
    const glass=part.finish==="glass", lit=part.finish==="light";
    const mat=new THREE.MeshPhysicalMaterial({
      color:({glass:0x263044,shell:0xc0b6a8,rust:0x852e40,brass:0xb38c56,light:0xbbe7ea})[part.finish]||"#"+part.color,
      roughness:glass?.16:part.finish==="rubber"?.84:.36,
      metalness:["steel","brass"].includes(part.finish)?.55:.10,
      clearcoat:glass?1:.25,
      emissive:lit?0x69ffe5:0x000000, emissiveIntensity:lit?.65:0
    });
    suitFinishes.set(part.finish,mat);
  }
  return suitFinishes.get(part.finish);
}
const castTemplates = {};
for(const [name,parts] of Object.entries(CAST)){
  const group=new THREE.Group();
  const joints={};
  if(name==="Diver"){
    for(const [id,definition] of Object.entries(DIVER_RIG)){
      const pivot=new THREE.Group();
      pivot.name=id;
      pivot.position.fromArray(definition.pos);
      if(definition.parent)pivot.position.sub(new THREE.Vector3(...DIVER_RIG[definition.parent].pos));
      (joints[definition.parent]||group).add(pivot);
      joints[id]=pivot;
    }
  }
  for(const part of parts){
    const geo=new THREE.BufferGeometry();
    geo.setAttribute("position",new THREE.Float32BufferAttribute(part.vertices,3));
    if(part.indices)geo.setIndex(part.indices);
    geo.computeVertexNormals();
    const mesh=new THREE.Mesh(geo,part.finish?suitMaterial(part):material("#"+part.color));
    mesh.position.set(...part.pos);mesh.name=part.name;(joints[part.joint]||group).add(mesh);
  }
  castTemplates[name]=group;
}
function actor(name){const group=castTemplates[name].clone();scene.add(group);return group}
const platforms=[[-6,10,0],[12,20,.55],[22,30,1],[32,41,0],[43,53,.7],[55,75,0]];
scene.background=abbeySky();
const cone=new THREE.ConeGeometry(1,1,8);
const windowMat=new THREE.MeshBasicMaterial({map:roseGlass(),transparent:true});
const windowGeo=new THREE.PlaneGeometry(1,1);
function lancet(x,y,z,r,height,color){
  for(const sign of [-1,1]){
    const curve=new THREE.QuadraticBezierCurve3(new THREE.Vector3(x+sign*r,y,z),
      new THREE.Vector3(x+sign*r,y+height*.59,z),new THREE.Vector3(x,y+height,z));
    scene.add(new THREE.Mesh(new THREE.TubeGeometry(curve,10,.11,6,false),material(color)));
  }
}
function bellTower(x,z,h){
  box(0x262435,x,h*.5-2,z,2.2,h,2.3);
  box(0x504452,x,h-2,z,2.6,.25,2.7);
  shape(cone,0x25202d,x,h-.15,z,1.75,3.7,1.75);
  for(const side of [-1,1]){
    const px=x+side*.67;
    box(0x63505d,px,h-3.5,z+1.18,.11,2.6,.15);
    shape(cone,0x57404c,px,h-1.65,z+1.18,.20,1.15,.20);
  }
  box(0x84605b,x,h+2,z,.07,.8,.07);
}
for(const [a,b,h] of platforms){
  box(0x3d3542,(a+b)/2,h-.45,0,b-a,.9,2.4);
  box(0x96838a,(a+b)/2,h-.07,0,b-a,.14,2.55);
  for(let x=a+.12;x<b;x+=1.1){
    const w=Math.min(1.04,b-x);
    box(0x655865,x+w/2,h-.22,1.22,w,.25,.09);
  }
  for(let x=a+.6;x<b;x+=3.1){
    box(0x332e3b,x,h-2,0,.51,3.6,1.7);
    box(0x6d5b65,x,h-.56,.03,.77,.23,1.95);
    if(x+3.1<b)lancet(x+1.55,h-2.55,1.00,1.52,1.73,0x594c59);
  }
}
// Broken cloister bays leave silhouettes and projectile lanes clear.
for(let i=0;i<15;i++){
  const x=-9+i*6.5,z=-7.7-(i%3)*1.1,top=2.25+(i%4)*.42;
  for(const dx of [-2.5,2.5]){
    box(0x443b4a,x+dx,top/2-1,z,.45,top+2,.69);
    box(0x6b5964,x+dx,top-.13,z,.70,.26,.88);
    shape(cone,0x594958,x+dx,top+.62,z,.39,1.3,.39);
  }
  if(i%4!==2)lancet(x,top,z,2.5,2.65,0x6a5561);
  if(i%3===1){
    const rose=new THREE.Mesh(windowGeo,windowMat);
    rose.position.set(x,top+1.08,z+.02);rose.scale.setScalar(1.75);scene.add(rose);
    beam([x,top+.19,z],[x,-1.5,z],.09,0x65535f);
  }
}
for(const [x,z,h] of [[-12,-19,7],[1,-21,7.4],[5,-22,9],[20,-27,8],[34,-21,10],[50,-24,7],[63,-19,9],[73,-10,10.5]])bellTower(x,z,h);
const wickMat=new THREE.MeshBasicMaterial({color:0xffbc76});
const flames=[];
for(const [a,b,h] of platforms){
  for(let x=a+1;x<b-1;x+=4.8){
    box(0x54414a,x,h+.45,-.99,.12,.9,.12);
    shape(barrel,0x9a7254,x,h+.93,-.99,.24,.13,.24);
    for(const dx of [-.11,0,.11]){
      const rise=dx===0?.13:0;
      shape(barrel,0xb29478,x+dx,h+1.05+rise,-.99,.038,.25,.038);
      const flame=new THREE.Mesh(cone,wickMat);
      flame.position.set(x+dx,h+1.24+rise,-.99);flame.scale.set(.045,.13,.045);scene.add(flame);flames.push(flame);
    }
  }
}
const beacon=shape(round,0xb68e6d,73,6.8,-8.76,.46,.46,.16);
box(0x322b3a,34,-3.5,-10,112,4,7);
for(const stone of [0x322b3a,0x262435,0x504452,0x443b4a,0x3d3542,0x96838a,0x655865,0x332e3b,0x6a5561])weatherStone(material(stone));
// Batch the stationary masonry to keep the colonnade inexpensive on mobile.
scene.updateMatrixWorld(true);
const architecture=new Map();
for(const mesh of [...scene.children]){
  if(!mesh.isMesh||mesh===beacon||mesh.material===wickMat)continue;
  const key=mesh.geometry.uuid+mesh.material.uuid;
  if(!architecture.has(key))architecture.set(key,[]);
  architecture.get(key).push(mesh);
}
for(const group of architecture.values()){
  if(group.length<2)continue;
  const first=group[0],batch=new THREE.InstancedMesh(first.geometry,first.material,group.length);
  group.forEach((mesh,i)=>{batch.setMatrixAt(i,mesh.matrixWorld);scene.remove(mesh)});
  scene.add(batch);
}
const hero=actor("Diver"), groundShadow=shape(round,0x302b36,0,.012,0,.43,.016,.26);
const bones=Object.fromEntries(Object.keys(DIVER_RIG).map(id=>[id,hero.getObjectByName(id)]));
const muzzle=hero.getObjectByName("Emitter aperture");
muzzle.geometry.computeBoundingBox();
const socket=new THREE.Group();
muzzle.geometry.boundingBox.getCenter(socket.position);
socket.position.x=muzzle.geometry.boundingBox.max.x;
muzzle.add(socket);
const burst=new THREE.Mesh(new THREE.OctahedronGeometry(1),new THREE.MeshBasicMaterial({color:0xc7fff2}));
socket.add(burst);
const origin=new THREE.Vector3();
const mix=THREE.MathUtils.lerp;
let gait=0, landingAge=1, shotAge=1, aim=0;

function poseDiver(dt,moving,airborne,trigger=false){
  gait+=dt*(moving?11:2.3);
  const stride=Math.sin(gait);
  // Vertical speed selects extension, tuck, then the reach for the ground.
  const tuck=airborne?1-THREE.MathUtils.smoothstep(Math.abs(vy),.6,7.8):0;
  const rising=airborne?THREE.MathUtils.smoothstep(vy,-2,5):0;
  const impact=landingAge<.23?Math.sin(Math.PI*Math.pow(landingAge/.23,.63)):0;
  aim=mix(aim,trigger||shotAge<.18?1:0,1-Math.exp(-22*dt));
  // First frame releases the bolt, then the elbow kicks and settles.
  const kick=shotAge<.16?Math.sin(Math.PI*Math.pow(shotAge/.16,.56)):0;
  const bob=moving?.025*Math.cos(2*gait):.006*stride;
  bones.Pelvis.position.y=.78+(airborne?0:bob)-.12*impact;
  bones.Thorax.rotation.z=(airborne?-.13-.18*tuck:moving?-.12:-.025)-.23*impact+.17*kick;
  bones.Helmet.rotation.z=-bones.Thorax.rotation.z*.67;
  const swing=airborne?.58*rising-.32:moving?.45*stride:-.22;
  bones.NearShoulder.rotation.z=mix(swing,-bones.Thorax.rotation.z,aim)-.43*kick;
  bones.NearElbow.rotation.z=mix(-.16,0,aim)+.81*kick;
  bones.FarShoulder.rotation.z=mix(airborne?.98*rising-.58:moving?-.68*stride:.09,.54,aim)-.28*kick;
  bones.FarElbow.rotation.z=.38*aim+.25*tuck;
  for(const [side,sign] of [["Near",1],["Far",-1]]){
    const lead=sign===1;
    const lift=Math.max(0,-sign*Math.cos(gait));
    const hip=airborne?(lead?.12+1.03*tuck+.43*rising:-.22+.40*tuck-.43*rising):moving?.63*sign*stride:.08*sign;
    const knee=airborne?(lead?-.14-1.22*tuck:-.18-.79*rising-.78*tuck):moving?-.68*lift:-.09;
    bones[side+"Hip"].rotation.z=hip+.64*impact;
    bones[side+"Knee"].rotation.z=knee-1.16*impact;
    bones[side+"Ankle"].rotation.z=(airborne?.09-.50*rising+.31*tuck:moving?.23*lift-.21*sign*stride:0)+.52*impact;
  }
  burst.visible=shotAge<.065;
  if(burst.visible){
    const size=1-shotAge/.065;
    burst.scale.set(.25*size,.095*size,.095*size);
    burst.position.x=burst.scale.x;
  }
}
const keys=new Set(), shots=[], enemies=[];
let mode="title", x=0,y=0,vy=0,face=1,grounded=true,hp=6,inv=0,fire=0,time=0,checkpoint=0,cameraX=0;
let vx=0, jumpBuffer=0, grace=0, shotBuffer=0, autoFire=false;
let siege=false, deployment=0, lookAhead=1.35;
const jumpKeys=["Space","KeyW","ArrowUp"];
const finMetal=new THREE.MeshStandardMaterial({color:0x277c81,metalness:.45,roughness:.34});
const finEdge=new THREE.MeshBasicMaterial({color:0xffbc5c});
const fins=[];
for(const sign of [-1,1]){
  const hinge=new THREE.Group();
  hinge.position.set(-.23,.32,sign*.13);
  bones.Thorax.add(hinge);
  const outline=new THREE.Shape();
  outline.moveTo(-.05,0);outline.lineTo(-.18,.09);outline.lineTo(-.33,.61);
  outline.lineTo(-.13,.54);outline.lineTo(.04,.19);outline.closePath();
  const fin=new THREE.Mesh(new THREE.ExtrudeGeometry(outline,{depth:.042,bevelEnabled:false}),finMetal);
  hinge.add(fin);
  const strip=new THREE.Mesh(cube,finEdge);
  strip.position.set(-.20,.37,.025);strip.rotation.z=.36;strip.scale.set(.026,.32,.052);hinge.add(strip);
  fins.push(hinge);
}
const armor=hero.getObjectByName("Ceramic cuirass");
const baseArmor=armor.material;
function changeForm(active){
  siege=active;armor.material=active?finMetal:baseArmor;
  $("#form").textContent=active?"破潮型 · 重砲":"潛航型 · 速射";
}
function animateFins(dt){
  deployment=mix(deployment,Number(siege),1-Math.exp(-18*dt));
  fins.forEach((hinge,i)=>{
    hinge.visible=deployment>.01;
    hinge.scale.setScalar(deployment);
    hinge.rotation.x=(i?1:-1)*deployment*.70;
    hinge.rotation.z=(1-deployment)*1.4;
  });
}
function setAutoFire(active){
  autoFire=active;
  document.querySelector('[data-key="KeyJ"]').setAttribute("aria-pressed",String(active));
}
const floorAt=pos=>platforms.find(([a,b])=>pos>=a-.12 && pos<=b+.12);
function clearGroup(items){for(const item of items)scene.remove(item.mesh);items.length=0}
const hits=[];
const impactGeometry=new THREE.OctahedronGeometry(1);
const sparkMaterial=new THREE.MeshBasicMaterial({color:0xffdf80});
const hitMaterial=new THREE.MeshBasicMaterial({color:0xffedd0});
const projectedHit=new THREE.Vector3();
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");


function confirmHit(enemy,point,dir,damage){
  const defeated=enemy.hp===0;
  enemy.impactAge=0;
  enemy.impactDir=dir;
  enemy.mesh.traverse(part=>{if(part.isMesh)part.material=hitMaterial});
  const sparks=new THREE.Group();
  sparks.position.set(point.x,point.y,enemy.boss?.82:.49);
  const count=defeated?10:6;
  for(let i=0;i<count;i++){
    const shard=new THREE.Mesh(impactGeometry,sparkMaterial);
    shard.rotation.z=i*2*Math.PI/count+.35;
    sparks.add(shard);
  }
  scene.add(sparks);
  const label=document.createElement("span");
  label.className=defeated?"impact-tag finish":"impact-tag";
  label.textContent=defeated?"✦ 擊破":"✦ 命中 −"+damage;
  $("main").append(label);
  hits.push({sparks,label,age:0,life:defeated?.70:.44,dir});

}
function removeHit(hit){
  scene.remove(hit.sparks);
  hit.label.remove();
}
function updateHits(dt,width,height){
  for(let i=hits.length-1;i>=0;i--){
    const h=hits[i];h.age+=dt;
    if(h.age>=h.life){removeHit(h);hits.splice(i,1);continue}
    const phase=h.age/h.life;
    const radius=reducedMotion.matches?.16:.08+Math.min(phase*1.9,1)*.43;
    h.sparks.visible=phase<.58;
    for(const shard of h.sparks.children){
      const angle=shard.rotation.z;
      shard.position.set(Math.cos(angle)*radius,Math.sin(angle)*radius,.05);
      shard.scale.set(.12*(1-phase),.026*(1-phase),.025);
    }
    projectedHit.copy(h.sparks.position);
    projectedHit.y+=.43+(reducedMotion.matches?0:.86*phase);
    projectedHit.x+=h.dir*.18;
    projectedHit.project(camera);
    h.label.style.transform="translate("+((projectedHit.x+1)*width/2)+"px,"+((1-projectedHit.y)*height/2)+"px) translate(-50%,-100%)";
    h.label.style.opacity=Math.min(1,(1-phase)*4);
  }
}
function spawn(type,start,h){
  const boss=type==="Breakwater";
  const mesh=actor(type);mesh.position.set(start,h,0);
  mesh.traverse(part=>{if(part.isMesh)part.userData.restMaterial=part.material});
  enemies.push({mesh,start,h,boss,impactAge:1,impactDir:0,hp:boss?18:3,clock:1.1,age:0});
}
function reset(){
  hits.forEach(removeHit);hits.length=0;
  clearGroup(shots);clearGroup(enemies);
  x=0;y=0;vy=0;face=1;hp=6;inv=0;fire=0;checkpoint=0;cameraX=0;grounded=true;
  vx=0;jumpBuffer=0;grace=0;shotBuffer=0;lookAhead=1.35;
  changeForm(false);deployment=0;animateFins(0);setAutoFire(false);
  landingAge=1;shotAge=1;aim=0;gait=0;poseDiver(0,false,false);
  for(const start of [7,16,26,37,48])spawn("Ray",start,floorAt(start)[2]+.36);
  spawn("Breakwater",68,0);$("#hp").value=hp;$("#notice").textContent="鹽祈修道院";
  hero.visible=true;hero.position.set(0,0,0);hero.rotation.y=0;
  $("#boss").hidden=true;$("#distance").textContent="000 m";
  beacon.material=material(0xffce76);
}
function state(next){
  mode=next;keys.clear();jumpBuffer=0;shotBuffer=0;
  for(const button of document.querySelectorAll("#pad button"))button.classList.remove("active");
  padPointers.clear();$("main").classList.toggle("play",next==="play");
  $("section").hidden=next==="play";
  if(next==="play")return;
  const content={pause:["任務暫停","PAUSED","任務已暫停。","繼續任務　→"],dead:["失去訊號","SIGNAL LOST","潛水服失壓。從石橋重新出發。","重新挑戰　→"],win:["長夜將盡","BEACON ONLINE","鎮鐘守衛沉寂了。塔頂的引航燈再次照亮海峽。","再玩一次　→"]}[next];
  if(content){["h1","h2","section p","#action"].forEach((s,i)=>$(s).textContent=content[i]);$("#action").focus();}
}
function start(){if(mode!=="pause")reset();state("play")}
$("#action").onclick=start;
function press(code){
  if(mode!=="play"||keys.has(code))return;
  if(jumpKeys.includes(code))jumpBuffer=.14;
  if(code==="KeyJ")shotBuffer=.12;
  if(code==="KeyK")changeForm(!siege);
  keys.add(code);
}
onkeydown=e=>{
  if(!["ArrowLeft","ArrowRight","ArrowUp","Space","KeyA","KeyD","KeyJ","KeyK","KeyW","KeyP","Escape","Enter"].includes(e.code))return;
  e.preventDefault();if(e.repeat)return;
  if(["KeyP","Escape"].includes(e.code)){if(mode==="play")state("pause");else if(mode==="pause")state("play");return}
  if(mode!=="play"){if(e.code==="Enter"||e.code==="Space")start();return}press(e.code);
};
onkeyup=e=>keys.delete(e.code);
onblur=()=>{if(mode==="play")state("pause")};
const padPointers=new Map();
const pad=$("#pad");
function trackPad(event){
  const rect=pad.getBoundingClientRect();
  const key=event.clientX<rect.left+rect.width/2?"ArrowLeft":"ArrowRight";
  padPointers.set(event.pointerId,key);
  for(const btn of pad.children)btn.classList.toggle("active",[...padPointers.values()].includes(btn.dataset.key));
}
pad.onpointerdown=event=>{pad.setPointerCapture(event.pointerId);trackPad(event)};
pad.onpointermove=event=>{if(padPointers.has(event.pointerId))trackPad(event)};
pad.onlostpointercapture=event=>{
  padPointers.delete(event.pointerId);
  for(const btn of pad.children)btn.classList.toggle("active",[...padPointers.values()].includes(btn.dataset.key));
};
for(const button of document.querySelectorAll("#touch button:not(#pad button)")){
  button.onpointerdown=e=>{
    e.preventDefault();button.setPointerCapture(e.pointerId);
    if(button.dataset.key==="KeyJ"){setAutoFire(!autoFire);return}
    press(button.dataset.key);
  };
  button.onlostpointercapture=()=>keys.delete(button.dataset.key);
}
function shoot(px,py,dir,friendly,pz=.12){
  const heavy=friendly&&siege;
  const mesh=shape(round,heavy?0xffb534:friendly?0x9bffe2:0xe85036,px,py,pz,heavy?.34:friendly?.22:.17,heavy?.17:.11,heavy?.17:.11);
  shots.push({mesh,v:dir*(friendly?17:4.6),friendly,damage:heavy?3:1,ttl:friendly?.55:2.9});
}
function damage(amount){
  if(inv>0)return;hp=Math.max(0,hp-amount);$("#hp").value=hp;inv=1.35;
  if(!hp)state("dead");
}
function step(dt){
  let right=keys.has("KeyD")||keys.has("ArrowRight"),left=keys.has("KeyA")||keys.has("ArrowLeft");
  for(const key of padPointers.values()){if(key==="ArrowRight")right=true;else left=true}
  const move=Number(right)-Number(left);
  if(move)face=move;
  const target=move*6.55;
  const acceleration=!move?86:Math.sign(vx)!==move?145:grounded?92:64;
  vx+=THREE.MathUtils.clamp(target-vx,-acceleration*dt,acceleration*dt);
  x=THREE.MathUtils.clamp(x+vx*dt,-4,74);
  const wasGrounded=grounded;
  landingAge+=dt;shotAge+=dt;
  grace=grounded?.105:Math.max(0,grace-dt);
  if(jumpBuffer>0&&grace>0){
    vy=9.4;grounded=false;grace=0;jumpBuffer=0;
  }
  jumpBuffer=Math.max(0,jumpBuffer-dt);
  const held=jumpKeys.some(key=>keys.has(key));
  const gravity=vy>0?(held?25:58):33;
  const prev=y;vy=Math.max(-14,vy-gravity*dt);y+=vy*dt;grounded=false;
  const ground=floorAt(x);
  if(ground&&vy<=0&&prev>=ground[2]-.055&&y<=ground[2]){y=ground[2];vy=0;grounded=true}
  if(grounded&&!wasGrounded)landingAge=0;
  if(!grounded)landingAge=1;
  inv=Math.max(0,inv-dt);
  if(y < -3){
    inv=0;damage(1);x=checkpoint;y=floorAt(x)[2];vy=0;vx=0;grace=0;jumpBuffer=0;grounded=true;
  }
  if(mode!=="play")return;
  if(x>=33&&!checkpoint&&grounded){checkpoint=33;$("#notice").textContent="迴廊檢查點已啟用"}
  fire-=dt;
  animateFins(dt);
  const trigger=keys.has("KeyJ")||autoFire||shotBuffer>0;
  shotBuffer=Math.max(0,shotBuffer-dt);
  const firing=trigger&&fire<=0;
  if(firing){shotBuffer=0;fire=siege?.34:.15;shotAge=0;aim=1}
  hero.position.set(x,y,0);hero.rotation.y=face>0?0:Math.PI;hero.visible=inv<=0||Math.floor(inv*12)%2===0;
  poseDiver(dt,!!move,!grounded,trigger);
  if(firing){
    socket.getWorldPosition(origin);
    shoot(origin.x,origin.y,face,true,origin.z);
  }
  groundShadow.visible=!!ground;groundShadow.position.set(x,(ground?.[2]||0)+.015,0);
  for(const e of enemies){
    e.age+=dt;const pos=e.mesh.position;
    pos.x=e.start+Math.sin(e.age*(e.boss?.7:1.2))*(e.boss?2:1.4);
    pos.y=e.h+(e.boss?0:Math.sin(e.age*2.4)*.20);
    const dir=x<pos.x?-1:1;e.mesh.rotation.y=dir<0?Math.PI:0;
    if(e.impactAge<.23){
      const before=e.impactAge;e.impactAge+=dt;
      const recoil=Math.sin(Math.PI*Math.min(1,e.impactAge/.23));
      if(!reducedMotion.matches){
        pos.x+=e.impactDir*recoil*(e.boss?.12:.29);
        e.mesh.rotation.z=-e.impactDir*dir*recoil*(e.boss?.07:.24);
      }
      if(before<.07&&e.impactAge>=.07)
        e.mesh.traverse(part=>{if(part.isMesh)part.material=part.userData.restMaterial});
    }
    if(Math.abs(x-pos.x)<(e.boss?12:7.8)){
      e.clock-=dt;if(e.clock<=0){
        shoot(pos.x+dir*(e.boss?1.35:.55),pos.y+(e.boss?.91:.60),dir,false);
        e.clock=e.boss?.92:2.2;
      }
    }
    if(Math.abs(x-pos.x)<(e.boss?1.05:.63)&&y<pos.y+(e.boss?2.1:.92)&&y+1.65>pos.y)damage(1);
  }
  for(let i=shots.length-1;i>=0;i--){
    const s=shots[i],p=s.mesh.position;p.x+=s.v*dt;s.ttl-=dt;
    if(s.friendly){
      const hit=enemies.find(e=>Math.abs(e.mesh.position.x-p.x)<(e.boss?1:.53)&&p.y>=e.mesh.position.y-.05&&p.y<e.mesh.position.y+(e.boss?2.45:1.05));
      if(hit){s.ttl=0;hit.hp=Math.max(0,hit.hp-s.damage);confirmHit(hit,p,Math.sign(s.v),s.damage);if(hit.hp<=0){
        scene.remove(hit.mesh);enemies.splice(enemies.indexOf(hit),1);
        if(hit.boss && mode==="play"){beacon.material=material(0xabffe0);state("win")}
      }}
    }else if(Math.abs(x-p.x)<.34&&p.y>y&&p.y<y+1.72){s.ttl=0;damage(1)}
    if(s.ttl<=0){scene.remove(s.mesh);shots.splice(i,1)}
  }
  const boss=enemies.find(e=>e.boss);$("#boss").hidden=!(boss&&x>55);
  if(boss)$("#boss meter").value=boss.hp;
  $("#distance").textContent=String(Math.max(0,Math.round(x))).padStart(3,"0")+" m";
}
reset();
let previous=performance.now();
function frame(now){
  const dt=Math.min(.05,(now-previous)/1000);previous=now;
  if(mode==="play"){
    const ticks=Math.ceil(dt*120);
    for(let i=0;i<ticks&&mode==="play";i++){const slice=dt/ticks;time+=slice;step(slice)}

  }
  if(mode==="title"){
    poseDiver(dt,false,false);
    hero.rotation.y=-.63;
  }
  const width=innerWidth,height=$("main").clientHeight;
  if(renderer.domElement.clientWidth!==renderer.domElement.width/renderer.getPixelRatio()||camera.aspect!==width/height){
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();
  }
  const title=mode==="title", distance=title?4.85:Math.max(11.8,9/camera.aspect);
  lookAhead=mix(lookAhead,face*1.35,1-Math.exp(-dt*5));
  const targetX=title?-Math.min(1.70,camera.aspect*.77):x+lookAhead;
  cameraX=THREE.MathUtils.lerp(cameraX,targetX,title?1:1-Math.exp(-dt*6));
  camera.position.set(cameraX+1.5,title?1.64:3.45,distance);
  camera.lookAt(cameraX,title?1:.98,0);
  for(let i=0;i<flames.length;i++)flames[i].scale.y=.13+.025*Math.sin(now*.005+i);
  camera.updateMatrixWorld();
  updateHits(mode==="pause"?0:dt,width,height);
  renderer.render(scene,camera);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
