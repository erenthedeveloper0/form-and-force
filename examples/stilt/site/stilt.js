// The house and the ground. One rule draws all of them: the floor is level, and whatever is missing under it is made up.
(() => {
  const NS = 'http://www.w3.org/2000/svg', lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
  const along = (table, v) => { for (let i = 1; i < table.length; i++) if (v <= table[i][0]) return lerp(table[i - 1][1], table[i][1], clamp((v - table[i - 1][0]) / (table[i][0] - table[i - 1][0]))); return table.at(-1)[1]; };
  const WIDE = [[0, 612], [8, 612], [20, 596], [34, 520], [46, 360], [56, 250], [65, 210]], HIGH = [[0, 88], [36, 88], [46, 150], [56, 238], [65, 262]];

  // The house is made like the letters of the name: flat steel in one red, with openings cut through it. What one sees in
  // them is the hill behind. Drawn with the uphill corner of the floor at 0,0; the ground falls to the right from there.
  const RED = '#b8361d', INK = '#1b1512';
  function house(svg, deg, { k = 1, w, flip = false, plain = false } = {}) {
    const rad = deg * Math.PI / 180, fall = Math.tan(rad), W = w ? w / k : along(WIDE, deg), H = w ? w / k * 0.2 : along(HIGH, deg), hung = plain ? 0 : clamp(deg - 46), off = hung * 30, step = plain ? 0 : clamp(deg - 6) * clamp(22 - deg);
    const t = 12, out = [], n = (v) => +v.toFixed(1), box = (x, y, w, h) => `M${n(x)} ${n(y)}h${n(w)}v${n(h)}h${n(-w)}z`, ground = (x) => (x + off) * fall;
    let steel = '', roof = '', legs = ''; const post = plain ? 4.4 : 13;
    // One storey: a solid band with openings of unequal length cut through it, as rooms are, and a parapet left under each.
    const ROOMS = [0.34, 0.1, 0.24, 0.32], storey = (x0, x1, top, h, turn) => { const L = x1 - x0; steel += box(x0, top, L, h); if (plain) { steel += box(x0 + L * 0.12, top + h * 0.34, L * 0.3, h * 0.3) + box(x0 + L * 0.62, top + h * 0.34, L * 0.26, h * 0.3); return; } if (h < t * 3.4) return; let x = x0 + t * 1.6; const free = L - t * 1.6 * (ROOMS.length + 1); ROOMS.forEach((_, i) => { const r = ROOMS[(i + turn) % ROOMS.length] * free, door = i === 1; if (r > 4) steel += box(x, top + t * 1.5, r, h - t * (door ? 2.6 : 3)); x += r + t * 1.6; }); };
    const floors = plain ? 1 : Math.max(1, Math.round(H / 88)), fh = (H - t) / floors; for (let f = 0; f < floors; f++) storey(0, W, -H + f * fh, fh + (plain ? t : 0.6), f);
    if (!plain) { roof = box(-t * 0.5, -H - 1, W + t * 3.4, t) + box(-t * 0.5, -t * 1.2, W + t * 0.5, t * 1.2); }                 // the roof runs on, downhill
    if (step > 0.01) { const h = 76 * step, x0 = Math.min(W - 90, Math.max(0, 76 / Math.max(fall, 0.05) - 30)); storey(x0, W, -1, h, 2); }
    if (hung < 1) { const c = plain ? 3 : 4; for (let i = 1; i <= c; i++) { const x = W * i / c - (i === c ? post + (plain ? 1 : 6) : post / 2), d = ground(x) + (plain ? 5 : 74); if (d > 82 || plain) legs += box(x, 0, post, d * (1 - hung)); } }
    // Hung: three anchors go back into the rock, square to its face.
    let ties = ''; if (hung > 0) for (const y of [-H + 5, -H * 0.5, -5]) { const L = 170 * hung; ties += `M4 ${n(y)}l${n(-Math.sin(rad) * L)} ${n(Math.cos(rad) * L * 0.62)}`; }
    // Somebody lives there: as tall as a person is under such a roof.
    const hx = W * 0.25, hy = -t * 1.2, tall = plain ? 0 : Math.min(fh - t * 2.7, 62);
    out.push(`<path d="${steel}" fill="${RED}" fill-rule="evenodd"/><path d="${roof}${legs}" fill="${RED}"/>`); if (ties) out.push(`<path d="${ties}" stroke="${RED}" stroke-width="8" fill="none"/>`);
    if (!plain) { steel = ''; out.push(`<path d="M-4 -${t / 2}h-${n(34 + 40 * hung)}" stroke="${RED}" stroke-width="${t}" fill="none"/><g fill="${INK}" transform="translate(${n(hx)} ${n(hy)}) scale(${n(tall) / 100})"><circle cx="0" cy="-91" r="8.5"/><path d="M-11 -78q11 -7 22 0l4 36l-6 1l-1 41h-7l-1 -36l-1 36h-7l-1 -41l-6 -1z"/></g>`); }
    svg.innerHTML = `<g transform="scale(${flip ? -k : k} ${k})${off ? ` translate(${off.toFixed(1)} 0)` : ''}">${out.join('')}</g>`;
  }

  // The three plots: small, as built things are on a hill, standing where the photograph has its edge.
  const plots = [...document.querySelectorAll('svg[data-house]')], place = () => plots.forEach((s) => { const o = JSON.parse(s.dataset.house), k = Math.max(0.55, innerWidth / 1440); s.style.left = `${o.at[0]}%`; s.style.top = `${o.at[1]}%`; house(s, o.a, { k, w: o.w * k, flip: o.flip, plain: true }); });
  place(); addEventListener('resize', place);

  const el = document.querySelector('.tilt'), svg = el.querySelector('svg.house'), range = el.querySelector('input'), num = el.querySelector('output'), say = el.querySelector('.words p');
  const SAY = [[4, 'Flat. You do not need us. Any good builder will do.'], [21, 'One step. The house has one floor uphill and two downhill, and its stair does what the hill does.'], [35, 'Legs. The floor stays level and the ground goes on underneath. About a seventh of the money is below the floor.'], [47, 'Longer legs, shorter house. We turn it along the hill, one room deep, and tie the front columns back into the rock.'], [99, 'Hung. Nothing stands on the ground. The house is bolted to the rock, and you come in at the top.']];
  let now = 0, want = 28, raf = 0, said = null; const still = matchMedia('(prefers-reduced-motion: reduce)');
  const layout = () => { const n = innerWidth <= 760 || innerWidth < innerHeight; el.style.setProperty('--px', `${innerWidth * (n ? 0.12 : 0.125)}px`); el.style.setProperty('--py', `${el.clientHeight * (n ? 0.6 : 0.47)}px`); el.k = Math.min(1.2, innerWidth / 1440) * 0.94; if (n) el.k = innerWidth * 0.8 / 700; };
  const draw = () => {
    el.style.setProperty('--a', now.toFixed(3)); house(svg, now, { k: el.k }); const n = Math.round(now); num.textContent = `${n}°`; range.setAttribute('aria-valuetext', `${n} degrees`);
    const text = SAY.find(([to]) => want < to)[1]; if (text !== said) { said = text; say.textContent = text; }
  };
  const run = () => { raf = 0; const d = want - now; if (Math.abs(d) < 0.04) { now = want; draw(); return; } now += d * (still.matches ? 1 : 0.13); draw(); raf = requestAnimationFrame(run); };
  const to = (v) => { want = clamp(Math.round(v), 0, 65); range.value = want; raf ||= requestAnimationFrame(run); };
  range.addEventListener('input', () => to(+range.value));
  // The hand takes the ground anywhere: down on the right side makes it steeper.
  let from = null; el.addEventListener('pointerdown', (e) => { if (e.target === range || e.pointerType === 'touch') return; from = [e.clientX, e.clientY, want]; el.classList.add('held'); el.setPointerCapture(e.pointerId); });
  el.addEventListener('pointermove', (e) => { if (from) to(from[2] + (e.clientY - from[1]) * 0.11); }); for (const n of ['pointerup', 'pointercancel']) el.addEventListener(n, () => { from = null; el.classList.remove('held'); });
  layout(); if (still.matches) now = want; draw(); addEventListener('resize', () => { layout(); draw(); });
  new IntersectionObserver((es, io) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); to(28); } }, { threshold: 0.45 }).observe(el);

  // On a phone the hill is another crop, so the letters stand on another line.
  const tall = matchMedia('(max-width: 760px), (max-aspect-ratio: 1/1)'), line = document.querySelector('[data-ff-line]'), wide = [line.getAttribute('viewBox'), line.querySelector('path').getAttribute('d')];
  const TALL = ['0 0 1000 2164', 'M0 702.6L9 704.3L18 705.5L28 707.6L37 707.8L46 707.8L55 707.0L64 704.4L73 707.0L83 713.2L92 717.8L101 720.0L110 716.8L119 718.2L128 719.8L138 722.3L147 724.9L156 725.0L165 725.7L174 729.3L183 732.4L193 740.6L202 744.8L211 746.4L220 748.9L229 751.3L239 757.2L248 764.5L257 769.6L266 772.2L275 776.9L284 783.4L294 788.8L303 790.8L312 793.7L321 798.9L330 804.8L339 808.2L349 806.9L358 806.6L367 806.2L376 808.3L385 807.9L394 807.0L404 810.2L413 812.8L422 815.1L431 820.4L440 826.2L450 830.6L459 831.3L468 833.4L477 835.9L486 842.4L495 849.1L505 854.4L514 857.3L523 858.7L532 858.5L541 860.7L550 865.0L560 870.6L569 876.3L578 882.5L587 885.9L596 888.1L606 888.0L615 887.0L624 887.4L633 891.2L642 890.5L651 888.3L661 889.5L670 893.3L679 895.4L688 898.1L697 904.9L706 907.3L716 907.5L725 906.1L734 909.2L743 916.4L752 923.4L761 926.4L771 933.0L780 938.8L789 946.1L798 952.9L807 955.6L817 959.8L826 963.2L835 966.3L844 969.3L853 975.5L862 980.7L872 984.3L881 987.0L890 996.1L899 1000.7L908 1001.0L917 1005.4L927 1011.1L936 1012.1L945 1013.6L954 1018.7L963 1023.5L972 1027.9L982 1029.8L991 1035.4L1000 1037.3'], swap = () => { const [vb, d] = tall.matches ? TALL : wide; line.setAttribute('viewBox', vb); line.querySelectorAll('path').forEach((p) => p.setAttribute('d', d)); const part = document.querySelector('.top').ffPart; part && part.redraw && part.redraw(); };
  swap(); tall.addEventListener('change', swap);
})();
