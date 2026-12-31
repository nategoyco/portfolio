import { Object3D, Vector3, MathUtils } from 'three';

// Orthographic projection onto the original SVG keeps the lines sharp at any DPR.
// Each moving path rotates about its own joint, in the body's local coordinates.
const poses = {
  Nate:  [133, 128, 194, 0],
  Pulse: [405, 124, 202, 1],
  Flash: [675, 120, 193, 2],
  Play:  [947, 118, 195, 3],
};
export function animate(el, name) {
  const [cx, cy, floor, index] = poses[name];
  const svg = el.firstElementChild;
  const rig = new Object3D();
  const pivot = new Vector3(cx, cy, 0);
  const parts = [...svg.querySelectorAll('path')].map((path, i) => {
    const joint = new Object3D();
    const { x, y, width, height } = path.getBBox();
    const anchor = i < 4 ? path.getPointAtLength(0) : { x: x + width / 2, y: y + height / 2 };
    joint.position.set(anchor.x - cx, anchor.y - cy, i < 4 ? -5 : i > 4 ? 3 : 0);
    rig.add(joint);
    return { path, joint, anchor };
  });
  const aim = new Vector3();
  const gaze = new Vector3();
  let frame, start = performance.now() + index * 125, last = 0, hover = false;
  const trigger = () => { start = performance.now(); if (!frame) frame = requestAnimationFrame(draw); };
  function move(event) {
    const box = el.getBoundingClientRect();
    aim.set((event.clientX - box.left - box.width / 2) / 220,
      (event.clientY - box.top - box.height / 2) / 220, 0).clampLength(0, 1);
    const near = Math.abs(event.clientX - box.left - box.width / 2) < box.width &&
      Math.abs(event.clientY - box.top - box.height / 2) < box.height;
    if (near && !hover) trigger();
    hover = near;
  }
  function leave() { aim.set(0, 0, 0); hover = false; }
  function draw(now) {
    if (now - start > 4500) {
      frame = 0;
      parts.forEach(({path}) => path.removeAttribute('transform'));
      return;
    }
    frame = requestAnimationFrame(draw);
    if (now - last < 1000 / 45) return;
    gaze.lerp(aim, 1 - Math.exp(-.012 * (now - last)));
    last = now;
    const t = now / 1000 + index * 1.8;
    const u = MathUtils.clamp((now - start) / 1000, 0, 1);
    const arc = 4 * u * (1 - u);
    const swing = Math.sin(u * Math.PI * 4) * arc;
    const beat = Math.sin(t * 2.6);
    const pulse = name === 'Pulse';
    const bounce = pulse ? Math.abs(swing) : arc;
    const height = [52, 27, 68, 44][index];
    const squash = (pulse ? .06 : .018) * beat + .09 * swing;
    rig.scale.set(1 - squash * .55, 1 + squash, 1);
    rig.position.copy(pivot);
    rig.position.y -= height * bounce + (floor - cy) * squash;
    rig.position.x += name === 'Play' ? swing * 31 : beat * 2;
    rig.rotation.set(-gaze.y * .14, gaze.x * .24 + swing * .18,
      beat * .042 + (name === 'Flash' ? MathUtils.smootherstep(u, 0, 1) * Math.PI * 2 : swing * .15));
    const blink = t % 4.7 < .115;
    parts.forEach(({joint}, i) => {
      if (i < 2) {
        const wave = name === 'Nate' && i === 1;
        joint.rotation.z = (i ? -1 : 1) * (.1 * beat + (wave ? 1.1 * arc + .52 * swing : .58 * bounce));
        joint.rotation.x = .25 * swing;
      } else if (i < 4) {
        joint.rotation.z = (i === 2 ? 1 : -1) * (name === 'Play' ? .86 * swing : .35 * bounce);
      } else if (i > 4) {
        joint.position.x = parts[i].anchor.x - cx + gaze.x * 2;
        joint.position.y = parts[i].anchor.y - cy + gaze.y * 1.4;
        joint.scale.y = i < 7 && blink ? .12 : 1;
      }
    });
    rig.updateMatrixWorld(true);
    for (const {path, joint, anchor} of parts) {
      const m = joint.matrixWorld.elements;
      const x = m[12] - anchor.x * m[0] - anchor.y * m[4];
      const y = m[13] - anchor.x * m[1] - anchor.y * m[5];
      path.setAttribute('transform', 'matrix(' + [m[0],m[1],m[4],m[5],x,y].map(n => n.toFixed(4)).join(' ') + ')');
    }
  }
  window.addEventListener('pointermove', move, { passive: true });
  document.addEventListener('pointerleave', leave);
  el.addEventListener('click', trigger);
  el.addEventListener('focus', trigger);
  frame = requestAnimationFrame(draw);
  return () => {
    cancelAnimationFrame(frame);
    window.removeEventListener('pointermove', move);
    document.removeEventListener('pointerleave', leave);
    el.removeEventListener('click', trigger);
    el.removeEventListener('focus', trigger);
    parts.forEach(({path}) => path.removeAttribute('transform'));
  };
}
