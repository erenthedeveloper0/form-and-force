// SPDX-License-Identifier: MIT
// scrub-type: one statement fills in as it is read. Its words (or characters)
// go from the muted colour to the ink in step with the scroll, so the reader's
// own pace is the motion and nothing plays at them. The text is real text the
// whole time; SplitText keeps it readable to assistive technology (aria: auto).
// Unread words sit in --ff-muted, which the palette keeps at 4.5:1, so a reader
// who stops halfway can still read the rest.
//   <p data-ff="scrub-type">One paragraph that makes the case, in the page's own words…</p>
// opts: unit words|chars (words), start ("top 78%"), end ("bottom 42%"), scrub (0.4),
//       from (a colour for the unread text; default --ff-muted, else 35% opacity).
export const meta = { gsap: ['SplitText', 'ScrollTrigger'] };

export default function mount(el, o, { gsap, SplitText }) {
  const unit = o.unit === 'chars' ? 'chars' : 'words';
  const muted = o.from || getComputedStyle(el).getPropertyValue('--ff-muted').trim();
  let tween = null;
  const split = SplitText.create(el, {
    type: unit === 'chars' ? 'words,chars' : 'words',
    autoSplit: true,
    aria: el.querySelector('a[href], button') ? 'none' : 'auto',
    onSplit(self) {
      const ink = getComputedStyle(el).color;
      tween = gsap.fromTo(self[unit], muted ? { color: muted } : { opacity: 0.35 }, {
        ...(muted ? { color: ink } : { opacity: 1 }),
        ease: 'none',
        stagger: 0.1,
        scrollTrigger: { trigger: el, start: o.start || 'clamp(top 78%)', end: o.end || 'clamp(bottom 42%)', scrub: o.scrub ?? 0.4 },
      });
      return tween;
    },
  });
  return {
    destroy() {
      if (tween) { tween.scrollTrigger && tween.scrollTrigger.kill(); tween.kill(); }
      split.revert();
    },
  };
}
