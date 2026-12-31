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
  const legs = [-1,1].map(s=>limb(s*stance,-hip,s*9,hip-81,0,true));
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
  return {scene,body,eyes,arms,legs,face,pip,fx,fy};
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
  const {scene,body,eyes,arms,legs,face,pip,fx,fy} = rig;
  const camera = new T.OrthographicCamera(-144,144,144,-144,1,900);
  camera.position.z = 420;
  let frame, last = -100, action = -5000, gaze = 0, target = 0;
  const epoch = performance.now();
  function react(e) {
    if (e.type === 'pointerenter' && e.pointerType !== 'mouse') return;
    if (e.type === 'focus' && !el.matches(':focus-visible')) return;
    if (e.type === 'click' || performance.now()-action>850) action = performance.now();
    if (e.type !== 'focus') chirp(i,e.type!=='click');
  }
  function look(e) {
    const r = el.getBoundingClientRect();
    target = T.MathUtils.clamp((e.clientX-r.left-r.width/2)/180,-1,1);
  }
  function tick(now) {
    frame = requestAnimationFrame(tick);
    if (now-last < 1000/40) return;
    last = now;
    const t = (now-epoch)*.001, beat = t*[2.8,3.1,3.9,3.6][i]+i*1.76;
    // Take turns doing a trick, with a windup and a soft landing.
    const phase = (t+11.4-i*2.95)%12;
    if (phase<.1 && now-action>1700) {action=now;chirp(i,true)}
    const u = Math.min(1,(now-action)/1120);
    const p = T.MathUtils.smoothstep(u,.105,.88), jump = sin(PI*p);
    const squash = sin(PI*Math.min(1,u/.21)) + sin(PI*Math.max(0,(u-.8)/.2));
    const step = sin(beat), sway = sin(beat*.52);
    gaze += (target-gaze)*.12;
    const bounce = Math.pow(Math.max(0,sin(t*2.42)),1.2);
    const rock = sin(t*2.3+.35);
    const roll = i===3 ? -.26+.24*rock+TAU*p : i===1 ? .23*step-TAU*p : .055*step;
    const sy = 1+[.08*rock,.05*step,.14*step,.025*sway][i]+jump*.06-.11*squash;
    const lift = [0,14+11*step,3+3*step,6*Math.abs(rock)][i]+jump*[15,36,28,42][i];
    body.scale.set((i===0?1.24:1)/Math.sqrt(sy),sy,1);
    body.position.set([4,13,6,26][i]*sway+sin(TAU*p)*8,-139+83*sy+lift,0);
    body.rotation.set(.075*cos(beat),[.12,-.27,.29,-.34][i]+.19*sway+.24*gaze+(i===2?TAU*p:0),roll,'YXZ');
    pip.position.set(body.position.x+13+7*rock,body.position.y+51*sy+25+42*bounce,3);
    pip.rotation.set(0,.33*step+jump*TAU,-.14*rock+.32*bounce);
    face.position.x=fx+2.5*gaze+sin(beat*.6);
    face.position.y=fy+1.6*step;
    eyes.forEach((eye,k)=>{
      const blink = (t+i*.81)%(3.1+i*.45);
      eye.scale.y = Math.max(.08,1-Math.max(0,1-Math.abs(blink-.16)/.09)-(i===0&&k===1?jump:0));
      const side = k?1:-1;
      const wave = i===0&&k===1 ? 1.46+.29*sin(beat)+jump*.45 : .39+.32*side*step+jump*1.32;
      arms[k].joint.rotation.set(.22*cos(beat),-.2*side,side*wave);
      legs[k].joint.rotation.set(side*step*(i===3?.66:.2)-jump*.48,0,side*(jump*.7+.06)+.09*step);
      legs[k].end.rotation.z=-legs[k].joint.rotation.z+.1*side;
    });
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
