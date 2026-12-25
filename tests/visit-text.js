// Dev only. Visits every lesson step and pattern and lists text that does not fit. In the console:
// await (await import('/tests/visit-text.js')).visit()
import lessons from '#lessons';
import patterns from '#patterns';

// A message, not a timer: timers are slowed to a second each in a background tab.
const tick = () => new Promise((r) => { const c = new MessageChannel(); c.port1.onmessage = r; c.port2.postMessage(0); });
const until = async (ready) => { for (let i = 0; i < 5000 && !ready(); i++) await tick(); };
const heading = () => document.querySelector('.bs-title h1')?.textContent;
const sub = () => document.querySelector('.bs-title p')?.textContent ?? '';
const show = async (hash, ready) => { location.hash = hash; await until(ready); };
const over = () => {
  const panel = document.querySelector('.bs-panel');
  const actions = document.querySelector('.bs-actions');
  const title = document.querySelector('.bs-title h1');
  return {
    panel: panel ? panel.scrollHeight - panel.clientHeight : 0,
    actions: actions ? Math.round(actions.getBoundingClientRect().bottom - innerHeight) : 0,
    title: title ? title.scrollWidth - title.clientWidth : 0,
  };
};

export async function visit() {
  const { store } = window.__coach;
  const before = structuredClone(store.data.profile.lessons);
  const bad = [];
  let seen = 0;
  const check = (where) => {
    seen++;
    const o = over();
    if (o.panel > 1 || o.actions > 1 || o.title > 1) bad.push({ where, ...o });
  };
  for (const l of lessons) {
    for (const [i, s] of l.steps.entries()) {
      if (s.k === 'drill') continue;
      await show('#/x', () => !document.querySelector('.bs'));
      await store.commit((tx) => { tx.profile.lessons[l.id] = { step: i, done: false }; });
      await show(`#/lesson/${l.id}`, () => heading() === l.title && sub() === `Step ${i + 1} of ${l.steps.length}`);
      const p = document.querySelector('.bs-panel p');
      if (!p) { bad.push({ where: `${l.id} ${i}`, missing: true }); continue; }
      check(`${l.id} ${i}`);
      // The hint and the answer appear in the same place after a try.
      if (s.k === 'move') for (const [name, text] of [['why', s.why], ['hint', `Hint: ${s.hint}`]]) { p.textContent = text; check(`${l.id} ${i} ${name}`); }
    }
  }
  for (const x of patterns) {
    await show(`#/pattern/${x.id}`, () => heading() === x.name);
    check(`pattern ${x.id}`);
    const p = document.querySelector('.bs-panel p');
    p.textContent = x.why;
    check(`pattern ${x.id} why`);
  }
  await store.commit((tx) => { tx.profile.lessons = before; });
  return { size: `${innerWidth}x${innerHeight}`, seen, bad };
}
