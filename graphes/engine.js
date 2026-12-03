/* =========================================================
   Labo des Graphes — moteur (aucun DOM) : algos, générateurs, dessin SVG
   ========================================================= */
const ri = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const shuffle = a => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = ri(0, i); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const pick = a => a[ri(0, a.length - 1)];
const range = n => Array.from({ length: n }, (_, i) => i);

/* ---------- graphes ---------- */
function mkG(n, d, edges) {
  const adj = range(n).map(() => []);
  const seen = new Set();
  for (const [x, y] of edges) {
    if (x === y) continue;
    const k = d ? x + '>' + y : Math.min(x, y) + '-' + Math.max(x, y);
    if (seen.has(k)) continue; seen.add(k);
    adj[x].push(y); if (!d) adj[y].push(x);
  }
  adj.forEach(l => l.sort((a, b) => a - b));
  return { n, d, adj };
}
function edgesOf(G) { const E = []; G.adj.forEach((l, x) => l.forEach(y => { if (G.d || x < y) E.push([x, y]); })); return E; }
function nbEdges(G) { return edgesOf(G).length; }
function relabel(n, edges) { const p = shuffle(range(n)); return { p, edges: edges.map(([x, y]) => [p[x], p[y]]) }; }

/* graphe « joli » : sommets sur un cercle, arêtes entre voisins proches, puis renumérotation aléatoire */
function circEdges(n, extra, maxGap) {
  const E = []; const has = new Set(); const add = (a, b) => { const k = Math.min(a, b) + '-' + Math.max(a, b); if (a !== b && !has.has(k)) { has.add(k); E.push([a, b]); } };
  for (let i = 0; i + 1 < n; i++) add(i, i + 1);           // chaîne = connexe
  let t = 0; while (E.length < n - 1 + extra && t++ < 500) { const a = ri(0, n - 1), g = ri(2, maxGap); add(a, (a + g) % n); }
  return E;
}
function randConnected(n, extra) { // arbre aléatoire + arêtes qui ferment de petits cycles (comme les graphes des sujets)
  const E = [], has = new Set(), add = (a, b) => { const k = Math.min(a, b) + '-' + Math.max(a, b); if (a !== b && !has.has(k)) { has.add(k); E.push([a, b]); } };
  for (let i = 1; i < n; i++) add(ri(Math.max(0, i - 4), i - 1), i);
  let t = 0; while (E.length < n - 1 + extra && t++ < 600) { const a = ri(0, n - 1), b = ri(0, n - 1); if (a === b) continue;
    const d = distFrom(mkG(n, false, E), a)[b]; if (d >= 2 && d <= 3) add(a, b); }
  const { edges } = relabel(n, E); const G = mkG(n, false, edges); G.pos = forcePos(G); return G;
}
function randDigraph(n, m) { // orienté : une arborescence depuis 0 + arcs en plus (retour, avant, croisés)
  const E = [], has = new Set(), add = (a, b) => { const k = a + '>' + b; if (a !== b && !has.has(k) && !has.has(b + '>' + a)) { has.add(k); E.push([a, b]); } };
  const free = Math.random() < .5 ? 1 : 0;                       // parfois un sommet non atteignable depuis 0 : il faudra relancer
  for (let i = 1; i < n - free; i++) add(ri(Math.max(0, i - 2), i - 1), i);
  if (free) add(n - 1, ri(n - 4, n - 2));
  let t = 0; while (E.length < m && t++ < 800) { const a = ri(0, n - 1), g = ri(1, 3), b = (a + g) % n; if (b === n - 1 && free) continue; Math.random() < .5 ? add(a, b) : add(b, a); }
  const p = [0, ...shuffle(range(n).slice(1))];                  // la racine garde le numéro 0
  const G = mkG(n, true, E.map(([x, y]) => [p[x], p[y]])); G.pos = forcePos(G); return G;
}
function randDAG(n, m) { // ordre caché : arcs de i vers j>i (positions), puis renumérotation
  const E = []; const has = new Set(); const add = (a, b) => { const k = a + '>' + b; if (a < b && !has.has(k)) { has.add(k); E.push([a, b]); } };
  for (let i = 1; i < n; i++) add(ri(Math.max(0, i - 3), i - 1), i);
  let t = 0; while (E.length < m && t++ < 500) { const a = ri(0, n - 2); add(a, ri(a + 1, Math.min(n - 1, a + 3))); }
  const p = shuffle(range(n)); const z = p.indexOf(0), w = ri(0, 1); [p[z], p[w]] = [p[w], p[z]];  // 0 parmi les premières sources
  const G = mkG(n, true, E.map(([x, y]) => [p[x], p[y]])); G.pos = layerPos(G); return G;
}
function randComponents(n, k) { // non orienté, k composantes
  const sizes = Array(k).fill(1); for (let i = k; i < n; i++) sizes[ri(0, k - 1)]++;
  if (sizes.some(s => s < 2)) return randComponents(n, k);
  const E = []; let base = 0; const comp = [];
  sizes.forEach((s, c) => {
    for (let i = 1; i < s; i++) E.push([base + ri(0, i - 1), base + i]);
    for (let t = 0; t < ri(0, Math.max(0, s - 2)); t++) { const a = base + ri(0, s - 1), b = base + ri(0, s - 1); if (a !== b) E.push([a, b]); }
    for (let i = 0; i < s; i++) comp.push(c); base += s;
  });
  const { p, edges } = relabel(n, E); const G = mkG(n, false, edges);
  const cc = Array(n); comp.forEach((c, i) => cc[p[i]] = c); G.compOf = cc;
  const pos = Array(n); let b2 = 0; const W = 130;            // une grappe par composante
  sizes.forEach((sz, c) => { const cx = 70 + c * W, cy = 110 + (c % 2 ? 40 : -10), R = sz < 3 ? 26 : 42;
    for (let i = 0; i < sz; i++) { const a = -Math.PI / 2 + 2 * Math.PI * i / sz; pos[p[b2 + i]] = [cx + R * Math.cos(a), cy + R * Math.sin(a)]; } b2 += sz; });
  G.pos = forcePos(G, 420, 260);
  return G;
}


/* ---------- placement « à la Graphviz » (ressorts), on garde le meilleur de plusieurs essais ---------- */
function segX(a, b, c, d) { const o = (p, q, r) => Math.sign((q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0])); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; }
function layoutScore(G, pos) {
  const E = edgesOf(G); let sc = 0;
  for (let i = 0; i < E.length; i++) for (let j = i + 1; j < E.length; j++) { const [a, b] = E[i], [c, d] = E[j]; if (a === c || a === d || b === c || b === d) continue; if (segX(pos[a], pos[b], pos[c], pos[d])) sc += 10; }
  for (let v = 0; v < G.n; v++) for (const [a, b] of E) { if (v === a || v === b) continue; const [x1, y1] = pos[a], [x2, y2] = pos[b], [px, py] = pos[v];
    const L2 = (x2 - x1) ** 2 + (y2 - y1) ** 2, t = Math.max(0, Math.min(1, ((px - x1) * (x2 - x1) + (py - y1) * (y2 - y1)) / L2)); const dd = Math.hypot(px - x1 - t * (x2 - x1), py - y1 - t * (y2 - y1)); if (dd < 24) sc += 6; }
  for (let u = 0; u < G.n; u++) for (let v = u + 1; v < G.n; v++) if (Math.hypot(pos[u][0] - pos[v][0], pos[u][1] - pos[v][1]) < 46) sc += 8;
  return sc;
}
function weakComps(G) {
  const nb = range(G.n).map(() => []); for (const [a, b] of edgesOf(G)) { nb[a].push(b); nb[b].push(a); }
  const c = Array(G.n).fill(-1), L = [];
  for (let s = 0; s < G.n; s++) if (c[s] < 0) { const cs = [s]; c[s] = L.length; for (let i = 0; i < cs.length; i++) for (const y of nb[cs[i]]) if (c[y] < 0) { c[y] = L.length; cs.push(y); } L.push(cs); }
  return L;
}
function forcePos(G, W, H, tries = 14) {
  const CS = weakComps(G);
  if (CS.length > 1) {                                        // plusieurs composantes : chacune à part, puis côte à côte
    const E = edgesOf(G);
    const parts = CS.map(cs => {
      if (cs.length === 1) return { cs, P: [[0, 0]], w: 0, h: 0 };
      const idx = new Map(cs.map((v, i) => [v, i]));
      const sub = mkG(cs.length, G.d, E.filter(([a]) => idx.has(a)).map(([a, b]) => [idx.get(a), idx.get(b)]));
      const P = forcePos(sub, undefined, undefined, tries).map(([x, y]) => [x - 20, y - 20]);
      return { cs, P, w: Math.max(...P.map(p => p[0])), h: Math.max(...P.map(p => p[1])) };
    }).sort((a, b) => b.cs.length - a.cs.length);
    const gap = 70, pos = Array(G.n);
    const fit = (w, h) => Math.abs(Math.log((w + 48) / (h + 48) / 1.3));   // le cadre est environ 1,3 fois plus large que haut
    let best = null;
    for (let c = 1; c <= parts.length; c++) {                               // c composantes par ligne
      const rows = []; for (let i = 0; i < parts.length; i += c) rows.push(parts.slice(i, i + c));
      const rw = rows.map(r => r.reduce((t, q) => t + q.w, 0) + gap * (r.length - 1)), rh = rows.map(r => Math.max(...r.map(q => q.h)));
      const W2 = Math.max(...rw), H2 = rh.reduce((t, h) => t + h, 0) + gap * (rows.length - 1), f = fit(W2, H2);
      if (!best || f < best.f) best = { f, rows, rw, rh, W2 };
    }
    let y0 = 20;
    best.rows.forEach((r, k) => {
      let x0 = 20 + (best.W2 - best.rw[k]) / 2;
      for (const q of r) { const yy = y0 + (best.rh[k] - q.h) / 2; q.cs.forEach((v, i) => pos[v] = [x0 + q.P[i][0], yy + q.P[i][1]]); x0 += q.w + gap; }
      y0 += best.rh[k] + gap;
    });
    return pos;
  }
  W = W || Math.round(118 * Math.sqrt(G.n)); H = H || Math.round(W * .74);
  const n = G.n, E = edgesOf(G); let best = null, bs = Infinity;
  for (let t = 0; t < tries; t++) {
    const P = range(n).map(() => [Math.random() * W, Math.random() * H]); const k = Math.sqrt(W * H / n) * .62; let temp = W / 6;
    for (let it = 0; it < 260; it++) {
      const D = range(n).map(() => [0, 0]);
      for (let u = 0; u < n; u++) for (let v = u + 1; v < n; v++) { let dx = P[u][0] - P[v][0], dy = P[u][1] - P[v][1], d = Math.hypot(dx, dy) || .01; const f = k * k / d; dx /= d; dy /= d; D[u][0] += dx * f; D[u][1] += dy * f; D[v][0] -= dx * f; D[v][1] -= dy * f; }
      for (const [a, b] of E) { let dx = P[a][0] - P[b][0], dy = P[a][1] - P[b][1], d = Math.hypot(dx, dy) || .01; const f = d * d / k; dx /= d; dy /= d; D[a][0] -= dx * f; D[a][1] -= dy * f; D[b][0] += dx * f; D[b][1] += dy * f; }
      for (let u = 0; u < n; u++) { D[u][0] += (W / 2 - P[u][0]) * .05; D[u][1] += (H / 2 - P[u][1]) * .05; const d = Math.hypot(D[u][0], D[u][1]) || .01; const m = Math.min(d, temp); P[u][0] += D[u][0] / d * m; P[u][1] += D[u][1] / d * m; }
      temp *= .985;
    }
    const xs = P.map(p => p[0]), ys = P.map(p => p[1]), mx = Math.min(...xs), Mx = Math.max(...xs), my = Math.min(...ys), My = Math.max(...ys);
    const sc = Math.min((W - 40) / ((Mx - mx) || 1), (H - 40) / ((My - my) || 1));
    const Q = P.map(([x, y]) => [20 + (x - mx) * sc, 20 + (y - my) * sc]); const score = layoutScore(G, Q);
    if (score < bs) { bs = score; best = Q; } if (bs === 0) break;
  }
  return best;
}

/* ---------- positions ---------- */
function circlePos(n, perm, W = 320, H = 300) { // perm[i] = étiquette du sommet placé en position i
  const pos = Array(n); const R = Math.min(W, H) / 2 - 26;
  for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + 2 * Math.PI * i / n; pos[perm ? perm[i] : i] = [W / 2 + R * Math.cos(a), H / 2 + R * Math.sin(a)]; }
  return pos;
}
function layerPos(G, W = 420, H = 260) {
  const lvl = Array(G.n).fill(0); const order = topo(G) || range(G.n);
  for (const x of order) for (const y of G.adj[x]) lvl[y] = Math.max(lvl[y], lvl[x] + 1);
  const L = Math.max(...lvl) + 1; const cols = range(L).map(() => []);
  order.forEach(x => cols[lvl[x]].push(x));
  const pos = Array(G.n);
  const step = Math.min(110, (W - 60) / Math.max(1, L - 1)), Hh = Math.max(...cols.map(c => c.length)) * 62;
  cols.forEach((c, i) => c.forEach((x, j) => { pos[x] = [30 + step * i, 30 + Hh * ((j + .5) / c.length) + (i % 2 ? 22 : -22)]; }));
  G.lvl = lvl;
  return pos;
}

/* ---------- parcours ---------- */
function bfsFull(G, src = 0) {
  const n = G.n, P = Array(n).fill(null), dist = Array(n).fill(-1), lines = [], kids = range(n).map(() => []), roots = [];
  for (const s of [src, ...range(n)]) {
    if (P[s] !== null) continue;
    P[s] = -1; dist[s] = 0; roots.push(s); const q = [s]; const line = [];
    while (q.length) { const x = q.shift(); line.push(x);
      for (const y of G.adj[x]) if (P[y] === null) { P[y] = x; dist[y] = dist[x] + 1; kids[x].push(y); q.push(y); } }
    lines.push(line);
  }
  return { P, dist, lines, kids, roots };
}
function dfsFull(G, src = 0) {
  const n = G.n, P = Array(n).fill(null), pref = Array(n).fill(0), suff = Array(n).fill(0), lines = [], kids = range(n).map(() => []), roots = [], arcs = [];
  let cpt = 0;
  const rec = (x, line) => {
    pref[x] = ++cpt; line.push(x);
    for (const y of G.adj[x]) {
      if (pref[y] === 0) { P[y] = x; kids[x].push(y); arcs.push({ x, y, t: 'T' }); rec(y, line); }
      else if (G.d) arcs.push({ x, y, t: suff[y] === 0 ? 'R' : (pref[x] < pref[y] ? 'A' : 'C') });
      else if (y !== P[x] && pref[y] < pref[x]) arcs.push({ x, y, t: 'R' });
    }
    suff[x] = ++cpt;
  };
  for (const s of [src, ...range(n)]) if (pref[s] === 0) { P[s] = -1; roots.push(s); const line = []; rec(s, line); lines.push(line); }
  return { P, pref, suff, lines, kids, roots, arcs };
}
function distFrom(G, s) { // distances depuis s uniquement (-1 si non atteint)
  const d = Array(G.n).fill(-1); d[s] = 0; const q = [s];
  while (q.length) { const x = q.shift(); for (const y of G.adj[x]) if (d[y] === -1) { d[y] = d[x] + 1; q.push(y); } }
  return d;
}
const eccOf = (G, s) => Math.max(...distFrom(G, s));
function components(G) { const cc = Array(G.n).fill(0); let k = 0;
  const rec = x => { for (const y of G.adj[x]) if (!cc[y]) { cc[y] = k; rec(y); } };
  for (let s = 0; s < G.n; s++) if (!cc[s]) { k++; cc[s] = k; rec(s); }
  return { k, cc };
}
function topo(G) { const st = Array(G.n).fill(0), L = []; let ok = true;
  const rec = x => { st[x] = 1; for (const y of G.adj[x]) { if (st[y] === 0) rec(y); else if (st[y] === 1) ok = false; } st[x] = 2; L.push(x); };
  for (let s = 0; s < G.n; s++) if (!st[s]) rec(s);
  return ok ? L.reverse() : null;
}
function longest(G) { // DFS : long[x] depuis x, null si circuit
  const st = Array(G.n).fill(0), long = Array(G.n).fill(0), succ = Array(G.n).fill(-1); let ok = true;
  const rec = x => { st[x] = 1; for (const y of G.adj[x]) { if (st[y] === 0) rec(y); else if (st[y] === 1) { ok = false; continue; }
      if (long[y] + 1 > long[x]) { long[x] = long[y] + 1; succ[x] = y; } } st[x] = 2; };
  for (let s = 0; s < G.n; s++) if (!st[s]) rec(s);
  if (!ok) return null;
  let x = 0; for (let s = 1; s < G.n; s++) if (long[s] > long[x]) x = s;
  const path = [x]; while (succ[x] !== -1) { x = succ[x]; path.push(x); }
  return { long, succ, path };
}
function smallestLevel(G, src) { const M = Array(G.n).fill(false); M[src] = true; let lev = [src], best = null;
  while (lev.length) { const nx = []; for (const x of lev) for (const y of G.adj[x]) if (!M[y]) { M[y] = true; nx.push(y); }
    if (nx.length && (!best || nx.length < best.length)) { best = nx; if (best.length === 1) return best; } lev = nx; }
  return best;
}
function center(G) { const e = range(G.n).map(s => eccOf(G, s)); const r = Math.min(...e); return { ecc: e, r, D: Math.max(...e), c: range(G.n).filter(s => e[s] === r) }; }
function bipartite(G) { const c = Array(G.n).fill(0);
  for (let s = 0; s < G.n; s++) if (!c[s]) { c[s] = 1; const q = [s];
    while (q.length) { const x = q.shift(); for (const y of G.adj[x]) { if (!c[y]) { c[y] = -c[x]; q.push(y); } else if (c[y] === c[x]) return null; } } }
  return c;
}
function fakenews(G, src, truth) { const lim = Math.floor((truth + 1) / 2); const d = distFrom(G, src); return range(G.n).filter(s => d[s] >= lim); }
function within(G, src, k) { const d = distFrom(G, src); const b = bfsFull(G, src); return b.lines[0].filter(x => x !== src && d[x] <= k); }
function shortestPath(G, a, b) { const P = Array(G.n).fill(null); P[a] = -1; const q = [a];
  while (q.length) { const x = q.shift(); for (const y of G.adj[x]) if (P[y] === null) { P[y] = x; if (y === b) { const p = []; let z = b; while (z !== -1) { p.push(z); z = P[z]; } return p.reverse(); } q.push(y); } }
  return [];
}
function inDeg(G) { const d = Array(G.n).fill(0); G.adj.forEach(l => l.forEach(y => d[y]++)); return d; }
function rootedTree(G) { const d = inDeg(G); const roots = range(G.n).filter(x => d[x] === 0);
  if (roots.length !== 1 || d.some((v, x) => x !== roots[0] && v !== 1)) return null;
  const seen = Array(G.n).fill(false); const st = [roots[0]]; seen[roots[0]] = true; let c = 1;
  while (st.length) { const x = st.pop(); for (const y of G.adj[x]) if (!seen[y]) { seen[y] = true; c++; st.push(y); } }
  return c === G.n ? roots[0] : null;
}


function levelSizes(G, s) { const d = distFrom(G, s), m = Math.max(...d), L = Array(m + 1).fill(0); d.forEach(x => { if (x >= 0) L[x]++; }); return L; }
function farthest(G, s) { const d = distFrom(G, s), m = Math.max(...d); return bfsFull(G, s).lines[0].filter(x => d[x] === m); }
function findCircuit(G) { const st = Array(G.n).fill(0), P = Array(G.n).fill(-1); let hit = null;
  const rec = x => { st[x] = 1; for (const y of G.adj[x]) { if (st[y] === 0) { P[y] = x; if (rec(y)) return true; } else if (st[y] === 1) { hit = [x, y]; return true; } } st[x] = 2; return false; };
  for (let s = 0; s < G.n; s++) if (!st[s] && rec(s)) { let [x, y] = hit; const L = []; while (x !== y) { L.push(x); x = P[x]; } L.push(y); return L.reverse(); }
  return [];
}

/* ---------- Union-Find ---------- */
function ufFind(P, x, comp) { let r = x; while (P[r] >= 0) r = P[r]; if (comp) while (x !== r) { const nx = P[x]; P[x] = r; x = nx; } return r; }
function ufUnion(P, x, y, weighted, comp) {
  const rx = ufFind(P, x, comp), ry = ufFind(P, y, comp); if (rx === ry) return false;
  if (!weighted) { P[ry] = rx; return true; }
  if (P[rx] <= P[ry]) { P[rx] += P[ry]; P[ry] = rx; } else { P[ry] += P[rx]; P[rx] = ry; }
  return true;
}
function ufRun(n, edges, weighted, comp) { const P = Array(n).fill(-1); for (const [x, y] of edges) ufUnion(P, x, y, weighted, comp); return P; }
function ufDepth(P) { return Math.max(...P.map((_, x) => { let d = 0; while (P[x] >= 0) { x = P[x]; d++; } return d; })); }
/* vérifie qu'un vecteur « simple » correspond aux composantes cc ; renvoie les indices fautifs */
function ufCheckSimple(P, cc) {
  const n = P.length, bad = new Set();
  P.forEach((v, x) => { if (v < 0 && v !== -1) bad.add(x); });
  for (let x = 0; x < n; x++) { // remontée avec détection de boucle
    const seen = []; let y = x, loop = false;
    while (P[y] >= 0) { if (seen.includes(y)) { loop = true; break; } seen.push(y); y = P[y]; }
    if (loop) { const i = seen.indexOf(y); seen.slice(i).forEach(z => bad.add(z)); continue; }
    if (P[x] >= 0 && cc[P[x]] !== cc[x]) bad.add(x);
  }
  // une seule racine par composante
  const roots = {}; P.forEach((v, x) => { if (v < 0) (roots[cc[x]] = roots[cc[x]] || []).push(x); });
  Object.values(roots).forEach(r => { if (r.length > 1) r.slice(1).forEach(x => bad.add(x)); });
  return [...bad].sort((a, b) => a - b);
}

/* ---------- dessin SVG ---------- */
let SVGID = 0;
const KCOL = { T: 'var(--mauve)', R: 'var(--rose)', A: 'var(--sky)', C: 'var(--amber)', V: 'var(--muted)' };
/* opts : {pos, W, H, ek:{key:type}, col:[classe par sommet], cur, hot:[x,y], label} */
function ekey(G, x, y) { return G.d ? x + '>' + y : Math.min(x, y) + '-' + Math.max(x, y); }
function svgGraph(G, o = {}) {
  const id = 'g' + (++SVGID), ell = !!o.ell, r = ell ? 14 : 15, pos = o.pos || G.pos || circlePos(G.n);
  const xs = pos.map(p => p[0]), ys = pos.map(p => p[1]);
  const minX = Math.min(...xs) - 24, minY = Math.min(...ys) - 24, W = Math.max(...xs) - minX + 24, H = Math.max(...ys) - minY + 24;
  const cols = Object.entries(KCOL);
  let s = `<svg class="gsvg" ${o.ell ? `width="${(W * .82).toFixed(0)}"` : ''} viewBox="${minX.toFixed(0)} ${minY.toFixed(0)} ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="graphe"><defs>`;
  s += `<marker id="${id}m" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker>`;
  cols.forEach(([k, c]) => s += `<marker id="${id}${k}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" style="fill:${c}"/></marker>`);
  s += `</defs>`;
  const done = new Set();
  for (const [x, y] of edgesOf(G)) {
    const k = ekey(G, x, y); if (done.has(k)) continue; done.add(k);
    const [x1, y1] = pos[x], [x2, y2] = pos[y], L = Math.hypot(x2 - x1, y2 - y1) || 1, ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    const rr = ell ? 19 * 13 / Math.sqrt((13 * ux) ** 2 + (19 * uy) ** 2) : r;
    const bend = G.d && G.adj[y].includes(x) ? 16 : (G.lvl && Math.abs(G.lvl[y] - G.lvl[x]) > 1 ? 38 * (Math.abs(G.lvl[y] - G.lvl[x]) - 1) * ((x + y) % 2 ? 1 : -1) : 0), mx = (x1 + x2) / 2 - uy * bend, my = (y1 + y2) / 2 + ux * bend;
    const t = o.ek ? o.ek[k] : null, hot = o.hot && ekey(G, o.hot[0], o.hot[1]) === k;
    const st = t ? `stroke:${KCOL[t]};stroke-width:${t === 'T' ? 3.2 : 2.4}${t !== 'T' ? ';stroke-dasharray:6 4' : ''}` : 'stroke:currentColor;stroke-width:1.6;opacity:.75';
    const d = `M${(x1 + ux * rr).toFixed(1)} ${(y1 + uy * rr).toFixed(1)}Q${mx.toFixed(1)} ${my.toFixed(1)} ${(x2 - ux * (rr + 2)).toFixed(1)} ${(y2 - uy * (rr + 2)).toFixed(1)}`;
    if (hot) s += `<path d="${d}" fill="none" style="stroke:var(--rose);stroke-opacity:.35;stroke-width:11"/>`;
    s += `<path d="${d}" fill="none" style="${st}" ${G.d ? `marker-end="url(#${id}${t || 'm'})"` : ''}/>`;
  }
  for (let i = 0; i < G.n; i++) {
    const [x, y] = pos[i], c = o.col ? o.col[i] : '', cur = o.cur === i;
    s += (ell ? `<ellipse cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" rx="19" ry="13" class="gn"/>` : `<circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${r + (cur ? 3 : 0)}" class="gn ${c}${cur ? ' cur' : ''}"/>`) + `<text x="${x.toFixed(1)}" y="${(y + 5).toFixed(1)}" text-anchor="middle" class="gt ${c}">${o.labels ? o.labels[i] : i}</text>`;
  }
  return s + '</svg>';
}
/* forêt couvrante : kids[x] dans l'ordre de découverte, roots dans l'ordre des arbres */
function svgForest(kids, roots, directed = true) {
  const id = 'f' + (++SVGID), pos = {}; let leaf = 0; const dx = 46, dy = 56;
  const place = (x, d) => { const k = kids[x]; if (!k.length) { pos[x] = [leaf++ * dx, d * dy]; return; } k.forEach(c => place(c, d + 1)); pos[x] = [(pos[k[0]][0] + pos[k[k.length - 1]][0]) / 2, d * dy]; };
  roots.forEach((r, i) => { place(r, 0); leaf += .6; });
  const P = Object.values(pos), W = Math.max(...P.map(p => p[0])) + 40, H = Math.max(...P.map(p => p[1])) + 40;
  let s = `<svg class="gsvg forest" width="${(W * .62).toFixed(0)}" viewBox="-20 -20 ${W.toFixed(0)} ${H.toFixed(0)}" role="img" aria-label="forêt couvrante"><defs><marker id="${id}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6.5" markerHeight="6.5" orient="auto"><path d="M0 0L10 5L0 10z" fill="currentColor"/></marker></defs>`;
  for (const x in pos) for (const y of kids[x]) { const [x1, y1] = pos[x], [x2, y2] = pos[y], L = Math.hypot(x2 - x1, y2 - y1), ux = (x2 - x1) / L, uy = (y2 - y1) / L;
    s += `<line x1="${(x1 + ux * 15).toFixed(1)}" y1="${(y1 + uy * 15).toFixed(1)}" x2="${(x2 - ux * 17).toFixed(1)}" y2="${(y2 - uy * 17).toFixed(1)}" stroke="currentColor" stroke-width="1.8" ${directed ? `marker-end="url(#${id})"` : ''}/>`; }
  for (const x in pos) s += `<circle cx="${pos[x][0]}" cy="${pos[x][1]}" r="15" class="gn"/><text x="${pos[x][0]}" y="${pos[x][1] + 5}" text-anchor="middle" class="gt">${x}</text>`;
  return s + '</svg>';
}

/* ---------- graphes des TD / annales ---------- */
const BANK = {
  G1: { name: 'G1 (TD1, orienté)', G: mkG(9, true, [[0,1],[0,3],[0,4],[0,5],[1,4],[2,3],[3,6],[5,0],[5,2],[5,4],[6,0],[6,5],[7,0],[7,1],[7,8],[8,6]]),
        pos: [[120,150],[120,40],[330,70],[330,230],[225,40],[225,150],[225,260],[20,150],[120,260]] },
  G2: { name: 'G2 (TD1, non orienté)', G: mkG(10, false, [[0,1],[0,3],[0,4],[4,9],[2,5],[2,6],[2,7],[5,7],[5,8],[6,7],[7,8]]),
        pos: [[90,150],[20,60],[260,50],[20,240],[160,70],[250,220],[360,50],[330,140],[360,250],[170,240]] },
  G3: { name: 'G3 (annale promo 2027)', G: mkG(10, false, [[1,3],[1,2],[1,0],[2,3],[2,0],[2,8],[3,6],[3,5],[0,6],[0,8],[6,9],[8,9],[5,4],[5,7],[7,9]]),
        pos: [[58,310],[65,160],[115,245],[200,160],[410,35],[340,143],[207,293],[395,270],[150,387],[295,370]] },
  DAG: { name: 'DAG (annale promo 2027)', G: mkG(9, true, [[7,5],[7,6],[7,8],[5,0],[5,6],[0,2],[0,3],[0,1],[2,3],[2,4],[3,4],[6,1],[8,4]]),
        pos: [[335,95],[475,202],[475,95],[615,45],[755,138],[192,120],[335,202],[50,212],[615,240]] },
  GW: { name: 'Gw (annale promo 2029)', G: mkG(12, true, [[1,10],[1,0],[10,11],[10,3],[3,1],[3,8],[0,11],[0,8],[2,0],[11,2],[8,2],[8,6],[6,11],[6,9],[9,6],[9,7],[9,5],[7,8],[7,5],[5,4],[4,5]]),
        pos: [[151,140],[44,105],[237,160],[80,187],[333,484],[294,391],[292,201],[220,330],[182,237],[324,300],[124,65],[239,88]] },
  GDIAM: { name: 'Gdiam (annale promo 2029)', G: mkG(13, false, [[4,0],[4,1],[4,2],[0,1],[1,2],[1,3],[0,5],[0,7],[5,7],[5,10],[7,10],[7,8],[7,11],[8,10],[8,12],[3,6],[3,9],[6,9]]),
        pos: [[144,116],[240,86],[238,134],[320,110],[181,51],[176,173],[380,160],[129,205],[112,256],[331,198],[194,243],[164,297],[52,292]] },
};
Object.values(BANK).forEach(b => b.G.pos = b.pos);

if (typeof module !== 'undefined') module.exports = { weakComps, ri, shuffle, pick, range, mkG, edgesOf, nbEdges, randConnected, randDigraph, randDAG, randComponents, bfsFull, dfsFull, distFrom, eccOf, components, topo, longest, smallestLevel, center, bipartite, fakenews, within, shortestPath, inDeg, rootedTree, ufFind, ufUnion, ufRun, ufDepth, ufCheckSimple, svgGraph, svgForest, BANK, ekey, forcePos, layoutScore, levelSizes, farthest, findCircuit };
