// Original painted sky and stained glass for the Salt Abbey.
function abbeySky(){
  const canvas=document.createElement("canvas");
  canvas.width=1800;canvas.height=900;
  const c=canvas.getContext("2d");
  let seed=731;
  function rand(){seed=(1664525*seed+1013904223)>>>0;return seed/4294967296}
  const sky=c.createLinearGradient(0,0,0,900);
  sky.addColorStop(0,"#10101f");sky.addColorStop(.55,"#413340");sky.addColorStop(1,"#82717c");
  c.fillStyle=sky;c.fillRect(0,0,1800,900);
  for(let i=0;i<460;i++){c.fillStyle="rgba(240,222,194,"+(.12+rand()*.50)+")";c.fillRect(rand()*1800,rand()*510,1+rand(),1+rand())}
  const mx=1165,my=207,r=86;
  const halo=c.createRadialGradient(mx,my,r*.8,mx,my,r*2.8);
  halo.addColorStop(0,"#dfbf9844");halo.addColorStop(1,"#bea4a000");
  c.fillStyle=halo;c.fillRect(mx-r*3,my-r*3,r*6,r*6);
  c.save();c.beginPath();c.arc(mx,my,r,0,Math.PI*2);c.clip();
  c.fillStyle="#d1bfa5";c.fillRect(mx-r,my-r,r*2,r*2);
  for(let i=0;i<360;i++){
    c.fillStyle=i%2?"#8c7f7c23":"#efe2c52b";c.beginPath();
    c.ellipse(mx+(rand()-.5)*r*2,my+(rand()-.5)*r*2,2+rand()*16,1+rand()*8,rand()*3,0,Math.PI*2);c.fill();
  }
  c.restore();
  for(let i=0;i<85;i++){
    const x=rand()*1800,y=rand()*525,w=40+rand()*300;
    c.fillStyle="rgba(45,40,58,"+(.04+rand()*.13)+")";c.beginPath();
    c.ellipse(x,y,w,2+rand()*7,-.035,0,Math.PI*2);c.fill();
  }
  for(let k=0;k<3;k++){
    c.fillStyle=["#514955","#3c3b49","#292b39"][k];
    c.beginPath();c.moveTo(0,900);
    for(let x=0;x<=1812;x+=12)c.lineTo(x,460+k*85+Math.sin(x*.005+k)*48+Math.sin(x*.012+k*2)*29+rand()*13);
    c.lineTo(1812,900);c.fill();
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function roseGlass(){
  const canvas=document.createElement("canvas");canvas.width=canvas.height=256;
  const c=canvas.getContext("2d");c.translate(128,128);c.fillStyle="#271d30";c.beginPath();c.arc(0,0,124,0,Math.PI*2);c.fill();
  const colors=["#a85c63","#af7653","#555475","#617482"];
  for(let ring=0;ring<3;ring++){
    const count=[8,12,24][ring],r=[30,66,103][ring];
    for(let i=0;i<count;i++){
      c.save();c.rotate((i+.5*(ring%2))*Math.PI*2/count);
      c.fillStyle=colors[(i+ring)%4];c.strokeStyle="#342635";c.lineWidth=3;
      c.beginPath();c.moveTo(0,r-21);c.quadraticCurveTo(28,r,0,r+20);c.quadraticCurveTo(-28,r,0,r-21);c.fill();c.stroke();c.restore();
    }
    c.strokeStyle="#a18970";c.lineWidth=2;c.beginPath();c.arc(0,0,[48,86,122][ring],0,Math.PI*2);c.stroke();
  }
  const tex=new THREE.CanvasTexture(canvas);tex.colorSpace=THREE.SRGBColorSpace;return tex;
}
function weatherStone(mat){
  mat.onBeforeCompile=shader=>{
    shader.vertexShader="varying vec3 stonePoint;\n"+shader.vertexShader.replace("#include <project_vertex>",`
      vec4 masonry=vec4(transformed,1.);
      #ifdef USE_INSTANCING
        masonry=instanceMatrix*masonry;
      #endif
      stonePoint=(modelMatrix*masonry).xyz;
      #include <project_vertex>`);
    shader.fragmentShader="varying vec3 stonePoint;\n"+shader.fragmentShader.replace("#include <color_fragment>",`
      #include <color_fragment>
      vec3 p=stonePoint;
      vec3 plane=abs(normalize(cross(dFdx(p),dFdy(p))));
      vec2 st=plane.y>.6?p.xz:(plane.x>.6?p.zy:p.xy);
      st*=vec2(.90,2.9);
      float course=floor(st.y);
      st.x+=.5*mod(course,2.);
      vec2 cell=floor(st),f=fract(st);
      float vein=sin(p.x*34.+p.y*23.+5.*sin(p.z*13.+p.x*7.));
      float grit=fract(sin(dot(cell,vec2(37.1,17.3)))*4375.);
      float edge=min(min(f.x,1.-f.x),min(f.y,1.-f.y)*.48);
      float mortar=smoothstep(.012,.035,edge+.005*vein);
      diffuseColor.rgb*=mix(.56,.82+.28*grit+.043*vein,mortar);`);
  };
  mat.customProgramCacheKey=()=>"abbey-ashlar-1";
}
