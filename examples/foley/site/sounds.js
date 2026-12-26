// Every sound on the page, made of numbers. A sound is an array the page also draws: the edge between the film and the thing
// is this array, whether anybody listens or not.
export const RATE = 22050;
const seeded = (s) => () => ((s = (s * 16807) % 2147483647) / 2147483647) * 2 - 1;
const low = (d, hz) => { const a = 1 - Math.exp((-2 * Math.PI * hz) / RATE); let y = 0; for (let i = 0; i < d.length; i++) d[i] = y += a * (d[i] - y); return d; };
const high = (d, hz) => { const a = 1 - Math.exp((-2 * Math.PI * hz) / RATE); let y = 0; for (let i = 0; i < d.length; i++) { y += a * (d[i] - y); d[i] -= y; } return d; };
const noise = (n, r) => Float32Array.from({ length: n }, r);
const level = (d, top = 0.9) => { let m = 0; for (const x of d) m = Math.max(m, Math.abs(x)); if (m) for (let i = 0; i < d.length; i++) d[i] *= top / m; return d; };
const seam = (d, n = 2200) => { for (let i = 0; i < n; i++) { const k = i / n; d[i] = d[i] * k + d[d.length - n + i] * (1 - k); } return d.slice(0, d.length - n); };   // so that it can go round
// One small event: a burst of noise that rings at a pitch and dies away.
const hit = (d, at, { hz = 900, ring = 0.02, gain = 1, body = 0.5, r }) => { const n = Math.floor(RATE * ring * 7), from = Math.floor(at * RATE); for (let i = 0; i < n && from + i < d.length; i++) { const e = Math.exp(-i / (RATE * ring)); d[from + i] += gain * e * (body * Math.sin((2 * Math.PI * hz * i) / RATE) + (1 - body) * r()); } };
const gust = (d, at, long, shape, gain, r, soft) => { const n = Math.floor(long * RATE), from = Math.floor(at * RATE), part = noise(n, r); low(high(part, soft[0]), soft[1]); for (let i = 0; i < n && from + i < d.length; i++) d[from + i] += part[i] * gain * shape(i / n); };
const swell = (k) => Math.sin(Math.PI * k) ** 1.6;

export const MAKE = {
  thunder() { const r = seeded(71), d = low(low(noise(RATE * 7, r), 130), 260); let t = 0; for (let i = 0; i < d.length; i++) { t = i / RATE; d[i] *= 0.35 + 0.65 * Math.max(0, Math.sin(t * 0.9) * Math.sin(t * 2.3 + 1)) + 0.25 * Math.sin(t * 34) * Math.sin(t * 0.9) ** 2; } return level(seam(d)); },
  rain() { const r = seeded(17), d = high(noise(RATE * 4, r), 3200).map((x) => x * 0.16); for (let i = 0; i < 520; i++) hit(d, ((r() + 1) / 2) * 3.95, { hz: 1400 + 2600 * Math.abs(r()), ring: 0.0016 + 0.003 * Math.abs(r()), gain: Math.abs(r()) ** 3 * 1.5, body: 0.35, r }); return level(seam(d)); },
  wings() { const r = seeded(5), d = new Float32Array(RATE * 4); for (let k = 0; k < 13; k++) { const at = 0.1 + k * 0.19 + 0.02 * r(); gust(d, at, 0.15, swell, 2.4 * (1 - k * 0.045), r, [160, 900]); hit(d, at + 0.07, { hz: 170, ring: 0.012, gain: 0.35, body: 0.8, r }); } gust(d, 2.7, 1.1, (k) => (1 - k) ** 2, 0.7, r, [200, 700]); return level(d); },
  fire() { const r = seeded(29), d = low(noise(RATE * 5, r), 240).map((x) => x * 1.5); for (let i = 0; i < 150; i++) { const g = Math.abs(r()) ** 4; hit(d, ((r() + 1) / 2) * 4.9, { hz: 900 + 2400 * Math.abs(r()), ring: 0.0014 + 0.006 * g, gain: 0.12 + g * 1.7, body: 0.4, r }); } return level(seam(d)); },
  bones() { const r = seeded(3), d = new Float32Array(RATE * 0.9); [0.05, 0.075, 0.09, 0.13, 0.142, 0.19, 0.2].forEach((t, i) => hit(d, t, { hz: 1500 - i * 120, ring: 0.004 + i * 0.001, gain: [0.5, 0.4, 1, 0.6, 0.9, 0.4, 0.3][i], body: 0.45, r })); gust(d, 0.05, 0.3, (k) => (1 - k) ** 3, 0.5, r, [900, 4000]); return level(d); },
  horse() { const r = seeded(9), d = new Float32Array(RATE * 2.6); for (let k = 0; k < 4; k++) [0, 0.13, 0.31, 0.43].forEach((o, i) => hit(d, 0.05 + k * 0.62 + o, { hz: [520, 640, 480, 700][i], ring: 0.016, gain: [1, 0.7, 0.9, 0.6][i], body: 0.82, r })); return level(d); },
  snow() { const r = seeded(41), d = new Float32Array(RATE * 2.6); for (let k = 0; k < 4; k++) { const at = 0.05 + k * 0.62; for (let i = 0; i < 90; i++) hit(d, at + 0.26 * Math.abs(r()) ** 0.8, { hz: 700 + 900 * Math.abs(r()), ring: 0.002, gain: 0.5 * Math.abs(r()), body: 0.3, r }); gust(d, at, 0.3, swell, 0.7, r, [300, 1800]); } return level(d); },
  grass() { const r = seeded(77), d = new Float32Array(RATE * 2.4); for (let k = 0; k < 3; k++) { gust(d, 0.05 + k * 0.74, 0.62, (x) => swell(x) * (0.6 + 0.4 * Math.sin(x * 60)), 1, r, [2600, 8000]); for (let i = 0; i < 40; i++) hit(d, 0.05 + k * 0.74 + 0.5 * Math.abs(r()), { hz: 3000, ring: 0.0014, gain: 0.3 * Math.abs(r()), body: 0.2, r }); } return level(d); },
  sword() { const r = seeded(13), d = new Float32Array(RATE * 2.2); gust(d, 0.02, 0.42, (k) => k ** 1.5, 0.35, r, [3000, 9000]); for (const [hz, g, ring] of [[2217, 0.5, 0.34], [3329, 0.4, 0.26], [5180, 0.28, 0.18], [7411, 0.14, 0.1]]) hit(d, 0.4, { hz, ring, gain: g, body: 0.995, r }); return level(d, 0.6); },
  door() { const r = seeded(23), d = new Float32Array(RATE * 1.1); gust(d, 0.04, 0.34, (k) => Math.min(1, k * 8) * (1 - k) ** 0.6, 1, r, [1500, 6000]); gust(d, 0.36, 0.2, (k) => (1 - k) ** 2, 0.6, r, [400, 2000]); hit(d, 0.4, { hz: 130, ring: 0.03, gain: 0.5, body: 0.9, r }); return level(d); },
};
const made = {}; export const sound = (name) => (made[name] ||= MAKE[name]());
