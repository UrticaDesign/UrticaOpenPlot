// core/wordPack.js
// Ord som tegning: leser en ordliste med vekter, pakker ordene i en ordsky uten at de rører hverandre, og legger ord
// langs linjer, spiraler, ringer og kanter. Et ord tas bare med når hele ordet får plass. Ren JS uten DOM.

// Vanlige småord som sjelden sier noe i en ordsky (norsk, dansk, svensk, engelsk og tysk)
const COMMON = new Set(('og i jeg det at en et den til er som på de med han av ikke der så var meg seg men ett har om vi min mitt ha hadde hun nå over da ved fra du ut sin dem oss opp man kan hans hvor eller hva skal selv sjøl her alle vil bli ble blitt kunne inn når være kom noen noe ville dere deg som deres kun ja etter ned skulle denne for deg si sine sitt mot å meget hvorfor dette disse uten hvordan ingen din ditt blir samme hvilken hvilke sånn inni mellom vår hver hvem vors hvis både bare enn fordi før mange også slik vært være begge siden henne hennar '
  + 'af jeg sig mig ud op nu hvad blev dig dette ind havde mod anden mine jo thi eller nogle meget efter sådan när och att det som inte jag från hade sig men ett så skulle också efter upp när vid kunde något från ut när hans än sina här ha mot alla under någon eller allt mycket sedan ju denna själv detta åt utan varit hur ingen mitt ni bli blev oss din dessa några deras blir mina samma vilken er sådan vår blivit dess inom mellan sådant varför varje vilka ditt vem vilket sitt '
  + 'the a an and or but of to in on at by for with from is are was were be been being it its this that these those he she they we you i me him her them us my your his their our as not no so if then than there here have has had do does did will would can could shall should may might must '
  + 'der die das den dem des ein eine einer eines einem einen und oder aber von zu im in am an auf aus bei mit nach um für ist sind war waren sein bin bist hat haben hatte ich du er sie es wir ihr mich dich sich uns euch mein dein nicht kein so wie als wenn dann dass auch nur noch schon').split(/\s+/));

/**
 * Leser ordene. Hver linje, eller alt mellom komma, er ett ord eller et kort uttrykk: «fjord», «stille hav»,
 * «fjell 5». Et tall til slutt er vekten. I et dikt eller en lengre tekst er hvert ord for seg. Ord som gjentas, teller mer.
 */
export function parseWords(text, { skipCommon = true, sizeBy = 'auto' } = {}) {
  const raw = String(text ?? '');
  const parts = raw.split(/[,;\n]+/).map((q) => q.trim()).filter(Boolean);
  const count = (q) => q.split(/\s+/).length;
  const numbered = parts.some((q) => /\p{L}.*[\s:=×*]\d+$/u.test(q));
  // Lange biter uten tall er et dikt eller en tekst, og da teller hvert ord for seg
  const phrases = parts.length > 1 && (numbered || parts.reduce((n, q) => n + count(q), 0) / parts.length <= 2.2);
  const list = new Map();
  let weighted = false;
  for (const part of raw.split(phrases ? /[,;\n]+/ : /\s+/)) {
    const m = /^(.*?\p{L}.*?)[\s:=×*]+(\d+(?:[.]\d+)?)$/u.exec(part.trim());
    const word = (m && phrases ? m[1] : part).trim().replace(/^[\s"“”«»„(),;.!?:…–-]+|[\s"“”«»„(),;.!?:…–-]+$/gu, '');
    if (!word) continue;
    const key = word.toLowerCase();
    if (skipCommon && !(m && phrases) && COMMON.has(key)) continue;
    const w = m && phrases ? Math.max(0.01, Number(m[2])) : 1;
    if (m && phrases) weighted = true;
    const old = list.get(key);
    if (old) old.weight += w;
    else list.set(key, { word, weight: w });
  }
  const words = [...list.values()];
  const n = words.length;
  // Uten vekter og gjentakelser bestemmer rekkefølgen: det første ordet er viktigst
  const byOrder = sizeBy === 'order' || (sizeBy === 'auto' && !weighted && words.every((q) => q.weight === words[0].weight));
  if (sizeBy === 'same') words.forEach((q) => (q.weight = 1));
  else if (byOrder) words.forEach((q, i) => (q.weight = 1 / (1 + (i * 6) / Math.max(6, n))));
  return words.sort((a, b) => b.weight - a.weight);
}

/** Kart over hvor det er opptatt, i ruter. free(x, y) sier om et punkt er ledig og inne i området. */
export function occupancy(b, cell, inside) {
  const cols = Math.ceil(b.w / cell) + 1;
  const rows = Math.ceil(b.h / cell) + 1;
  const map = new Uint8Array(cols * rows);
  // En rute er ledig bare når hele ruten er inne, så ingen bokstav stikker ut over kanten
  const e = cell * 0.55;
  const whole = (x, y) => inside(x - e, y - e) && inside(x + e, y - e) && inside(x - e, y + e) && inside(x + e, y + e);
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) if (!whole(b.x + c * cell, b.y + r * cell)) map[r * cols + c] = 1;
  const at = (x, y) => {
    const [c, r] = [Math.round((x - b.x) / cell), Math.round((y - b.y) / cell)];
    return c < 0 || r < 0 || c >= cols || r >= rows ? -1 : r * cols + c;
  };
  return {
    map, cols, rows, cell,
    free: (x, y) => {
      const k = at(x, y);
      return k >= 0 && map[k] === 0;
    },
    /** Merker punktene som opptatt, med luft rundt (mm). */
    take(points, air) {
      const n = Math.ceil(air / cell);
      for (const [x, y] of points) {
        const k = at(x, y);
        if (k < 0) continue;
        const [c0, r0] = [k % cols, Math.floor(k / cols)];
        for (let r = Math.max(0, r0 - n); r <= Math.min(rows - 1, r0 + n); r++)
          for (let c = Math.max(0, c0 - n); c <= Math.min(cols - 1, c0 + n); c++) if ((c - c0) ** 2 + (r - r0) ** 2 <= (air / cell) ** 2 + 0.01) map[r * cols + c] = 1;
      }
    },
  };
}

/** Punkter tett langs strekene, så et ord kan prøves mot kartet. */
export function samplesOf(polylines, step) {
  const out = [];
  for (const pl of polylines) {
    let left = 0;
    if (pl.length) out.push(pl[0]);
    for (let i = 1; i < pl.length; i++) {
      const [ax, ay] = pl[i - 1];
      const d = Math.hypot(pl[i][0] - ax, pl[i][1] - ay);
      for (let s = step - left; s <= d; s += step) out.push([ax + ((pl[i][0] - ax) * s) / d, ay + ((pl[i][1] - ay) * s) / d]);
      left = d ? (left + d) % step : left;
    }
  }
  return out;
}

const turn = (pls, a) => {
  const [c, s] = [Math.cos(a), Math.sin(a)];
  return pls.map((pl) => pl.map(([x, y]) => [x * c - y * s, x * s + y * c]));
};
const box = (pls) => {
  let [x0, y0, x1, y1] = [Infinity, Infinity, -Infinity, -Infinity];
  for (const pl of pls) for (const [x, y] of pl) [x0, y0, x1, y1] = [Math.min(x0, x), Math.min(y0, y), Math.max(x1, x), Math.max(y1, y)];
  return [x0, y0, x1, y1];
};

/**
 * Ordsky. draw(ord, størrelse) gir strekene for et ord. Ordene legges fra det tyngste, så nær midten som mulig, og krymper
 * litt hvis de ikke får plass. repeat fyller resten med de samme ordene i små størrelser.
 * @returns {{ placed: Array<{word, size, angle, lines}>, missed: string[] }}
 */
export function packWords(words, { b, inside, maxMm, minMm, contrast = 1, air = 1, angles = [0], turnedShare = 0.3, repeat = 0, rng, draw, progress = () => {} }) {
  if (!words.length) return { placed: [], missed: [] };
  const cell = Math.max(0.35, Math.min(1, minMm / 4));
  const room = occupancy(b, cell, inside);
  // Midten av området, ikke av arket: en måne eller et tre har tyngden et annet sted
  let [mx, my, open] = [0, 0, 0];
  for (let r = 0; r < room.rows; r += 2) for (let c = 0; c < room.cols; c += 2) if (!room.map[r * room.cols + c]) [mx, my, open] = [mx + b.x + c * cell, my + b.y + r * cell, open + 1];
  if (!open) return { placed: [], missed: words.map((q) => q.word) };
  [mx, my] = [mx / open, my / open];
  const spread = Math.sqrt((b.w * b.w + b.h * b.h) / 4);
  const spots = [];
  for (let y = b.y; y <= b.y + b.h; y += 1.6) for (let x = b.x; x <= b.x + b.w; x += 1.6) if (room.free(x, y)) spots.push([x, y, Math.hypot((x - mx) / b.w, (y - my) / b.h) * 2 * spread + rng.range(0, 5)]);
  spots.sort((p, q) => p[2] - q[2]);

  const top = words[0].weight;
  const placed = [];
  const missed = [];
  const put = (word, size, tries, shrink, gap) => {
    let s = size;
    const angle = angles.length > 1 && rng.random() < turnedShare ? angles[1 + Math.floor(rng.random() * (angles.length - 1))] : angles[0];
    for (let k = 0; k < tries && s >= minMm * 0.999; k++, s = Math.max(s * shrink, s > minMm * 1.001 ? minMm : 0)) {
      const flat = draw(word, s);
      if (!flat.length) return true;
      // Kroppen i ordet, der de små bokstavene står, holdes fri, så ikke andre ord fletter seg inn mellom bokstavene
      const [left, , right] = box(flat);
      const body = [0.12, 0.32, 0.52].map((h) => [[left, -h * s], [right, -h * s]]);
      let pls = turn([...flat, ...body], angle);
      const [x0, y0, x1, y1] = box(pls);
      const [cx, cy] = [(x0 + x1) / 2, (y0 + y1) / 2];
      if (x1 - x0 > b.w || y1 - y0 > b.h) continue;
      pls = pls.map((pl) => pl.map(([x, y]) => [x - cx, y - cy]));
      const pts = samplesOf(pls, cell * 1.4);
      // Ytterpunktene først: de avslører kollisjoner raskest
      const order = pts.map((q, i) => [Math.abs(q[0]) + (i % 7) * 0.01, q]).sort((p, q) => q[0] - p[0]).map((q) => q[1]);
      for (const [x, y] of spots) {
        let ok = true;
        for (const q of order) if (!room.free(x + q[0], y + q[1])) { ok = false; break; }
        if (!ok) continue;
        const lines = pls.slice(0, flat.length).map((pl) => pl.map(([u, v]) => [x + u, y + v]));
        // Ekstra luft foran og bak ordet, ellers leses to ord etter hverandre som ett
        const [ex, ey] = [Math.cos(angle) * s * 0.28, Math.sin(angle) * s * 0.28];
        room.take(order.flatMap(([u, v]) => [[x + u, y + v], [x + u + ex, y + v + ey], [x + u - ex, y + v - ey]]), gap);
        placed.push({ word, size: s, angle, lines });
        return true;
      }
    }
    return false;
  };
  words.forEach((q, i) => {
    const size = minMm + (maxMm - minMm) * (q.weight / top) ** contrast;
    if (!put(q.word, size, 9, 0.85, Math.max(air, size * 0.05))) missed.push(q.word);
    progress((0.7 * (i + 1)) / words.length);
  });
  // Tomrommene: de samme ordene om igjen, i stadig mindre størrelser
  let misses = 0;
  for (let i = 0; i < repeat && misses < 12; i++) {
    const q = words[Math.floor(rng.random() * words.length)];
    const f = 1 - i / repeat;
    misses = put(q.word, minMm * (1 + 1.6 * f), 3, 0.75, air) ? 0 : misses + 1;
    progress(0.7 + (0.3 * i) / repeat);
  }
  return { placed, missed };
}

/** Punkt og retning langs en polylinje, som funksjon av avstanden fra starten. */
export function along(path) {
  const sum = [0];
  for (let i = 1; i < path.length; i++) sum.push(sum[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const total = sum.at(-1);
  let i = 1;
  const at = (s) => {
    const d = Math.max(0, Math.min(total, s));
    if (sum[i - 1] > d) i = 1;
    while (i < sum.length - 1 && sum[i] < d) i++;
    const [p, q] = [path[i - 1], path[i]];
    const t = (d - sum[i - 1]) / Math.max(1e-9, sum[i] - sum[i - 1]);
    return [p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t];
  };
  return { total, at };
}

/**
 * Ord etter ord langs en linje. queue er ordene som venter, letters(ord) gir [{ x, w, lines }] med hver bokstav for seg.
 * free(x, y) sier om et punkt er ledig. Linjen deles der det er opptatt og der den knekker, og i hver del fordeles
 * mellomrommene så ordene går helt ut til begge kantene. Hele ord, aldri halve.
 */
export function wordsAlong(path, { size, gap, width, letters, queue, free, take, closed = false }) {
  const line = along(path);
  const step = Math.max(0.3, size * 0.12);
  const dir = (s, d) => {
    const [p, q] = [line.at(s - d), line.at(s + d)];
    return Math.atan2(q[1] - p[1], q[0] - p[0]);
  };
  const open = (s) => {
    const [x, y] = line.at(s);
    const a = dir(s, step);
    if (![0.05, -0.35, -0.7, -1.05].every((h) => free(x - Math.sin(a) * h * size, y + Math.cos(a) * h * size))) return false;
    const bend = dir(s + size * 0.4, step) - dir(s - size * 0.4, step);
    return Math.cos(bend) > 0.75;
  };
  const parts = [];
  for (let s = 0, from = null; s <= line.total + step; s += step) {
    const ok = s <= line.total && open(s);
    if (ok && from == null) from = s;
    if (!ok && from != null) {
      parts.push([from, Math.min(line.total, s - step)]);
      from = null;
    }
  }
  // To ord på hver sin side av et lite brudd skal ikke leses som ett
  for (let i = 1; i < parts.length; i++) parts[i][0] += Math.max(0, gap - (parts[i][0] - parts[i - 1][1]));
  const whole = closed && parts.length === 1 && parts[0][1] - parts[0][0] > line.total - 2 * step;
  const out = [];
  for (const [from, to] of parts) {
    const room = to - from - (whole ? gap : 0);
    const row = [];
    let used = 0;
    for (;;) {
      // Er det for trangt for neste ord, prøves de fem etterpå, så smale steder også får ord
      const k = Array.from({ length: row.length ? 1 : 6 }, (_, i) => i).find((i) => used + (row.length ? gap : 0) + width(queue.peek(i)) <= room);
      if (k === undefined) break;
      const word = queue.take(k);
      used += (row.length ? gap : 0) + width(word);
      row.push(word);
    }
    if (!row.length) continue;
    const slack = room - used;
    const more = whole ? slack / row.length : row.length > 1 && slack / (row.length - 1) < size * 2 ? slack / (row.length - 1) : 0;
    let s = from + (more ? 0 : slack / 2);
    for (const word of row) {
      const lines = letters(word).flatMap(({ x, w, lines: glyph }) => {
        // Bokstaven står på linjen med midten sin, og vinkelen måles over hele bokstaven
        const mid = s + x + w / 2;
        const a = dir(mid, w / 2 + 0.05);
        const [cx, cy] = line.at(mid);
        const [c, n] = [Math.cos(a), Math.sin(a)];
        return glyph.map((pl) => pl.map(([u, v]) => [cx + (u - w / 2) * c - v * n, cy + (u - w / 2) * n + v * c]));
      });
      s += width(word) + gap + more;
      if (take(lines)) out.push({ word, lines });
    }
  }
  return out;
}
