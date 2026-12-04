import { createExplainer } from './engine.js';
import subject from './subject.js';

window.scene = { duration: subject.duration, ready: false, seek() {} };
await document.fonts.load('600 29px GeistSemi');
const ex = createExplainer(document.getElementById('stage'), subject, 'GeistSemi, sans-serif');
const capture = new URLSearchParams(location.search).has('capture');
window.scene.seek = (ms) => { ex.render(ms / 1000); };
ex.render(0);
window.scene.ready = true;
if (!capture) {
  const t0 = performance.now();
  const loop = () => { ex.render(((performance.now() - t0) % subject.duration) / 1000); requestAnimationFrame(loop); };
  requestAnimationFrame(loop);
}
