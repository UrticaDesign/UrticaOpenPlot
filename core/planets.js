// core/planets.js
// Hvor planetene står, regnet ut med de forenklede baneelementene fra NASA/JPL («Approximate Positions of the Planets»,
// tabell 2a og 2b, som gjelder fra 3000 f.Kr. til 3000 e.Kr.). Feilen er for det meste under en femtedels grad, langt under
// det en penn kan vise. Koordinatene er i ekliptikken (jordbanens plan), målt i jordens avstand fra solen. DOM-fri.

const RAD = Math.PI / 180;

// a (AU), e, I, L, ϖ, Ω (grader), og endringen av hver av dem på hundre år. extra: b, c, s, f fra tabell 2b
const ELEMENTS = {
  mercury: { at: [0.38709843, 0.20563661, 7.00559432, 252.25166724, 77.45771895, 48.33961819], rate: [0, 0.00002123, -0.00590158, 149472.67486623, 0.15940013, -0.12214182] },
  venus: { at: [0.72332102, 0.00676399, 3.39777545, 181.9797085, 131.76755713, 76.67261496], rate: [-0.00000026, -0.00005107, 0.00043494, 58517.8156026, 0.05679648, -0.27274174] },
  earth: { at: [1.00000018, 0.01673163, -0.00054346, 100.46691572, 102.93005885, -5.11260389], rate: [-0.00000003, -0.00003661, -0.01337178, 35999.37306329, 0.3179526, -0.24123856] },
  mars: { at: [1.52371243, 0.09336511, 1.85181869, -4.56813164, -23.91744784, 49.71320984], rate: [0.00000097, 0.00009149, -0.00724757, 19140.29934243, 0.45223625, -0.26852431] },
  jupiter: { at: [5.20248019, 0.0485359, 1.29861416, 34.33479152, 14.27495244, 100.29282654], rate: [-0.00002864, 0.00018026, -0.00322699, 3034.90371757, 0.18199196, 0.13024619], extra: [-0.00012452, 0.0606406, -0.35635438, 38.35125] },
  saturn: { at: [9.54149883, 0.05550825, 2.49424102, 50.07571329, 92.86136063, 113.63998702], rate: [-0.00003065, -0.00032044, 0.00451969, 1222.11494724, 0.54179478, -0.25015002], extra: [0.00025899, -0.13434469, 0.87320147, 38.35125] },
  uranus: { at: [19.18797948, 0.0468574, 0.77298127, 314.20276625, 172.43404441, 73.96250215], rate: [-0.00020455, -0.0000155, -0.00180155, 428.49512595, 0.09266985, 0.05739699], extra: [0.00058331, -0.97731848, 0.17689245, 7.67025] },
  neptune: { at: [30.06952752, 0.00895439, 1.7700552, 304.22289287, 46.68158724, 131.78635853], rate: [0.00006447, 0.00000818, 0.000224, 218.46515314, 0.01009938, -0.00606302], extra: [-0.00041348, 0.68346318, -0.10162547, 7.67025] },
};

/** Dager fra 1. januar 2000 kl. 12 (epoken J2000) til midt på dagen den gitte datoen. month: 1–12 */
export const dayNumber = (year, month, day) => Math.round(Date.UTC(year, month - 1, day) / 864e5) - 10957;
/** Datoen som hører til et dagnummer: [år, måned, dag]. */
export function dateOf(days) {
  const d = new Date((Math.round(days) + 10957) * 864e5);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()];
}

/** Planetens plass sett fra solen: [x, y, z]. */
export function fromSun(planet, days) {
  const T = days / 36525;
  const { at, rate, extra } = ELEMENTS[planet];
  const [a, e, I, L, peri, node] = at.map((v, i) => v + rate[i] * T);
  let M = L - peri;
  if (extra) {
    const [b, c, s, f] = extra;
    M += b * T * T + c * Math.cos(f * T * RAD) + s * Math.sin(f * T * RAD);
  }
  M = (((M % 360) + 540) % 360 - 180) * RAD;
  // Keplers ligning, løst med Newtons metode
  let E = M + e * Math.sin(M);
  for (let k = 0; k < 8; k++) E -= (E - e * Math.sin(E) - M) / (1 - e * Math.cos(E));
  const [x, y] = [a * (Math.cos(E) - e), a * Math.sqrt(1 - e * e) * Math.sin(E)];
  const [w, i, O] = [(peri - node) * RAD, I * RAD, node * RAD];
  const [cw, sw, ci, si, cO, sO] = [Math.cos(w), Math.sin(w), Math.cos(i), Math.sin(i), Math.cos(O), Math.sin(O)];
  return [(cw * cO - sw * sO * ci) * x + (-sw * cO - cw * sO * ci) * y, (cw * sO + sw * cO * ci) * x + (-sw * sO + cw * cO * ci) * y, sw * si * x + cw * si * y];
}

/** Sett fra jorden: [x, y, z]. planet 'sun' gir solen. */
export function fromEarth(planet, days) {
  const [ex, ey, ez] = fromSun('earth', days);
  if (planet === 'sun') return [-ex, -ey, -ez];
  const [x, y, z] = fromSun(planet, days);
  return [x - ex, y - ey, z - ez];
}

/** Plassen på himmelen langs og på tvers av ekliptikken, i grader. */
export function onSky(planet, days) {
  const [x, y, z] = fromEarth(planet, days);
  return [Math.atan2(y, x) / RAD, Math.atan2(z, Math.hypot(x, y)) / RAD];
}

/** Forskjellen mellom to vinkler, fra −180 til 180 grader. */
export const turned = (from, to) => ((((to - from) % 360) + 540) % 360) - 180;

/** Tidsrommene der planeten går baklengs over himmelen: [[fra, til], …] i dagnummer. */
export function backwards(planet, from, to) {
  const step = 2;
  const speed = (t) => turned(onSky(planet, t - 0.5)[0], onSky(planet, t + 0.5)[0]);
  const turnAt = (a, b) => {
    const sign = speed(a) < 0;
    for (let k = 0; k < 12; k++) {
      const m = (a + b) / 2;
      if (speed(m) < 0 === sign) a = m;
      else b = m;
    }
    return (a + b) / 2;
  };
  const out = [];
  let start = null;
  let was = speed(from) < 0;
  for (let t = from + step; t <= to; t += step) {
    const now = speed(t) < 0;
    if (now && !was) start = turnAt(t - step, t);
    if (!now && was && start !== null) {
      out.push([start, turnAt(t - step, t)]);
      start = null;
    }
    was = now;
  }
  return out;
}
