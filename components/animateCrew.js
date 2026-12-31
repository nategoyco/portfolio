import * as T from 'three';

// Use one small GPU surface for the four independent button positions.
let renderer, users = 0, audio, lastSound = -10;
const voices = [
  [[0,310,685,.095],[.082,475,285,.14]],
  [[0,950,1390,.125],[.06,1440,2020,.17],[.095,2610,1930,.1]],
  [[0,174,510,.075],[.056,490,126,.24]],
  [[0,380,1170,.085],[.075,1090,575,.12]]
];
function chirp(index, soft) {
  if (document.getElementById('sound')?.getAttribute('aria-pressed') === 'false') return;
  try {
    if (soft && audio?.state !== 'running') return;
    audio ||= new (window.AudioContext || window.webkitAudioContext)();
    if (audio.state !== 'running') audio.resume().catch(()=>{});
    const now = audio.currentTime;
    if (now-lastSound < (soft ? 2 : .09)) return;
    lastSound = now;
    const pitch = .94 + Math.random()*.12;
    for (const [delay,start,end,length] of voices[index]) {
      const t = now+delay, osc = audio.createOscillator(), gain = audio.createGain();
      osc.type = index === 0 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(start*pitch,t);
      osc.frequency.exponentialRampToValueAtTime(end*pitch,t+length*.72);
      gain.gain.setValueAtTime(0,t);
      gain.gain.linearRampToValueAtTime([.056,.016,.069,.035][index]*(soft ? .35 : 1),t+.006);
      gain.gain.exponentialRampToValueAtTime(.00001,t+length);
      osc.connect(gain).connect(audio.destination);
      osc.start(t); osc.stop(t+length);
    }
  } catch { /* Silent on devices without Web Audio. */ }
}

const specs = {
  Nate: [133,124,15,37,30,43,23],
  Flash:[675,120,0,4,39,42,14],
  Pulse:[405,121,0,3,44,47,22],
  Play: [947,117,-4,8,34,31,16]
};
const { sin, cos, PI } = Math;
const TAU = PI*2;
function actor(el,name) {
  const [cx,cy,fx,fy,shoulder,hip,stance] = specs[name];
  const scene = new T.Scene(), body = new T.Group();
  scene.add(body);
  const ball = new T.SphereGeometry(1,20,14);
  const ink = new T.MeshStandardMaterial({color:0x100f13,roughness:1});
  
  function mesh(parent,geometry,material,x=0,y=0,z=0) {
    const m = new T.Mesh(geometry,material);
    m.position.set(x,y,z); parent.add(m); return m;
  }
  function oval(parent,mat,x,y,z,w,h,d) {
    const m = mesh(parent,ball,mat,x,y,z); m.scale.set(w,h,d); return m;
  }
  // Sample Nate's original Figma contours in local space.
  const outline = el.querySelector('path[fill]'), length = outline.getTotalLength();
  const shape = new T.Shape(Array.from({length:112},(_,i)=>{
    const p = outline.getPointAtLength(i*length/112);
    return new T.Vector2(p.x-cx,cy-p.y);
  }));
  const shell = new T.ExtrudeGeometry(shape,{depth:24,bevelThickness:2,bevelSize:1.6,bevelSegments:3});
  shell.translate(0,0,-12);
  mesh(body,shell,new T.MeshStandardMaterial({color:outline.getAttribute('fill'),roughness:1}));
  const face = new T.Group(); body.add(face); face.position.set(fx,fy,14);
  const eyes = [-1,1].map(side=>{
    const eye = new T.Group(); face.add(eye); eye.position.set(side*10,2,0);
    oval(eye,ink,0,0,1,3.2,4.7,2);
    return eye;
  });
  const smile = new T.QuadraticBezierCurve3(new T.Vector3(-7,-9,1),new T.Vector3(0,-17,2),new T.Vector3(7,-9,1));
  mesh(face,new T.TubeGeometry(smile,12,1.45,8,false),ink);
  function limb(x,y,dx,dy,bend,leg) {
    const joint = new T.Group(); body.add(joint); joint.position.set(x,y,0);
    const curve = new T.QuadraticBezierCurve3(new T.Vector3(),new T.Vector3(dx*.55+bend,dy*.66,1),new T.Vector3(dx,dy,7));
    mesh(joint,new T.TubeGeometry(curve,12,2,9,false),ink);
    const end = oval(joint,ink,dx,dy,8,leg?6:2.4,2.4,2.4);
    return {joint,end};
  }
  const arms = [-1,1].map(s=>limb(s*shoulder,4,s*(77-shoulder),-26,s*18,false));
  // Ground the rotated outline on the link baseline.
  const contour = shape.getPoints();
  function bottom() {
    body.updateMatrix();
    const e = body.matrix.elements;
    let low = Infinity;
    for (const v of contour) low = Math.min(low,e[1]*v.x+e[5]*v.y);
    return low-14*Math.abs(e[9])-1.6;
  }
  // A little registration mark rides on the n and springs off its back.
  const pip = new T.Group();
  if(name==='Nate'){
    scene.add(pip);
    const pink = new T.MeshStandardMaterial({color:0xff9dba,roughness:1});
    for(let j=0;j<3;j++){
      const petal = mesh(pip,new T.BoxGeometry(12,43,10),pink);
      petal.rotation.z=j*PI/3+.18;
    }
    for(const side of [-1,1]){
      oval(pip,ink,side*5,1,6,1.6,2.5,1);
      const curl = new T.QuadraticBezierCurve3(new T.Vector3(side*5,-10,0),new T.Vector3(side*14,-18,1),new T.Vector3(side*8,-25,1));
      mesh(pip,new T.TubeGeometry(curl,10,1.3,6,false),ink);
    }
  }
  scene.add(new T.HemisphereLight(0xfffaff,0xffeeee,2.23));
  function light(color,intensity,x,y,z) {
    const l = new T.DirectionalLight(color,intensity); l.position.set(x,y,z); scene.add(l);
  }
  light(0xfff7e9,1.18,-4,7,5);
  light(0xd6e8ff,.55,4,3,-3);
  return {scene,body,eyes,arms,bottom,face,pip,fx,fy};
}

export function animate(el,name) {
  const i = Object.keys(specs).indexOf(name);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 288;
  canvas.setAttribute('aria-hidden','true');
  const ctx = canvas.getContext('2d');
  let rig;
  try {
    rig = actor(el,name);
    if (!renderer) {
      const surface = document.createElement('canvas');
      const context = surface.getContext('webgl2',{alpha:true,antialias:true});
      if (!context) throw Error('WebGL unavailable');
      renderer = new T.WebGLRenderer({canvas:surface,context,alpha:true,antialias:true});
      renderer.setSize(288,288,false);
    }
  } catch {
    el.classList.add('bobbing');
    const pop = ()=>chirp(i,false);
    el.addEventListener('click',pop);
    return ()=>{el.classList.remove('bobbing');el.removeEventListener('click',pop)};
  }
  users++;
  const {scene,body,eyes,arms,bottom,face,pip,fx,fy} = rig;
  const camera = new T.OrthographicCamera(-144,144,144,-144,1,900);
  camera.position.z = 420;
  let frame, last = -100, action = -5000, gaze = 0, target = 0;
  const epoch = performance.now();
  function react(e) {
    if (e.type === 'pointerenter' && e.pointerType !== 'mouse') return;
    if (e.type === 'focus' && !el.matches(':focus-visible')) return;
    if (performance.now()-action>1450) action = performance.now();
    if (e.type !== 'focus') chirp(i,e.type!=='click');
  }
  function look(e) {
    const r = el.getBoundingClientRect();
    target = T.MathUtils.clamp((e.clientX-r.left-r.width/2)/180,-1,1);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    const dt = Math.min(.05,(now-last)/1000);
    last = now;
    const t = (now-epoch)*.001;
    const ease = T.MathUtils.smoothstep;
    const wave = (x,a,b,c,d)=>ease(x,a,b)-ease(x,c,d);
    const arc = (x,a,b)=>{
      const v = T.MathUtils.clamp((x-a)/(b-a),0,1);
      return 4*v*(1-v);
    };
    gaze += (target-gaze)*(1-Math.exp(-7*dt));
    const cycle = (t+[.3,4.3,2.5,1.4][i])%[3.8,6.7,5.2,4.9][i];
    const age = (now-action)*.001;
    const hello = wave(age,0,.27,.89,1.39);
    const breath = sin(t*[2.15,2.63,1.85,2.32][i]+i);
    let x=0, y=0, turn=0, lean=0, stretch=1, left=0, right=0;
    if(i===0){
      const flight=arc(cycle,.44,1.31);
      const press=wave(cycle,.12,.34,.37,.52)+wave(cycle,1.26,1.41,1.44,1.81);
      stretch=1+.021*breath-.105*press+.045*wave(cycle,.43,.54,.59,.91);
      right=1.42+.09*breath+hello*(.4+.34*sin(age*16));
      left=-.28+.15*press;
      turn=.09+.065*gaze;
      body.scale.set(1.19/Math.sqrt(stretch),stretch,1);
      pip.position.set(14,-138+99*stretch+25+51*flight+8*hello,3);
      pip.rotation.set(0,.12*gaze,.09*breath+flight*.27*sin(cycle*6));
      pip.scale.y=1-.12*press;
    }else if(i===1){
      const reach=wave(cycle,.65,1.18,1.46,2.15);
      y=8+5*breath+hello*12;
      lean=.055*breath+.12*reach;
      turn=-.18+.12*gaze;
      left=-.32+1.83*reach;
      right=-.38+hello*(1.8+.25*sin(15*age));
    }else if(i===2){
      const shift=wave(cycle,.52,1.4,2.81,3.74);
      x=8*shift;
      lean=.055-.14*shift+.019*breath;
      turn=.2-.38*shift+.1*gaze;
      stretch=1+.03*breath-.075*hello;
      left=.12+.9*shift+hello;
      right=.7-.6*shift+hello;
    }else{
      const travel=wave(cycle,.46,1.03,2.84,3.41);
      const hop=arc(cycle,.46,1.03)+arc(cycle,2.84,3.41);
      const load=wave(cycle,.19,.37,.38,.52)+wave(cycle,1,1.14,1.16,1.41)
        +wave(cycle,2.57,2.76,2.78,2.91)+wave(cycle,3.38,3.52,3.54,3.81);
      x=34*(travel-.5);
      y=29*hop+18*arc(age,.16,.77);
      stretch=1-.095*load+.018*breath;
      lean=-.11+.19*travel-.09*hop;
      turn=-.26+.38*travel+.09*gaze;
      left=.25+hop*.9+hello;
      right=-.14+hop*1.15+hello;
    }
    if(i)body.scale.set(1/Math.sqrt(stretch),stretch,1);
    body.rotation.set(0,turn,lean,'YXZ');
    body.position.set(x,-139-bottom()+y,0);
    face.position.x=fx+2.4*gaze;
    face.position.y=fy+hello*1.6;
    arms[0].joint.rotation.z=-left;
    arms[1].joint.rotation.z=right;
    const blink = (t+i*.73)%(3.32+i*.41);
    for (const eye of eyes) eye.scale.y=1-.94*wave(blink,.02,.095,.11,.22);
    renderer.render(scene,camera);
    ctx.clearRect(0,0,288,288);
    ctx.drawImage(renderer.domElement,0,0);
    if (!canvas.parentNode) el.append(canvas);
  }
  const events = ['pointerenter','focus','click'];
  events.forEach(e=>el.addEventListener(e,react));
  window.addEventListener('pointermove',look,{passive:true});
  frame = requestAnimationFrame(tick);
  return ()=>{
    cancelAnimationFrame(frame); canvas.remove();
    events.forEach(e=>el.removeEventListener(e,react));
    window.removeEventListener('pointermove',look);
    const resources = new Set();
    scene.traverse(m=>{if(m.isMesh){resources.add(m.geometry);resources.add(m.material)}});
    resources.forEach(r=>r.dispose());
    if (--users===0) {renderer.dispose();renderer=null}
  };
}
