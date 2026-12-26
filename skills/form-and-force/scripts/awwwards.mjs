// SPDX-License-Identifier: MIT
// Looking for a reference on Awwwards, for somebody who has asked for one: library.mjs awwwards "<words>". It reads the public
// lists the site's robots.txt leaves open (never its search, its votes or anything behind a sign-in), a few pages at a time and
// at most once a day, and says about honours only what a list or a site's own page there says. A library: no command of its own.

import fs from 'node:fs';
import path from 'node:path';

export const HOST = 'https://www.awwwards.com', AGENT = 'Mozilla/5.0 (compatible; form-and-force; reference search)';
export const HONOURS = { sites_of_the_year: 'Sites of the Year', sites_of_the_month: 'Sites of the Month', sites_of_the_day: 'Sites of the Day' };
// Its categories, and what else people call them. Subjects first, ways of building after them.
const SUBJECTS = {
  architecture: 'architecture interior landscape', 'real-estate': 'property residence residences apartments estate developer-homes', 'design-agencies': 'agency studio branding', portfolio: 'portfolio freelance personal designer', developer: 'developer coder programmer',
  photography: 'photographer photography', fashion: 'fashion clothing apparel jewellery jewelry shoes', luxury: 'luxury perfume watch watches fragrance', 'e-commerce': 'shop store commerce selling', 'food-drink': 'food drink coffee wine spirits bakery tea chocolate beer', 'hotel-restaurant': 'hotel restaurant resort travel hospitality',
  'culture-education': 'museum culture exhibition school university education heritage library', 'art-illustration': 'artist painter sculptor art illustration illustrator', 'magazine-newspaper-blog': 'editorial magazine journal newspaper blog publishing', 'music-sound': 'music audio band record label musician sound', 'film-tv': 'film cinema director movie production',
  'games-entertainment': 'game games entertainment', events: 'event festival conference wedding', sports: 'sport sports athlete fitness racing cycling', technology: 'technology hardware device robotics electronics science engineering space energy', startups: 'startup saas software ai platform fintech', 'mobile-apps': 'app mobile',
  'business-corporate': 'company corporate consulting law finance bank industry manufacturing construction', institutions: 'government public institution', 'social-responsibility': 'charity climate sustainability nonprofit environment ngo',
};
const WAYS = {
  storytelling: 'story storytelling narrative journey', scrolling: 'scroll scrolling scrollytelling choreography', webgl: 'webgl shader', '3d': '3d three threejs', typography: 'typography typographic type lettering', minimal: 'minimal minimalist quiet calm restrained', experimental: 'experimental strange unusual avant-garde',
  transitions: 'transition transitions', 'horizontal-layout': 'horizontal sideways', colorful: 'colourful colorful bright', 'data-visualization': 'data charts statistics', 'unusual-navigation': 'navigation menu', 'sound-audio': 'audible', video: 'video footage', microinteractions: 'microinteractions hover details', photographic: 'photograph photographic',
};

export function categories(said, words) {
  const want = words(said), pick = (table, n) => Object.entries(table).map(([slug, also], i) => { const bag = words(`${slug.replace(/-/g, ' ')} ${also}`), at = want.findIndex((w) => bag.includes(w)); return { slug, i, at, hits: want.filter((w) => bag.includes(w)).length }; }).filter((x) => x.hits).sort((a, b) => b.hits - a.hits || a.at - b.at || a.i - b.i).slice(0, n).map((x) => x.slug);
  return [...pick(SUBJECTS, 2), ...pick(WAYS, 1)];
}

const plain = (s) => String(s).replace(/<[^>]+>/g, ' ').replace(/&quot;/g, '"').replace(/&#0?39;|&rsquo;|&#8217;/g, "'").replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&').replace(/\s+/g, ' ').trim();
// The cards of one list page: what the site was sent in as, and the address of the site itself.
export function cards(html) {
  return html.split(/<li[^>]*js-collectable/).slice(1).flatMap((part) => {
    const said = part.match(/data-collectable-model-value="([^"]+)"/); let c; try { c = JSON.parse(said[1].replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/&amp;/g, '&')); } catch { return []; }
    const url = (part.match(/class="figure-rollover__bt"\s+href="(https?:\/\/[^"]+)"/) || [])[1];
    return c.type === 'submission' && url && /^[\w.-]+$/.test(c.slug || '') ? [{ id: c.slug, name: plain(c.title), tags: (c.tags || []).map(plain), url: url.replace(/&amp;/g, '&'), thumb: /^[\w./-]+$/.test(c.images?.thumbnail || '') && !c.images.thumbnail.includes('..') ? c.images.thumbnail : null, sent: new Date((c.createdAt || 0) * 1000).toISOString().slice(0, 10) }] : [];
  });
}
// What a site's page there says of it, word for word; null when it names no honour.
export function honour(html) {
  const text = plain(html.replace(/<(script|style)[\s\S]*?<\/\1>/g, ' ')), m = text.match(/(Site of the (?:Year|Month|Day)|Honorable Mention|Nominee)\s*-\s*([A-Z][a-z]{2} \d{1,2}, \d{4})/);
  return { honour: m ? `${m[1]}, ${m[2]}` : null, about: plain((html.match(/property="og:description" content="([^"]*)"/) || [])[1] || '') };
}

export async function search(said, { words, find, home, n = 8, get = null, pause = 350, now = Date.now() }) {
  const dir = path.join(home, 'awwwards'), lists = path.join(dir, 'lists'), missed = []; fs.mkdirSync(lists, { recursive: true });
  const read = get || (async (url) => { const r = await fetch(url, { headers: { 'User-Agent': AGENT }, signal: AbortSignal.timeout(20000) }); if (!r.ok) throw new Error(`answered ${r.status}`); return r.text(); });
  // One page at a time with a breath between; what was read today is not asked for again.
  let asked = 0; const keep = async (name, url, make) => {
    const file = path.join(lists, `${name}.json`); try { if (now - fs.statSync(file).mtimeMs < 864e5) return JSON.parse(fs.readFileSync(file, 'utf8')); } catch { /* not read yet */ }
    if (asked++) await new Promise((r) => setTimeout(r, pause));
    const got = make(await read(url)); fs.writeFileSync(file, JSON.stringify(got)); return got;
  };
  const kinds = categories(said, words), all = new Map();
  for (const slug of [...Object.keys(HONOURS), ...kinds]) {
    try {
      const got = await keep(slug, `${HOST}/websites/${slug}/`, cards); if (!got.length) missed.push(`${slug}: the page has no list this can read`);
      for (const c of got) { const e = all.get(c.id) || { ...c, lists: [] }; e.lists.push(slug); all.set(c.id, e); }
    } catch (e) { missed.push(`${slug}: ${String(e.cause?.code || e.message)}`); if (/answered (403|429)/.test(e.message)) break; }   // told to stop: stop
  }
  const RANK = { sites_of_the_year: 5, sites_of_the_month: 4, sites_of_the_day: 3 }, from = [...all.values()].map((c) => ({ ...c, plus: Math.max(0, ...c.lists.map((l) => RANK[l] || 0)) }));
  const got = find(said, { n, from, fields: [['tags', 4], ['name', 2]], spread: 0.3 }).map((x) => ({ ...x.s, hit: x.hit }));
  for (const c of got) { try { Object.assign(c, await keep(`site-${c.id}`, `${HOST}/sites/${c.id}`, honour)); } catch (e) { missed.push(`${c.name}: its page there could not be read (${String(e.cause?.code || e.message)})`); } }
  return { kinds, seen: all.size, got, missed, dir };
}
