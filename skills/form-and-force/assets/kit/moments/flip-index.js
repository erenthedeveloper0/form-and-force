// SPDX-License-Identifier: MIT
// flip-index: a project index that changes layout (list, grid) and filters by
// discipline, every item travelling to its new place instead of jumping.
// The controls are real buttons with aria-pressed; without script every item
// shows and the controls stay hidden.
//   <section data-ff="flip-index">
//     <div data-ff-controls>
//       <button data-ff-layout="list">List</button><button data-ff-layout="grid">Grid</button>
//       <button data-ff-filter="*">All</button><button data-ff-filter="type">Type</button> …
//     </div>
//     <ul data-ff-items class="is-list"> <li data-ff-item data-tags="type web">…</li> … </ul>
//   </section>
// The page styles .is-list and .is-grid on [data-ff-items]; the part only moves things.
export const meta = { gsap: ['Flip'], runsStill: true };

export default function mount(el, o, { gsap, Flip, tokens, still }) {
  const list = el.querySelector('[data-ff-items]');
  const items = [...el.querySelectorAll('[data-ff-item]')];
  if (!list || !items.length) throw new Error('needs [data-ff-items] with [data-ff-item] children');
  const layouts = [...el.querySelectorAll('[data-ff-layout]')];
  const filters = [...el.querySelectorAll('[data-ff-filter]')];
  const press = (group, b) => group.forEach((x) => x.setAttribute('aria-pressed', String(x === b)));
  const change = (fn) => {
    if (still) { fn(); return; }
    const state = Flip.getState(items, { props: 'opacity' });
    fn();
    Flip.from(state, {
      duration: tokens.move * 1.4, ease: tokens.travel, absolute: true, nested: true, prune: true, stagger: tokens.stagger / 3,
      onEnter: (els) => gsap.fromTo(els, { opacity: 0, scale: 0.94 }, { opacity: 1, scale: 1, duration: tokens.move, ease: tokens.enter }),
      onLeave: (els) => gsap.to(els, { opacity: 0, scale: 0.94, duration: tokens.quick, ease: tokens.exit }),
    });
  };
  const onLayout = (e) => {
    const b = e.currentTarget, name = b.dataset.ffLayout;
    press(layouts, b);
    change(() => { layouts.forEach((x) => list.classList.remove(`is-${x.dataset.ffLayout}`)); list.classList.add(`is-${name}`); });
  };
  const onFilter = (e) => {
    const b = e.currentTarget, tag = b.dataset.ffFilter;
    press(filters, b);
    change(() => items.forEach((it) => { it.hidden = !(tag === '*' || (it.dataset.tags || '').split(/\s+/).includes(tag)); }));
  };
  layouts.forEach((b) => { b.type = 'button'; b.addEventListener('click', onLayout); });
  filters.forEach((b) => { b.type = 'button'; b.addEventListener('click', onFilter); });
  if (layouts[0]) press(layouts, layouts.find((b) => list.classList.contains(`is-${b.dataset.ffLayout}`)) || layouts[0]);
  if (filters[0]) press(filters, filters[0]);
  return {
    destroy() {
      layouts.forEach((b) => b.removeEventListener('click', onLayout));
      filters.forEach((b) => b.removeEventListener('click', onFilter));
      items.forEach((it) => { it.hidden = false; });
      gsap.killTweensOf(items);
    },
  };
}
