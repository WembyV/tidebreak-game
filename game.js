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
scene.fog = new THREE.FogExp2(0xe1c4a6,.023);
scene.add(new THREE.HemisphereLight(0xfff3d9,0x79979c,2.4));
const sun = new THREE.DirectionalLight(0xffe2aa,2.1);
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
      color:glass?0x084457:"#"+part.color,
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
for(const [a,b,h] of platforms){
  box(0x35545b,(a+b)/2,h-.40,0,b-a,.76,2.4);
  box(0xc4a173,(a+b)/2,h-.08,0,b-a,.16,2.55);
  for(let x=a+.7;x<b;x+=2.25){
    box(0xe8bb69,x,h-.39,1.21,.46,.14,.08);
    box(0x354d51,x,h-2,-.74,.24,3.4,.35);
    if(x+2<b)beam([x,h-2.6,-.7],[x+2,h-.7,-.7],.13,0x526464);
  }
}
// Distant breakwaters, signal cranes, and a working sea beneath the pier.
box(0x387e83,32,-2.45,-15,180,.2,100);
const glints=[];
for(let i=0;i<145;i++){
  const x=(i*31.73)%145-32,z=(i*19.43)%43-31;
  glints.push(box(i%4?0x73a29a:0xdac5a1,x,-2.33,z,.35+(i%6)*.31,.018,.055));
}
for(let i=0;i<22;i++){
  const x=i*7-35, h=2+Math.sin(i*5.8)*1.7;
  shape(round,0x697f7b,x,-2,-26-(i%3)*3,8,h+2,4);
}
for(let x=-12;x<89;x+=15){
  const z=-10-x%3;
  box(0x526665,x,.2,z,5,4,3);
  box(0x405960,x,2.32,z,5.4,.35,3.4);
  for(let i=0;i<4;i++)box(0xd6af72,x-1.7+i*1.1,1.15,z+1.52,.58,.52,.05);
  beam([x,2.4,z],[x,7,z],.25,0x995f44);
  beam([x-1.2,7.2,z],[x+4.3,6,z],.22,0x995f44);
  beam([x,4.2,z],[x+3.4,6.15,z],.17,0x995f44);
  beam([x+4,6,z],[x+4,3.5,z],.046,0x3f5255);
}
function tower(x,z,scale){
  const group=new THREE.Group();group.position.set(x,-2.4,z);group.scale.setScalar(scale);scene.add(group);
  for(let i=0;i<5;i++)shape(barrel,i%2?0xb95840:0xf0d4a4,0,.75+i*1.46,0,1.26-i*.13,1.5,1.26-i*.13,group);
  shape(barrel,0x344d52,0,7.35,0,1.12,.23,1.12,group);
  const lamp=shape(barrel,0xffce76,0,7.96,0,.6,1,.6,group);
  for(let i=0;i<6;i++)box(0x36545a,Math.cos(i*Math.PI/3)*.73,7.96,Math.sin(i*Math.PI/3)*.73,.09,1.16,.09,group);
  shape(new THREE.ConeGeometry(1.14,.95,12),0xa6533d,0,8.96,0,1,1,1,group);
  return lamp;
}
tower(11,-17,.85);const beacon=tower(72,-5,1.3);
const hero=actor("Diver"), groundShadow=shape(round,0x53666a,0,.012,0,.43,.016,.26);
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
let mode="title", x=0,y=0,vy=0,face=1,grounded=true,jump=false,hp=6,inv=0,fire=0,time=0,checkpoint=0,cameraX=0;
const floorAt=pos=>platforms.find(([a,b])=>pos>=a-.12 && pos<=b+.12);
function clearGroup(items){for(const item of items)scene.remove(item.mesh);items.length=0}
const hits=[];
const impactGeometry=new THREE.OctahedronGeometry(1);
const sparkMaterial=new THREE.MeshBasicMaterial({color:0xffdf80});
const hitMaterial=new THREE.MeshBasicMaterial({color:0xffedd0});
const projectedHit=new THREE.Vector3();
const reducedMotion=matchMedia("(prefers-reduced-motion: reduce)");
let hitPause=0;

function confirmHit(enemy,point,dir){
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
  label.textContent=defeated?"✦ 擊破":"✦ 命中 −1";
  $("main").append(label);
  hits.push({sparks,label,age:0,life:defeated?.70:.44,dir});
  if(!reducedMotion.matches)hitPause=defeated?.046:.028;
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
  hits.forEach(removeHit);hits.length=0;hitPause=0;
  clearGroup(shots);clearGroup(enemies);
  x=0;y=0;vy=0;face=1;hp=6;inv=0;fire=0;checkpoint=0;cameraX=0;grounded=true;jump=false;
  landingAge=1;shotAge=1;aim=0;gait=0;poseDiver(0,false,false);
  for(const start of [7,16,26,37,48])spawn("Ray",start,floorAt(start)[2]+.36);
  spawn("Breakwater",68,0);$("#hp").value=hp;$("#notice").textContent="外港維修線";
  hero.visible=true;hero.position.set(0,0,0);hero.rotation.y=0;
  $("#boss").hidden=true;$("#distance").textContent="000 m";
  beacon.material=material(0xffce76);
}
function state(next){
  mode=next;keys.clear();jump=false;$("main").classList.toggle("play",next==="play");
  $("section").hidden=next==="play";
  if(next==="play")return;
  const content={pause:["任務暫停","PAUSED","維修線已暫停。","繼續任務　→"],dead:["失去訊號","SIGNAL LOST","潛水服失壓。重新出發，再次抵達外港。","重新挑戰　→"],win:["引航燈亮了","BEACON ONLINE","防波守衛已停止運轉，外港恢復通航。","再玩一次　→"]}[next];
  if(content){["h1","h2","section p","#action"].forEach((s,i)=>$(s).textContent=content[i]);$("#action").focus();}
}
function start(){if(mode!=="pause")reset();state("play")}
$("#action").onclick=start;
function press(code){
  if(mode==="play" && ["Space","KeyW","ArrowUp"].includes(code)&&!keys.has(code))jump=true;
  keys.add(code);
}
onkeydown=e=>{
  if(!["ArrowLeft","ArrowRight","ArrowUp","Space","KeyA","KeyD","KeyJ","KeyW","KeyP","Escape","Enter"].includes(e.code))return;
  e.preventDefault();if(e.repeat)return;
  if(["KeyP","Escape"].includes(e.code)){if(mode==="play")state("pause");else if(mode==="pause")state("play");return}
  if(mode!=="play"){if(e.code==="Enter"||e.code==="Space")start();return}press(e.code);
};
onkeyup=e=>keys.delete(e.code);
onblur=()=>{if(mode==="play")state("pause")};
for(const button of document.querySelectorAll("[data-key]")){
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);press(button.dataset.key)};
  button.onlostpointercapture=()=>keys.delete(button.dataset.key);
}
function shoot(px,py,dir,friendly,pz=.12){
  const mesh=shape(round,friendly?0x9bffe2:0xe85036,px,py,pz,friendly?.22:.17,.11,.11);
  shots.push({mesh,v:dir*(friendly?14:4.6),friendly,ttl:friendly?.55:2.9});
}
function damage(amount){
  if(inv>0)return;hp=Math.max(0,hp-amount);$("#hp").value=hp;inv=1.35;
  if(!hp)state("dead");
}
function step(dt){
  const move=Number(keys.has("KeyD")||keys.has("ArrowRight"))-Number(keys.has("KeyA")||keys.has("ArrowLeft"));
  if(move)face=move;
  x=THREE.MathUtils.clamp(x+move*5.4*dt,-4,74);
  const wasGrounded=grounded;
  landingAge+=dt;shotAge+=dt;
  if(jump&&grounded){vy=8.1;grounded=false}jump=false;
  const prev=y;vy-=19*dt;y+=vy*dt;grounded=false;
  const ground=floorAt(x);
  if(ground&&vy<=0&&prev>=ground[2]-.055&&y<=ground[2]){y=ground[2];vy=0;grounded=true}
  if(grounded&&!wasGrounded)landingAge=0;
  if(!grounded)landingAge=1;
  inv=Math.max(0,inv-dt);
  if(y < -3){
    inv=0;damage(1);x=checkpoint;y=floorAt(x)[2];vy=0;grounded=true;
  }
  if(mode!=="play")return;
  if(x>=33&&!checkpoint&&grounded){checkpoint=33;$("#notice").textContent="沉橋檢查點已啟用"}
  fire-=dt;
  const trigger=keys.has("KeyJ");
  const firing=trigger&&fire<=0;
  if(firing){fire=.19;shotAge=0;aim=1}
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
      if(hit){s.ttl=0;hit.hp--;confirmHit(hit,p,Math.sign(s.v));if(hit.hp<=0){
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
    const simDt=Math.max(0,dt-hitPause);hitPause=Math.max(0,hitPause-dt);
    if(simDt){time+=simDt;step(simDt/2);if(mode==="play"&&!hitPause)step(simDt/2)}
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
  const targetX=title?-Math.min(1.70,camera.aspect*.77):x+1.35;
  cameraX=THREE.MathUtils.lerp(cameraX,targetX,title?1:1-Math.exp(-dt*6));
  camera.position.set(cameraX+1.5,title?1.64:3.45,distance);
  camera.lookAt(cameraX,title?1:.98,0);
  for(let i=0;i<glints.length;i++)glints[i].scale.z=.04+.035*Math.sin(now*.0012+i);
  camera.updateMatrixWorld();
  updateHits(mode==="pause"?0:dt,width,height);
  renderer.render(scene,camera);requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
