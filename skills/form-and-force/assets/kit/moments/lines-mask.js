// SPDX-License-Identifier: MIT
// lines-mask: a headline or paragraph arrives line by line from behind a mask.
// SplitText splits by line (or word, char), re-splits itself when the width
// changes, and keeps the text readable to assistive technology (aria: auto).
//   <h1 data-ff="lines-mask" data-ff-opts='{"trigger":"load","unit":"lines"}'>…</h1>
// opts: trigger load|enter (default enter), unit lines|words|chars, delay (s),
//       from below|above, stagger (s, default from the tokens), start ("top 85%").
// The masks clip above and below the line only, with room for accents and tails,
// and they are gone once the lines have arrived: the settled heading is the
// page's own text again, so links in it keep their names and nothing is cut.
// A heading that the page balances (text-wrap: balance) keeps its balanced breaks
// while it is split: the part measures them first and holds the text to them.
export const meta = { gsap: ['SplitText', 'ScrollTrigger'] };

// Balanced text is the narrowest wrapping with the same number of lines, so plain wrapping inside the widest balanced
// line breaks in the same places. A hanging indent given in % resolves against each line's own box once split: it is
// held in pixels.
function holdBreaks(el) {
  el.classList.remove('is-split');
  el.style.maxWidth = el.style.textIndent = '';
  const cs = getComputedStyle(el), box = el.getBoundingClientRect(), range = document.createRange();
  range.selectNodeContents(el);
  const rows = [...range.getClientRects()].filter((r) => r.width > 0);
  if (!rows.length) return;
  const startAligned = ['start', 'left', 'justify'].includes(cs.textAlign) && cs.direction === 'ltr';
  const left = box.left + parseFloat(cs.borderLeftWidth) + parseFloat(cs.paddingLeft);
  if (startAligned && cs.textIndent.includes('%')) el.style.textIndent = `${Math.round(rows[0].left - left)}px`;
  if (startAligned && cs.textWrapStyle === 'balance' && box.height > rows[0].height * 1.5) {
    const inner = Math.max(...rows.map((r) => r.right)) - left + 2;
    el.style.maxWidth = `${Math.ceil(cs.boxSizing === 'border-box' ? inner + left - box.left + parseFloat(cs.paddingRight) + parseFloat(cs.borderRightWidth) : inner)}px`;
  }
  el.classList.add('is-split');
}
const letGo = (el) => { el.classList.remove('is-split'); el.style.maxWidth = el.style.textIndent = ''; };

export default async function mount(el, o, { gsap, SplitText, tokens, late }) {
  // The heading's own face, asked for by name: document.fonts.ready is already settled before the page has asked for any.
  if (document.fonts) await Promise.race([document.fonts.load(getComputedStyle(el).font, el.textContent).catch(() => 0), new Promise((r) => setTimeout(r, 1200))]);
  const unit = ['lines', 'words', 'chars'].includes(o.unit) ? o.unit : 'lines';
  const dir = o.from === 'above' ? -1 : 1;
  const trigger = o.trigger === 'load' ? null : { trigger: el, start: o.start || 'clamp(top 85%)', once: true };
  gsap.set(el, { visibility: 'visible' });
  // Arrived after the page had already shown its text: an entrance now would take the heading away from a reader.
  if (late && el.getBoundingClientRect().top < innerHeight) return { destroy() { gsap.set(el, { clearProps: 'visibility' }); } };
  holdBreaks(el);
  let done = false, width = el.parentElement.clientWidth, timer = 0;
  const finish = (self) => { done = true; self.revert(); letGo(el); };
  const split = SplitText.create(el, {
    type: unit === 'lines' ? 'lines' : `lines,${unit}`,
    mask: 'lines',
    linesClass: 'ff-line',
    autoSplit: true,
    aria: el.querySelector('a[href], button') ? 'none' : 'auto',   // a label on the heading would leave a link inside it without a name
    onSplit(self) {
      return gsap.from(self[unit], {
        yPercent: 145 * dir,   // past the mask's own room above and below
        duration: tokens.scene,
        ease: tokens.enter,
        stagger: o.stagger ?? (unit === 'chars' ? tokens.stagger / 3 : tokens.delays),   // letters keep one beat: with shrinking gaps the end of a long line would arrive as one block
        delay: o.delay || 0,
        scrollTrigger: trigger || undefined,
        onComplete: () => finish(self),
      });
    },
  });
  // A heading still waiting below the fold is measured again when the page changes width.
  const again = () => { clearTimeout(timer); timer = setTimeout(() => { if (done || el.parentElement.clientWidth === width) return; width = el.parentElement.clientWidth; split.revert(); holdBreaks(el); split.split(); }, 120); };
  addEventListener('resize', again);
  return { destroy() { removeEventListener('resize', again); clearTimeout(timer); split.revert(); letGo(el); gsap.set(el, { clearProps: 'visibility' }); } };
}
