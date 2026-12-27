// SPDX-License-Identifier: MIT
// The live demonstrations. The kit's own loader and parts, as the skill ships them, are fetched only when a page has
// something for them to do and the reader is near it.
//   seams        [data-ff="waterline"] on the landing page
//   bench        one part at a time, chosen from a row of tabs (the kit's necked-tabs)
//   characters   the eight characters of motion_tokens.mjs, each played by one weight on one line
(() => {
  const $ = (s, el = document) => el.querySelector(s);
  const $$ = (s, el = document) => [...el.querySelectorAll(s)];
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const near = (el, fn, margin = '60% 0px') => { const io = new IntersectionObserver((es) => { if (es.some((e) => e.isIntersecting)) { io.disconnect(); fn(); } }, { rootMargin: margin }); io.observe(el); };

  const bench = $('.bench');
  let kit = null;
  const load = () => (kit ||= new Promise((ready, failed) => {
    const base = new URL(bench.dataset.kit, document.baseURI).href, css = document.createElement('link');
    css.rel = 'stylesheet'; css.href = `${base}ff-kit.css`; css.onload = () => import(`${base}ff-kit.js`).then(ready, failed); css.onerror = failed;
    document.head.append(css);
  }));

  if (bench) {
    const stage = $('.bench-stage', bench), tabs = $('.bench-tabs', bench), again = $('.bench-again', bench);
    let host = null, turn = 0;
    const show = async (part) => {
      const mine = ++turn;
      for (const b of $$('button', tabs)) b.setAttribute('aria-pressed', String(b.dataset.part === part));
      for (const n of $$('.bench-note', bench)) n.hidden = n.dataset.part !== part;
      try {
        const ff = await load();
        await document.fonts.load('800 80px Anybody');
        if (mine !== turn) return;
        if (host) ff.destroyAll(host);
        host = $(`template[data-part="${part}"]`, bench).content.firstElementChild.cloneNode(true);
        stage.replaceChildren(host);
        const seed = $('[data-bench-seed]', host);
        seed?.addEventListener('change', async () => { const el = seed.closest('[data-ff]'), o = JSON.parse(el.dataset.ffOpts); ff.destroy(el); el.dataset.ffOpts = JSON.stringify({ ...o, seed: seed.value || 'Form and Force' }); await ff.mount(el); });
        const parts = [...(host.matches('[data-ff]') ? [host] : []), ...$$('[data-ff]', host)];
        for (const el of parts) await ff.mount(el);
        again.hidden = reduce.matches;
      } catch (err) {
        stage.replaceChildren(Object.assign(document.createElement('p'), { className: 'bench-wait', textContent: location.protocol === 'file:' ? 'These parts need the site served over http: python3 site/build.py --serve' : 'These parts could not be loaded. Reload the page to try again.' }));
        console.warn('bench:', err);
      }
    };
    tabs.addEventListener('click', (e) => { const b = e.target.closest('button[data-part]'); if (b) show(b.dataset.part); });
    again.addEventListener('click', () => show($('[aria-pressed="true"]', tabs).dataset.part));
    near(bench, async () => { await show($('button', tabs).dataset.part); (await load()).mount(tabs); });
    for (const seam of $$('main > [data-ff]')) near(seam, async () => { try { (await load()).mount(seam); } catch { /* the edge stays straight */ } }, '120% 0px');
  }

  // ------------------------------------------------------------ one weight, one line, eight characters
  const demo = $('.character');
  if (demo) {
    const all = JSON.parse(demo.dataset.characters), line = $('.character-line', demo), weight = $('.character-weight', demo), values = $$('dd', demo), REST = 210;
    const curve = (css) => {
      const [x1, y1, x2, y2] = css.match(/-?[\d.]+/g).map(Number), at = (a, b, t) => 3 * a * t * (1 - t) ** 2 + 3 * b * t * t * (1 - t) + t ** 3;
      return (x) => { if (x <= 0) return 0; if (x >= 1) return 1; let lo = 0, hi = 1; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (at(x1, x2, m) < x) lo = m; else hi = m; } return at(y1, y2, (lo + hi) / 2); };
    };
    let raf = 0;
    const draw = (y, dip, side = 0) => {
      const c = 400 + side; weight.setAttribute('y', (y - 64).toFixed(1)); weight.setAttribute('x', (c - 32).toFixed(1));
      line.setAttribute('d', `M0 ${REST}C${c - 210} ${REST} ${c - 120} ${REST + dip} ${c - 34} ${REST + dip}H${c + 34}C${c + 120} ${REST + dip} ${c + 210} ${REST} 800 ${REST}`);
    };
    const play = () => {
      const name = $('input:checked', demo).value, c = all[name], { weight: heavy, space } = c.factors, deep = 14 + heavy * 62;
      const say = /\((.+?)\)/.exec(c.character)[1]; $('.character-say', demo).textContent = `${say[0].toUpperCase()}${say.slice(1)}.`;
      [`${c.durations.scene} ms`, `${c.durations.move} ms`, `${c.durations.quick} ms`, c.easings.enter, `${c.distance.travel} px`].forEach((v, i) => { values[i].textContent = v; });
      cancelAnimationFrame(raf);
      if (reduce.matches) return draw(REST + deep, deep);
      const down = curve(c.easings.move), back = curve(c.easings.enter), t1 = c.durations.scene, hold = 260, t2 = c.durations.move * 1.6, start = performance.now();
      const frame = (now) => {
        const t = now - start; let y, dip;
        const p = t < t1 ? down(t / t1) : t < t1 + hold ? 1 : 1 - back((t - t1 - hold) / t2);
        y = 84 + (REST + deep - 84) * p; dip = Math.max(0, y - REST);
        draw(y, dip, Math.sin(p * Math.PI) * space * 150);
        if (t < t1 + hold + t2) raf = requestAnimationFrame(frame);
      };
      raf = requestAnimationFrame(frame);
    };
    demo.addEventListener('change', play); $('.character-again', demo).addEventListener('click', play);
    draw(84, 0); near(demo, play, '-25% 0px');
  }
})();
