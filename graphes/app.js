/* =========================================================
   Labo des Graphes — interface
   ========================================================= */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const renderMath = el => { if (typeof renderMathInElement !== 'undefined') renderMathInElement(el, { delimiters: [{ left: '$$', right: '$$', display: true }, { left: '$', right: '$', display: false }], throwOnError: false }); };
const vec = a => '[' + a.join(', ') + ']';

/* ---------- coloration Python ---------- */
const KW = new Set('def return if elif else for while in not and or is None True False class import from raise break continue pass lambda'.split(' '));
const BI = new Set('range len print min max int str bool list append pop reverse insert Queue enqueue dequeue isempty self IndexError Exception remove'.split(' '));
function hlLine(line, st) {
  let out = '', i = 0;
  if (st.doc) { const j = line.indexOf('"""'); if (j < 0) return '<span class="s">' + esc(line) + '</span>'; out += '<span class="s">' + esc(line.slice(0, j + 3)) + '</span>'; i = j + 3; st.doc = false; }
  const re = /("""[^\n]*?(?:"""|$)|"[^"\n]*"|'[^'\n]*')|(#[^\n]*)|(\b\d+\b)|([A-Za-z_]\w*)/g; re.lastIndex = i; let m, last = i, prev = '';
  while ((m = re.exec(line))) {
    out += esc(line.slice(last, m.index)); last = re.lastIndex;
    if (m[1]) { const t = m[1]; if (t.startsWith('"""') && (t.length < 6 || !t.endsWith('"""'))) st.doc = true; out += '<span class="s">' + esc(t) + '</span>'; }
    else if (m[2]) out += '<span class="c">' + esc(m[2]) + '</span>';
    else if (m[3]) out += '<span class="n">' + m[3] + '</span>';
    else { const w = m[4]; out += prev === 'def' || prev === 'class' ? '<span class="f">' + w + '</span>' : KW.has(w) ? '<span class="k">' + w + '</span>' : BI.has(w) ? '<span class="b">' + w + '</span>' : w; prev = w; continue; }
    prev = '';
  }
  return out + esc(line.slice(last));
}
function hlCode(root) {
  (root || document).querySelectorAll('pre.py:not(.done)').forEach(pre => {
    const code = pre.querySelector('code') || pre; const src = code.textContent.replace(/\n$/, '');
    const hl = (pre.dataset.hl || '').split(',').filter(Boolean).map(Number); const st = { doc: false };
    code.innerHTML = src.split('\n').map((l, k) => { const h = hlLine(l, st); return hl.includes(k + 1) ? '<span class="hl">' + (h || ' ') + '</span>' : h; }).join('\n');
    pre.classList.add('done');
  });
}

/* ---------- onglets ---------- */
const PRAC = ['main', 'exos', 'qcm', 'defs']; let lastPrac = 'main', curTab = 'comprendre';
function showTab(t) {
  if (t === 'main' && !PRAC.includes(curTab)) t = lastPrac; const pr = PRAC.includes(t); if (pr) lastPrac = t; curTab = t;
  $$('#tabs button').forEach(b => b.classList.toggle('on', b.dataset.t === (pr ? 'main' : t)));
  $('#pracNav').classList.toggle('on', pr); $$('#pracNav button').forEach(b => b.classList.toggle('on', b.dataset.t === t));
  $$('section.tab').forEach(s => s.classList.toggle('on', s.id === t));
  try { history.replaceState(null, '', '#' + t); } catch (e) { }
  if (t === 'annales') fitSheets();
}
$$('#tabs button,#pracNav button').forEach(b => b.onclick = () => { if (b.closest('#pracNav')) curTab = 'main'; showTab(b.dataset.t); window.scrollTo({ top: 0 }); });
$$('#coursNav button').forEach(b => b.onclick = () => { $$('#coursNav button').forEach(x => x.classList.toggle('on', x === b)); $$('#cours .cpanel').forEach(p => p.classList.toggle('on', p.dataset.c === b.dataset.c)); });

/* =========================================================
   SIMULATEUR
   ========================================================= */
const SIMG = { G1: BANK.G1, G2: BANK.G2, G3: BANK.G3, DAG: BANK.DAG, custom: null };
const S = { g: 'G2', algo: 'bfs', src: 0, snaps: [], i: 0, timer: null };
const CODE = {
  bfs: [['def __bfs(G, s, P):', ''], ['    q = Queue()', 'root'], ['    q.enqueue(s)', 'root'], ['    P[s] = -1', 'root'], ['    while not q.isempty():', ''], ['        x = q.dequeue()', 'deq'], ['        for y in G.adjlists[x]:', 'test set'], ['            if P[y] is None:', 'test set'], ['                P[y] = x', 'set'], ['                q.enqueue(y)', 'set'], ['    # file vide : arbre fini', 'end']],
  dfsD: [['def __dfs(G, x, P, pref, suff, cpt):', ''], ['    cpt += 1', 'pref'], ['    pref[x] = cpt', 'pref'], ['    for y in G.adjlists[x]:', ''], ['        if pref[y] == 0:', 'tree'], ['            P[y] = x', 'tree'], ['            cpt = __dfs(G, y, P, pref, suff, cpt)', 'tree back'], ['        elif suff[y] == 0:     # retour', 'R'], ['        elif pref[x] < pref[y]:  # avant', 'A'], ['        else:                  # croisé', 'C'], ['    cpt += 1', 'suff'], ['    suff[x] = cpt', 'suff'], ['    return cpt', 'suff end']],
  dfsU: [['def __dfs(G, x, P, pref, cpt):', ''], ['    cpt += 1', 'pref'], ['    pref[x] = cpt', 'pref'], ['    for y in G.adjlists[x]:', ''], ['        if pref[y] == 0:', 'tree'], ['            P[y] = x', 'tree'], ['            cpt = __dfs(G, y, P, pref, cpt)', 'tree back'], ['        elif y != P[x] and pref[y] < pref[x]:', 'R par dup'], ['            print(x, "--", y, "retour")', 'R'], ['    return cpt', 'suff end']]
};
const NAMES = { T: 'couvrant', R: 'retour', A: 'avant', C: 'croisé', V: 'déjà marqué' };
const simG = () => SIMG[S.g].G;
function buildSim() {
  const g = simG(), n = g.n, snaps = [];
  const col = Array(n).fill(''), P = Array(n).fill(null), pref = Array(n).fill(0), suff = Array(n).fill(0), ek = {}, ord = [], ds = []; let cpt = 0;
  const snap = (tag, msg, cur = null, e = null) => snaps.push({ col: col.slice(), P: P.slice(), pref: pref.slice(), suff: suff.slice(), ek: { ...ek }, ord: ord.map(l => l.slice()), ds: ds.slice(), tag, msg, cur, e });
  const starts = [S.src, ...range(n)];
  if (S.algo === 'bfs') {
    for (const s of starts) { if (P[s] !== null) continue;
      P[s] = -1; col[s] = 'seen'; ds.push(s); ord.push([]); snap('root', `Nouvel arbre : racine ${s}. P[${s}] = -1, on l'enfile.`, s);
      while (ds.length) { const x = ds.shift(); ord[ord.length - 1].push(x); snap('deq', `On défile ${x}.`, x);
        for (const y of g.adj[x]) { const k = ekey(g, x, y);
          if (P[y] === null) { P[y] = x; col[y] = 'seen'; ds.push(y); ek[k] = 'T'; snap('set', `${y} jamais vu : P[${y}] = ${x}, on enfile ${y}.`, x, [x, y]); }
          else { if (!ek[k]) ek[k] = 'V'; snap('test', `${y} déjà marqué : on ne fait rien.`, x, [x, y]); } }
        col[x] = 'done'; }
      snap('end', `File vide : l'arbre de racine ${s} est fini.`); }
  } else {
    const rec = x => { cpt++; pref[x] = cpt; col[x] = 'seen'; ds.push(x); ord[ord.length - 1].push(x); snap('pref', `On entre dans ${x} : pref[${x}] = ${cpt}.`, x);
      for (const y of g.adj[x]) { const k = ekey(g, x, y);
        if (pref[y] === 0) { P[y] = x; ek[k] = 'T'; snap('tree', `${x} ${g.d ? '→' : '–'} ${y} : ${y} jamais vu, arc couvrant, on descend.`, x, [x, y]); rec(y); snap('back', `Retour dans ${x}.`, x); }
        else if (g.d) { const t = suff[y] === 0 ? 'R' : (pref[x] < pref[y] ? 'A' : 'C'); ek[k] = t;
          snap(t, `${x} → ${y} : ` + { R: `${y} est en cours (suff = 0) : arc retour, il y a un circuit.`, A: `${y} est fini et pref[${x}] < pref[${y}] : arc avant.`, C: `${y} est fini et pref[${y}] < pref[${x}] : arc croisé.` }[t], x, [x, y]); }
        else if (y === P[x]) snap('par', `${y} est le père de ${x} : arête déjà dans la forêt.`, x, [x, y]);
        else if (pref[y] < pref[x]) { ek[k] = 'R'; snap('R', `${x} – ${y} : ${y} déjà vu, c'est un ancêtre : arête retour.`, x, [x, y]); }
        else snap('dup', `${x} – ${y} : déjà notée comme retour depuis ${y}.`, x, [x, y]); }
      cpt++; suff[x] = cpt; col[x] = 'done'; ds.pop(); snap('suff', `${x} terminé : suff[${x}] = ${cpt}.`, x); };
    for (const s of starts) if (!pref[s]) { P[s] = -1; ord.push([]); rec(s); }
  }
  snap('end', 'Parcours terminé. Le vecteur P est la forêt couvrante.');
  S.snaps = snaps; S.i = 0; $('#simBar').max = snaps.length - 1;
}
function drawSim() {
  const g = simG(), s = S.snaps[S.i], n = g.n;
  $('#simSvg').innerHTML = svgGraph(g, { ek: s.ek, col: s.col, cur: s.cur, hot: s.e });
  $('#simMsg').textContent = s.msg; $('#simBar').value = S.i; $('#simCnt').textContent = `${S.i + 1}/${S.snaps.length}`;
  $('#simStT').textContent = S.algo === 'bfs' ? 'File (tête à gauche)' : 'Pile d\'appels (sommet courant à droite)';
  $('#simSt').innerHTML = s.ds.length ? s.ds.map(v => `<span class="chip">${v}</span>`).join('') : '<span class="chip e">vide</span>';
  $('#simOrd').innerHTML = s.ord.length ? s.ord.map(l => l.join(' ')).join('<br>') : '—';
  const rows = [['P', i => s.P[i] === null ? '·' : s.P[i]]];
  if (S.algo === 'dfs') { rows.push(['pref', i => s.pref[i] || '·']); if (g.d) rows.push(['suff', i => s.suff[i] || '·']); }
  $('#simVec').innerHTML = '<tr><th></th>' + range(n).map(i => `<th>${i}</th>`).join('') + '</tr>' + rows.map(([h, f]) => `<tr><th>${h}</th>${range(n).map(i => `<td class="${s.cur === i ? 'cur' : ''}">${f(i)}</td>`).join('')}</tr>`).join('');
  const ck = S.algo === 'bfs' ? 'bfs' : (g.d ? 'dfsD' : 'dfsU');
  $('#simCode').innerHTML = CODE[ck].map(([l, t]) => `<div class="${t.split(' ').includes(s.tag) ? 'on' : ''}">${esc(l) || ' '}</div>`).join('');
  const kinds = S.algo === 'bfs' ? ['T', 'V'] : (g.d ? ['T', 'R', 'A', 'C'] : ['T', 'R']);
  $('#simLeg').innerHTML = `<span><b style="background:var(--rose)"></b>rencontré</span><span><b style="background:var(--mauve)"></b>traité</span>` + kinds.map(k => `<span><i style="border-color:${KCOL[k]};${k === 'T' ? '' : 'border-top-style:dashed'}"></i>${NAMES[k]}</span>`).join('');
}
function simReset() { simStop(); const n = simG().n; if (S.src >= n) S.src = 0;
  $('#simS').innerHTML = range(n).map(i => `<option value="${i}" ${i === S.src ? 'selected' : ''}>${i}</option>`).join('');
  $$('#simA button').forEach(b => b.classList.toggle('on', b.dataset.a === S.algo));
  buildSim(); drawSim(); }
function simGo(i) { S.i = Math.max(0, Math.min(S.snaps.length - 1, i)); drawSim(); }
function simStop() { clearInterval(S.timer); S.timer = null; $('#simRun').textContent = '▶ Lecture'; }
function simOptions() { $('#simG').innerHTML = Object.entries(SIMG).filter(([, v]) => v).map(([k, v]) => `<option value="${k}" ${k === S.g ? 'selected' : ''}>${v.name}</option>`).join('') + '<option value="rand">🎲 Graphe aléatoire</option>'; }
function simInit() {
  simOptions();
  $('#simG').onchange = e => { let v = e.target.value; if (v === 'rand') { const d = Math.random() < .5; SIMG.custom = { name: 'Aléatoire', G: d ? randDigraph(8, 12) : randConnected(9, 3) }; v = 'custom'; } S.g = v; simOptions(); simReset(); };
  $$('#simA button').forEach(b => b.onclick = () => { S.algo = b.dataset.a; simReset(); });
  $('#simS').onchange = e => { S.src = +e.target.value; simReset(); };
  $('#simRun').onclick = () => { if (S.timer) return simStop(); if (S.i >= S.snaps.length - 1) S.i = 0; $('#simRun').textContent = '⏸ Pause';
    S.timer = setInterval(() => { if (S.i >= S.snaps.length - 1) return simStop(); simGo(S.i + 1); }, 900); };
  $('#simNext').onclick = () => { simStop(); simGo(S.i + 1); }; $('#simPrev').onclick = () => { simStop(); simGo(S.i - 1); }; $('#simFirst').onclick = () => { simStop(); simGo(0); };
  $('#simBar').oninput = e => { simStop(); simGo(+e.target.value); };
  document.addEventListener('keydown', e => { if (curTab !== 'comprendre' || e.target.closest('input,select,textarea')) return; if (e.key === 'ArrowRight') { simStop(); simGo(S.i + 1); } if (e.key === 'ArrowLeft') { simStop(); simGo(S.i - 1); } });
  simReset();
}

/* =========================================================
   À LA MAIN
   ========================================================= */
const HM = { algo: 'bfs', d: false, G: null, src: 0, res: null };
function hmNew() {
  const d = HM.d; HM.G = d ? randDigraph(ri(7, 9), ri(10, 13)) : (Math.random() < .4 ? randComponents(ri(8, 10), 2) : randConnected(ri(8, 10), ri(2, 4)));
  if (!HM.G.pos) HM.G.pos = undefined;
  HM.src = Math.random() < .6 ? 0 : ri(1, HM.G.n - 1);
  HM.res = HM.algo === 'bfs' ? bfsFull(HM.G, HM.src) : dfsFull(HM.G, HM.src);
  const n = HM.G.n;
  $('#hmSvg').innerHTML = svgGraph(HM.G);
  $('#hmQ').innerHTML = `Parcours ${HM.algo === 'bfs' ? 'largeur' : 'profondeur'} complet depuis le sommet ${HM.src}, sommets en ordre croissant.`;
  $('#hmOrd').value = ''; $('#hmOrd').className = 'inp wide mono';
  $('#hmP').innerHTML = '<tr><th></th>' + range(n).map(i => `<th>${i}</th>`).join('') + '</tr><tr><th>P</th>' + range(n).map(i => `<td><input data-i="${i}" inputmode="numeric" aria-label="P[${i}]"></td>`).join('') + '</tr>';
  const arcs = HM.res.arcs ? HM.res.arcs.filter(a => a.t !== 'T') : [];
  $('#hmArcBox').innerHTML = HM.algo === 'dfs' && HM.d && arcs.length ? `<h4>Type des autres arcs</h4><div class="arcsel">${arcs.map((a, k) => `<label>${a.x}→${a.y}<select data-k="${k}"><option value="">?</option><option value="R">retour</option><option value="A">avant</option><option value="C">croisé</option></select></label>`).join('')}</div>`
    : HM.algo === 'dfs' && !HM.d ? '<p class="muted">Non orienté : toutes les arêtes hors forêt sont des arêtes retour.</p>' : '';
  $('#hmFb').innerHTML = ''; $('#hmCorr').innerHTML = '';
}
function hmCheck() {
  const r = HM.res; let ok = 0, tot = 0;
  const got = $('#hmOrd').value.split('/').map(t => t.trim().split(/[\s,;]+/).filter(Boolean).map(Number)).filter(l => l.length);
  const ordOk = JSON.stringify(got) === JSON.stringify(r.lines); $('#hmOrd').className = 'inp wide mono ' + (ordOk ? 'ok' : 'bad');
  $$('#hmP input').forEach(inp => { const i = +inp.dataset.i, v = inp.value.trim(); tot++; const good = v !== '' && +v === r.P[i]; if (good) ok++; inp.className = good ? 'ok' : 'bad'; });
  let arcOk = true; $$('#hmArcBox select').forEach(s => { const a = r.arcs.filter(a => a.t !== 'T')[+s.dataset.k]; const g = s.value === a.t; s.className = g ? 'ok' : 'bad'; if (!g) arcOk = false; });
  const all = ordOk && ok === tot && arcOk;
  $('#hmFb').innerHTML = `<p class="fb ${all ? 'ok' : 'no'}">${all ? 'Tout est juste ✔' : `Ordre : ${ordOk ? 'juste' : 'faux'} · Vecteur P : ${ok}/${tot}${$$('#hmArcBox select').length ? ' · Arcs : ' + (arcOk ? 'justes' : 'à revoir') : ''}`}</p>`;
}
function hmSol() {
  const r = HM.res, n = HM.G.n, dfs = HM.algo === 'dfs';
  let h = `<h4>Correction</h4><div class="grid2"><div><p><b>Listes triées :</b></p><div class="mono" style="font-size:.9rem">${HM.G.adj.map((l, x) => `${x} : ${vec(l)}`).join('<br>')}</div>
  <p style="margin-top:.8rem"><b>Ordre :</b> <span class="mono">${r.lines.map(l => l.join(' ')).join(' / ')}</span></p>
  <div class="scroll"><table class="vt"><tr><th></th>${range(n).map(i => `<th>${i}</th>`).join('')}</tr><tr><th>P</th>${r.P.map(v => `<td>${v}</td>`).join('')}</tr>${dfs ? `<tr><th>pref</th>${r.pref.map(v => `<td>${v}</td>`).join('')}</tr>${HM.d ? `<tr><th>suff</th>${r.suff.map(v => `<td>${v}</td>`).join('')}</tr>` : ''}` : ''}</table></div>`;
  if (dfs) { const o = r.arcs.filter(a => a.t !== 'T'); const by = t => o.filter(a => a.t === t).map(a => `${a.x}${HM.d ? '→' : '–'}${a.y}`).join(', ') || 'aucun';
    h += HM.d ? `<ul class="lines"><li><b style="color:var(--rose)">Retour :</b> ${by('R')}</li><li><b style="color:var(--sky)">Avant :</b> ${by('A')}</li><li><b style="color:var(--amber)">Croisés :</b> ${by('C')}</li></ul>` : `<p><b style="color:var(--rose)">Arêtes retour :</b> ${by('R')}</p>`; }
  h += `</div><div><p><b>Forêt couvrante</b></p><div class="gbox">${svgForest(r.kids, r.roots, HM.G.d)}</div></div></div>`;
  $('#hmCorr').innerHTML = h;
}
function hmInit() {
  $$('#hmA button').forEach(b => b.onclick = () => { HM.algo = b.dataset.a; $$('#hmA button').forEach(x => x.classList.toggle('on', x === b)); hmNew(); });
  $$('#hmD button').forEach(b => b.onclick = () => { HM.d = b.dataset.d === '1'; $$('#hmD button').forEach(x => x.classList.toggle('on', x === b)); hmNew(); });
  $('#hmNew').onclick = hmNew; $('#hmCheck').onclick = hmCheck; $('#hmSol').onclick = hmSol;
  $('#hmSim').onclick = () => { SIMG.custom = { name: 'Graphe de « À la main »', G: HM.G }; S.g = 'custom'; S.algo = HM.algo; S.src = HM.src; simOptions(); simReset(); showTab('comprendre'); window.scrollTo({ top: $('#simG').getBoundingClientRect().top + scrollY - 80 }); };
  hmNew();
}

/* =========================================================
   EXERCICES (annales + TD)
   ========================================================= */
const CORR = (t, body) => `<details class="corr"><summary>${t || 'Voir la correction'}</summary>${body}</details>`;
const EX = [
{ g: 'Annale 2027', t: 'Connectivity (Union-Find)', p: '5 points', en: `
<p>$G$ non orienté, sommets 0 à 9. <code>trouver</code> (avec compression) et <code>réunir</code> (union pondérée), appliqués aux arêtes de $G$, donnent :</p>
<div class="scroll"><table class="vt"><tr><th></th>${range(10).map(i => `<th>${i}</th>`).join('')}</tr><tr><th>P</th>${[5, 6, 7, 9, 5, -3, 7, -4, 9, -3].map(v => `<td>${v}</td>`).join('')}</tr></table></div>
<ol class="qs"><li>Donner la matrice d'adjacence de $G^*$, fermeture transitive de $G$.</li><li>Avec les versions <b>non optimisées</b>, quels vecteurs peuvent être obtenus ? (exemples du même type que la feuille réponse)</li><li>À partir de P, on ajoute l'arête $\\{1,3\\}$ (pondérée + compression). Nouveau P ?</li></ol>
<div class="scroll"><table class="vt">${[['V1', [4, 7, 7, 9, -1, 0, 1, -1, 3, -1]], ['V2', [5, 6, 7, 9, 5, -3, 7, -4, 9, -3]], ['V3', [4, 7, 6, -1, 5, -1, 2, -1, 3, 3]], ['V4', [5, 7, 7, 8, 5, -1, 7, -1, -1, 0]]].map(([n, v]) => `<tr><th>${n}</th>${v.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></div>`,
co: () => { const cc = [5, 7, 7, 9, 5, 5, 7, 7, 9, 9]; return `<ul class="lines"><li>Racine 5 (taille 3) : $\\{0,4,5\\}$ ; racine 7 (taille 4) : $\\{1,2,6,7\\}$ car $1\\to6\\to7$ ; racine 9 (taille 3) : $\\{3,8,9\\}$.</li></ul>
<h4>1. Un bloc de 1 par composante</h4>${closureTable(cc)}
<h4>2. Vecteurs</h4><ul class="lines"><li>V1 : <b>valide</b> (chaque arbre = une composante, racines à -1).</li><li>V2 : impossible : sans union pondérée, les racines valent -1 (pas de taille).</li><li>V3 : impossible : <code>P[2] = 6</code> et <code>P[6] = 2</code> forment une boucle.</li><li>V4 : impossible : <code>P[9] = 0</code> met 9 dans la composante de 0.</li></ul>
<h4>3. Ajout de {1, 3}</h4><ul class="lines"><li><code>trouver(1)</code> : $1\\to6\\to7$, compression : <code>P[1] = 7</code>.</li><li><code>trouver(3)</code> : $3\\to9$.</li><li>Taille 4 contre 3 : 9 passe sous 7, <code>P[9] = 7</code>, <code>P[7] = -7</code>.</li></ul>
<div class="scroll"><table class="vt"><tr><th>P</th>${[5, 7, 7, 9, 5, -3, 7, -7, 9, 7].map((v, i) => `<td class="${[1, 7, 9].includes(i) ? 'cur' : ''}">${v}</td>`).join('')}</tr></table></div>`; } },
{ g: 'Annale 2027', t: 'Longest Path', p: '10 points', en: () => `
<p>On cherche le plus long chemin dans un graphe orienté acyclique. Dans G2 ci-dessous, c'est $7\\to5\\to0\\to2\\to3\\to4$, de longueur 5.</p>
<div class="gbox sm">${svgGraph(BANK.DAG.G)}</div>
<ol class="qs"><li>(a) Forêt couvrante du DFS complet de G2 (ordre croissant), avec les autres arcs qualifiés.<br>(b) Remplir <code>long</code> : <code>long[s]</code> = longueur du plus long chemin depuis $s$.</li><li>Écrire <code>longest_path(G)</code>, obligatoirement avec un DFS : <code>None</code> si $G$ a un circuit, sinon la liste des sommets d'un plus long chemin.</li></ol>`,
co: () => { const r = dfsFull(BANK.DAG.G, 0), L = longest(BANK.DAG.G); return `<div class="grid2"><div><h4>1(a) Forêt</h4><div class="gbox">${svgForest(r.kids, r.roots)}</div></div><div>
<ul class="lines"><li><b style="color:var(--sky)">Avant :</b> 2→4, 0→3</li><li><b style="color:var(--amber)">Croisés :</b> 5→0, 6→1, 7→5, 7→6, 8→4</li><li><b style="color:var(--rose)">Retour :</b> aucun ⇒ pas de circuit</li></ul>
${vtable([['pref', r.pref], ['suff', r.suff], ['long', L.long]])}
<p>À la sortie de $x$, tous ses successeurs sont finis : $long(x)=\\max_{x\\to y}(long(y)+1)$.</p></div></div>
<h4>2. Code (P1 + P5)</h4>
<pre class="py"><code>def __longest(G, x, state, long, succ):
    """DFS depuis x : remplit long et succ.
    state : 0 non vu, 1 en cours, 2 fini. False si circuit."""
    state[x] = 1
    for y in G.adjlists[x]:
        if state[y] == 0:
            if not __longest(G, y, state, long, succ):
                return False
        elif state[y] == 1:          # arc retour : circuit
            return False
        if long[y] + 1 &gt; long[x]:     # y est fini ici
            long[x] = long[y] + 1
            succ[x] = y
    state[x] = 2
    return True

def longest_path(G):
    n = G.order
    state, long, succ = [0] * n, [0] * n, [-1] * n
    for s in range(n):
        if state[s] == 0:
            if not __longest(G, s, state, long, succ):
                return None
    x = 0
    for s in range(1, n):
        if long[s] &gt; long[x]:
            x = s
    path = [x]
    while succ[x] != -1:
        x = succ[x]
        path.append(x)
    return path</code></pre>
<div class="trap"><b>Optimisation :</b> un seul DFS, $\\mathcal{O}(n+m)$. Relancer un DFS depuis chaque sommet coûterait $\\mathcal{O}(n(n+m))$ : un sommet fini a déjà son <code>long</code>.</div>`; } },
{ g: 'Annale 2027', t: 'Smallest Level', p: '5 points', en: () => `
<p>$G$ non orienté connexe. On cherche le plus petit ensemble de sommets à une même distance $&gt;0$ de <code>src</code> (en cas d'égalité : le niveau le plus proche).</p>
<div class="gbox sm">${svgGraph(BANK.G3.G)}</div>
<p>Écrire <code>smallest_level(G, src)</code>. Sur G3 :</p><pre class="py"><code>${range(10).map(s => `${s} => ${vec(smallestLevel(BANK.G3.G, s))}`).join('\n')}</code></pre>`,
co: `<ul class="lines"><li>BFS <b>niveau par niveau</b> : on construit le niveau suivant à partir du niveau courant.</li><li>On garde le plus petit niveau non vide, avec <code>&lt;</code> strict.</li></ul>
<pre class="py"><code>def smallest_level(G, src):
    M = [False] * G.order
    M[src] = True
    level = [src]
    best = None
    while level:
        nxt = []
        for x in level:
            for y in G.adjlists[x]:
                if not M[y]:
                    M[y] = True
                    nxt.append(y)
        if nxt and (best is None or len(nxt) &lt; len(best)):
            best = nxt
            if len(best) == 1:     # impossible de faire mieux
                return best
        level = nxt
    return best</code></pre>
<div class="trap"><b>Optimisation :</b> un niveau de taille 1 est forcément le minimum : on s'arrête tout de suite.</div>` },
{ g: 'Annale 2026', t: 'Warshall : ajouter une arête', p: 'extrait ex. 1', en: `<p>$G$ non orienté a trois composantes : $\\{0,2,5,6\\}$, $\\{1,3,7,8\\}$, $\\{4,9\\}$. On ajoute $\\{5,1\\}$. Combien d'arêtes apparaissent dans la nouvelle fermeture $G^*_2$ ?</p>`,
co: `<p>5 et 1 sont dans deux composantes de taille 4 : chaque sommet de l'une est relié à chaque sommet de l'autre ⇒ $4\\times4=16$.</p>` },
{ g: 'Annale 2026', t: 'Influencers', p: '5 points', en: () => `<p>$G$ non orienté connexe. Les influenceurs sont les sommets d'excentricité minimale : le <b>centre</b>. Écrire <code>influencers(G)</code>, avec une fonction auxiliaire qui arrête le BFS dès que l'excentricité dépasse le meilleur résultat connu.</p><p>Sur G3 : $ecc = ${vec(center(BANK.G3.G).ecc)}$ donc <code>influencers(G3) = ${vec(center(BANK.G3.G).c)}</code>.</p>`,
co: `<pre class="py"><code>def __eccentricity(G, s, excMin):
    """min(ecc(s), excMin + 1) : BFS coupé dès qu'on dépasse excMin"""
    dist = [-1] * G.order
    dist[s] = 0
    q = Queue()
    q.enqueue(s)
    while not q.isempty():
        x = q.dequeue()
        if dist[x] &gt; excMin:
            return excMin + 1
        for y in G.adjlists[x]:
            if dist[y] == -1:
                dist[y] = dist[x] + 1
                q.enqueue(y)
    return dist[x]                 # dernier défilé = le plus loin

def influencers(G):
    excMin = __eccentricity(G, 0, G.order)
    L = [0]
    for s in range(1, G.order):
        exc = __eccentricity(G, s, excMin)
        if exc &lt; excMin:
            L = [s]
            excMin = exc
        elif exc == excMin:
            L.append(s)
    return L</code></pre>
<div class="trap"><b>Coquilles du corrigé officiel :</b> <code>return mini + 1</code> → <code>excMin + 1</code> ; et <code>__excentricity(G, 0)</code> est appelée sans borne.</div>` },
{ g: 'Annale 2026', t: 'I want to be tree', p: '8 points', en: `<ol class="qs"><li>Écrire <code>in_degrees(G)</code> : demi-degrés intérieurs du graphe orienté $G$.</li><li>Quels types d'arcs rencontre-t-on lors du DFS depuis $r$ si $G$ est une arborescence de racine $r$ ?</li><li>Écrire <code>rooted_tree(G)</code> : $r$ si $G$ est une arborescence de racine $r$, <code>None</code> sinon.</li></ol>`,
co: `<p><b>1.</b> Une double boucle : <code>Din[y] += 1</code> pour chaque arc. <b>2.</b> Uniquement des arcs <b>couvrants</b>.</p>
<pre class="py"><code>def in_degrees(G):
    Din = [0] * G.order
    for x in range(G.order):
        for y in G.adjlists[x]:
            Din[y] += 1
    return Din

def __nb_vertices(G, x):
    """nombre de sommets atteints depuis x (d- = 1 : pas besoin de marquer)"""
    nb = 1
    for y in G.adjlists[x]:
        nb += __nb_vertices(G, y)
    return nb

def rooted_tree(G):
    Din = in_degrees(G)
    root = None
    for s in range(G.order):
        if Din[s] == 0:
            if root is not None:       # deux racines
                return None
            root = s
        elif Din[s] != 1:              # d- &gt; 1
            return None
    if root is None:                   # pas de racine
        return None
    if __nb_vertices(G, root) == G.order:
        return root
    return None</code></pre>
<div class="trap"><b>Coquille du corrigé officiel :</b> <code>if Din[r] == 0</code> dans la boucle sur <code>s</code> → <code>Din[s]</code>.</div>` },
{ g: 'TD2', t: '3.1 Connect me', p: 'composantes', en: `<p>Écrire <code>components(G)</code> : le nombre de composantes connexes d'un graphe non orienté, et pour chaque sommet le numéro de sa composante (à partir de 1).</p>`,
co: `<p>P1 + P3 : un DFS depuis chaque sommet non vu = une composante. Le vecteur <code>cc</code> sert de marquage.</p><pre class="py"><code>def __comp(G, x, cc, no):
    cc[x] = no
    for y in G.adjlists[x]:
        if cc[y] == 0:
            __comp(G, y, cc, no)

def components(G):
    cc = [0] * G.order
    no = 0
    for s in range(G.order):
        if cc[s] == 0:
            no += 1
            __comp(G, s, cc, no)
    return (no, cc)</code></pre>` },
{ g: 'TD2', t: '3.2 That\'s the way', p: 'chemins', en: `<p>Écrire deux fonctions qui cherchent un chemin (une chaîne) entre deux sommets différents : une avec un BFS, une avec un DFS. Elles renvoient la liste des sommets (vide si aucun chemin).</p>`,
co: `<ul class="lines"><li>BFS : le chemin trouvé est le <b>plus court</b>.</li><li>DFS : un chemin quelconque, souvent plus long. Les deux s'arrêtent dès qu'on atteint <code>dst</code>.</li></ul><pre class="py"><code>def __build_path(P, dst):
    path = []
    while dst != -1:
        path.append(dst)
        dst = P[dst]
    path.reverse()
    return path

def path_bfs(G, src, dst):
    P = [None] * G.order
    P[src] = -1
    q = Queue()
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        for y in G.adjlists[x]:
            if P[y] is None:
                P[y] = x
                if y == dst:               # sortie anticipée
                    return __build_path(P, dst)
                q.enqueue(y)
    return []

def __path_dfs(G, x, dst, P):
    """DFS depuis x ; True dès que dst est atteint"""
    for y in G.adjlists[x]:
        if P[y] is None:
            P[y] = x
            if y == dst or __path_dfs(G, y, dst, P):
                return True
    return False

def path_dfs(G, src, dst):
    P = [None] * G.order
    P[src] = -1
    if __path_dfs(G, src, dst, P):
        return __build_path(P, dst)
    return []</code></pre>` },
{ g: 'TD2', t: '3.3 Fake news', p: 'social network', en: `<p>Une information d'indice de fiabilité <code>truth &gt; 2</code> est publiée par <code>src</code>. Chaque transmission lui fait perdre 1 point ; on ne garde que la première reçue. C'est une fake news si elle a perdu 50 % ou plus. Écrire <code>fakenews(G, src, truth)</code> ($G$ non orienté connexe).</p>`,
co: () => `<ul class="lines"><li>Première réception = plus court chemin ⇒ perte = distance ⇒ fake si $2\\,d \\ge truth$.</li><li>On ne développe pas au-delà de <code>limit = (truth + 1) // 2</code> : les sommets non atteints sont la réponse (graphe connexe).</li></ul>
<pre class="py"><code>def fakenews(G, src, truth):
    limit = (truth + 1) // 2
    dist = [-1] * G.order
    dist[src] = 0
    q = Queue()
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        if dist[x] + 1 &lt; limit:
            for y in G.adjlists[x]:
                if dist[y] == -1:
                    dist[y] = dist[x] + 1
                    q.enqueue(y)
    L = []
    for s in range(G.order):
        if dist[s] == -1:
            L.append(s)
    return L</code></pre><p>Sur G3 depuis 0 : truth = 4 → <code>${vec(fakenews(BANK.G3.G, 0, 4))}</code>, truth = 5 → <code>${vec(fakenews(BANK.G3.G, 0, 5))}</code>.</p>` },
{ g: 'TD2', t: '3.4 Colors', p: 'deux-coloration', en: `<p>$\\chi(G)$ = nombre minimal de couleurs pour que deux sommets adjacents soient de couleurs différentes. Écrire <code>two_coloring(G)</code> qui vérifie si $\\chi(G)=2$.</p>`,
co: `<ul class="lines"><li>$\\chi(G)=\\min\\{k \\mid \\exists c:S\\to\\{1..k\\},\\ \\forall\\{x,y\\}\\in A,\\ c(x)\\ne c(y)\\}$.</li><li>BFS en alternant <code>-1</code> / <code>1</code> : un voisin de même couleur ⇒ cycle impair ⇒ non.</li></ul>
<pre class="py"><code>def _two_coloringBFS(G, src, vect):
    """colorie la composante de src en alternant ; False si conflit"""
    q = Queue()
    vect[src] = -1
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        for y in G.adjlists[x]:
            if vect[y] == 0:
                vect[y] = -1 * vect[x]
                q.enqueue(y)
            elif vect[y] == vect[x]:
                return False
    return True

def two_coloring(G):
    vect = [0] * G.order
    for elt in range(G.order):
        if vect[elt] == 0:
            if _two_coloringBFS(G, elt, vect) == False:
                return False
    return True</code></pre>` },
{ g: 'TD2', t: '3.6 Tri topologique', p: 'compilation', en: `<p>Écrire la fonction qui renvoie un tri topologique d'un graphe orienté sous forme de liste, et déclenche une exception s'il n'en existe pas.</p>`,
co: `<ul class="lines"><li>Existe ⇔ pas de circuit.</li><li>Arc $u\\to v$ ⇒ $suff(v)&lt;suff(u)$ : on ajoute chaque sommet à sa sortie, puis on inverse.</li></ul><pre class="py"><code>def __topo(G, x, state, L):
    state[x] = 1                   # en cours
    for y in G.adjlists[x]:
        if state[y] == 0:
            __topo(G, y, state, L)
        elif state[y] == 1:
            raise Exception("not a DAG")
    state[x] = 2                   # fini
    L.append(x)

def topological_sort(G):
    state = [0] * G.order
    L = []
    for s in range(G.order):
        if state[s] == 0:
            __topo(G, s, state, L)
    L.reverse()
    return L</code></pre>` },
{ g: 'Bonus', t: 'Is it a tree?', p: 'non orienté', en: `<p>Écrire <code>is_tree(G)</code> pour $G$ non orienté. Quelle méthode est la plus rapide ?</p>`,
co: `<p>Arbre ⇔ connexe et $m=n-1$. On compte $m$ d'abord (sans parcours) ; si ça ne colle pas, c'est fini.</p><pre class="py"><code>def __count(G, x, M):
    """nombre de sommets atteints depuis x"""
    M[x] = True
    nb = 1
    for y in G.adjlists[x]:
        if not M[y]:
            nb += __count(G, y, M)
    return nb

def is_tree(G):
    m2 = 0
    for x in range(G.order):
        m2 += len(G.adjlists[x])        # = 2m
    if m2 != 2 * (G.order - 1):
        return False
    return __count(G, 0, [False] * G.order) == G.order</code></pre>` },
{ g: 'Bonus', t: 'Cycle en direct', p: 'Union-Find', en: `<p>Des arêtes arrivent une par une dans <code>edges</code>, sur $n$ sommets. Écrire <code>first_cycle(n, edges)</code> : l'indice de la première arête qui crée un cycle, ou <code>-1</code>.</p>`,
co: `<pre class="py"><code>def first_cycle(n, edges):
    P = [-1] * n
    for i in range(len(edges)):
        (x, y) = edges[i]
        rx = find_comp(x, P)
        ry = find_comp(y, P)
        if rx == ry:                   # déjà reliés
            return i
        if P[rx] &lt;= P[ry]:
            P[rx] += P[ry]
            P[ry] = rx
        else:
            P[ry] += P[rx]
            P[rx] = ry
    return -1</code></pre>` },
];
function vtable(rows, head = true) { const n = rows[0][1].length; return `<div class="scroll"><table class="vt">${head ? '<tr><th></th>' + range(n).map(i => `<th>${i}</th>`).join('') + '</tr>' : ''}${rows.map(([h, v, bad]) => `<tr><th>${h}</th>${v.map((x, i) => `<td class="${bad && bad.includes(i) ? 'bad' : ''}">${x}</td>`).join('')}</tr>`).join('')}</table></div>`; }
function closureTable(cc) { const n = cc.length; return `<div class="scroll"><table class="vt"><tr><th></th>${range(n).map(i => `<th>${i}</th>`).join('')}</tr>${range(n).map(i => `<tr><th>${i}</th>${range(n).map(j => `<td>${cc[i] === cc[j] ? '1' : ''}</td>`).join('')}</tr>`).join('')}</table></div>`; }
let exGrp = 'Annale 2027';
function renderEx() {
  const groups = [...new Set(EX.map(e => e.g))];
  $('#exNav').innerHTML = groups.map(g => `<button class="${g === exGrp ? 'on' : ''}">${g}</button>`).join('');
  $$('#exNav button').forEach(b => b.onclick = () => { exGrp = b.textContent; renderEx(); });
  const f = v => typeof v === 'function' ? v() : v;
  $('#exBox').innerHTML = EX.filter(e => e.g === exGrp).map(e => `<div class="card"><div class="ex-title"><h3>${e.t}</h3><span class="pts">${e.p}</span></div>${f(e.en)}${CORR('', f(e.co))}</div>`).join('');
  hlCode($('#exBox')); renderMath($('#exBox'));
}

/* =========================================================
   QCM
   ========================================================= */
const QCM = [
['Complexité d\'un BFS complet en listes d\'adjacence ?', ['$\\mathcal{O}(n^2)$', '$\\mathcal{O}(n+m)$', '$\\mathcal{O}(n\\,m)$', '$\\mathcal{O}(m\\log n)$'], 1, 'Chaque sommet est enfilé une fois, chaque liste parcourue une fois.'],
['Et en matrice d\'adjacence ?', ['$\\mathcal{O}(n+m)$', '$\\mathcal{O}(n^2)$', '$\\mathcal{O}(n^3)$', '$\\mathcal{O}(m)$'], 1, 'Pour chaque sommet on teste ses $n$ colonnes.'],
['DFS orienté : on voit $x\\to y$ avec $pref(y)&gt;0$ et $suff(y)=0$. C\'est un arc…', ['couvrant', 'avant', 'retour', 'croisé'], 2, '$y$ est en cours : c\'est un ancêtre de $x$, donc il y a un circuit.'],
['DFS orienté : $y$ est fini et $pref(x)&lt;pref(y)$. L\'arc $x\\to y$ est…', ['avant', 'retour', 'croisé', 'couvrant'], 0, '$y$ a été découvert après $x$ et est fini : c\'est un descendant atteint par un autre chemin.'],
['Pourquoi marquer un sommet quand on l\'enfile, et pas quand on le défile ?', ['Pour qu\'il n\'entre qu\'une fois dans la file', 'Pour avoir l\'ordre suffixe', 'Pour trouver les arcs croisés', 'Ça ne change rien'], 0, 'Sinon un sommet peut être enfilé par plusieurs voisins avant d\'être traité.'],
['Quels types d\'arêtes donne un DFS dans un graphe non orienté ?', ['couvrantes, avant, croisées', 'couvrantes et retour', 'les 4 types', 'couvrantes seulement'], 1, 'Une arête « croisée » aurait été suivie depuis l\'autre extrémité.'],
['Arc $u\\to v$ dans un graphe sans circuit, après un DFS complet :', ['$suff(u)&lt;suff(v)$', '$suff(v)&lt;suff(u)$', '$pref(v)&lt;pref(u)$', '$pref(u)=pref(v)$'], 1, '$v$ termine avant $u$ : l\'ordre suffixe décroissant est un tri topologique.'],
['Union pondérée : que contient <code>P[r]</code> pour une racine $r$ ?', ['$-1$', 'le numéro de la composante', '$-$taille de l\'arbre', 'la hauteur'], 2, 'On accroche le petit arbre sous le gros, il faut donc connaître la taille.'],
['On relie deux composantes de tailles 3 et 5. Combien d\'arêtes apparaissent dans $G^*$ ?', ['8', '15', '2', '30'], 1, 'Chaque sommet de l\'une se relie à chaque sommet de l\'autre : $3\\times5$.'],
['$\\chi(G)\\le 2$ si et seulement si…', ['$G$ est connexe', '$G$ n\'a pas de cycle impair', '$G$ est un arbre', '$G$ a un nombre pair de sommets'], 1, 'Un cycle impair force deux voisins de même couleur.'],
['Pour trouver le <b>plus court</b> chemin entre deux sommets (sans poids) :', ['DFS', 'BFS', 'Warshall', 'Union-Find'], 1, 'Le BFS découvre les sommets par distance croissante.'],
['Complexité de Warshall ?', ['$\\Theta(n^2)$', '$\\Theta(n^3)$', '$\\mathcal{O}(n+m)$', '$\\Theta(n\\log n)$'], 1, 'Trois boucles imbriquées sur les sommets.'],
['Un graphe non orienté connexe avec $n$ sommets et $n-1$ arêtes est…', ['un arbre', 'un cycle', 'complet', 'biparti complet'], 0, 'Connexe et $m=n-1$ ⇔ arbre.'],
['Dans <code>if _aux(G, y, vect) == False: return False</code>, à quoi sert le <code>return False</code> ?', ['À propager l\'échec jusqu\'à l\'appel initial', 'À marquer $y$', 'À passer au voisin suivant', 'À rien'], 0, 'Sans lui, l\'échec trouvé plus bas est perdu et la fonction renverrait True.'],
];
let qOrder = [], qGood = 0, qSeen = 0;
function renderQcm() {
  qOrder = shuffle(range(QCM.length)); qGood = qSeen = 0;
  $('#qcmBox').innerHTML = qOrder.map((qi, k) => { const [q, o] = QCM[qi]; return `<div class="q card" data-q="${qi}"><p><b>${k + 1}.</b> ${q}</p><div class="opts">${o.map((x, i) => `<button class="opt" data-i="${i}">${x}</button>`).join('')}</div><p class="expl">${QCM[qi][3]}</p></div>`; }).join('');
  $$('#qcmBox .q').forEach(d => { const qi = +d.dataset.q, ok = QCM[qi][2];
    d.querySelectorAll('.opt').forEach(b => b.onclick = () => { if (d.classList.contains('answered')) return; d.classList.add('answered'); qSeen++; if (+b.dataset.i === ok) qGood++; else b.classList.add('bad'); d.querySelectorAll('.opt')[ok].classList.add('good'); $('#qcmScore').textContent = `Score : ${qGood} / ${qSeen}`; }); });
  $('#qcmScore').textContent = `Score : 0 / 0`; renderMath($('#qcmBox'));
}

/* =========================================================
   DÉFINITIONS
   ========================================================= */
const DEFS = [
['Ordre d\'un graphe', 'Le nombre de sommets $n=|S|$.'], ['Chaîne / chemin', 'Suite de sommets reliés par des arêtes (non orienté) / des arcs dans le bon sens (orienté).'],
['Cycle / circuit', 'Chaîne / chemin qui revient à son point de départ.'], ['Graphe connexe', 'Non orienté : il existe une chaîne entre toute paire de sommets.'],
['Fortement connexe', 'Orienté : il existe un chemin de $x$ vers $y$ pour toute paire $(x,y)$.'], ['Composante connexe', 'Ensemble maximal de sommets reliés deux à deux par une chaîne.'],
['Distance $d(x,y)$', 'Nombre de liaisons d\'une plus courte chaîne (chemin) entre $x$ et $y$.'], ['Excentricité', '$ecc(x)=\\max_{y} d(x,y)$.'],
['Rayon, diamètre, centre', 'Rayon = $\\min ecc$, diamètre = $\\max ecc$, centre = sommets d\'excentricité minimale.'], ['Arbre', 'Graphe non orienté connexe sans cycle ⇔ connexe avec $m=n-1$.'],
['Arborescence', 'Orienté : une racine $r$ avec $d^-(r)=0$, les autres $d^-=1$, tout atteignable depuis $r$.'], ['DAG', 'Graphe orienté sans circuit. Il admet un tri topologique.'],
['Forêt couvrante', 'Les arcs qui ont servi à découvrir les sommets pendant un parcours complet ; codée par le vecteur des pères.'], ['Ordre préfixe / suffixe', 'Numéro de première rencontre (entrée) / de dernière rencontre (sortie) d\'un sommet dans le DFS.'],
['Arc retour', 'Arc vers un ancêtre encore en cours de visite. Existe ⇔ circuit (cycle en non orienté).'], ['Arc avant', 'Arc vers un descendant déjà fini, qui n\'est pas dans la forêt.'],
['Arc croisé', 'Arc vers un sommet déjà fini qui n\'est ni ancêtre ni descendant : $suff(y)&lt;pref(x)$.'], ['Fermeture transitive $G^*$', '$x\\to y$ dans $G^*$ ⇔ il existe un chemin de $x$ à $y$ dans $G$.'],
['Tri topologique', 'Ordre des sommets où tout arc va de gauche à droite. Suffixe décroissant d\'un DFS.'], ['Nombre chromatique $\\chi(G)$', 'Nombre minimal de couleurs pour que deux voisins soient toujours de couleurs différentes.'],
['Union pondérée', 'On accroche la racine du plus petit arbre sous celle du plus gros ; la racine stocke $-$taille.'], ['Compression des chemins', 'Après trouver$(x)$, tous les sommets du chemin pointent directement sur la racine.'],
];
let fc = { deck: [], i: 0, ok: 0 };
function fcStart() { fc = { deck: shuffle(range(DEFS.length)), i: 0, ok: 0 }; fcShow(); }
function fcShow() { const done = fc.i >= fc.deck.length; $('#fc').classList.remove('on');
  $('#fcBar').style.width = (100 * fc.ok / DEFS.length) + '%'; $('#fcCnt').textContent = `${fc.ok} / ${DEFS.length} sues`;
  if (done) { $('#fcF').innerHTML = 'Bravo, tout est su !'; $('#fcB').innerHTML = '<button class="btn p" onclick="fcStart()">Recommencer</button>'; renderMath($('#fc')); return; }
  const [f, b] = DEFS[fc.deck[fc.i]]; $('#fcF').innerHTML = f; $('#fcB').innerHTML = b; renderMath($('#fc')); }
function fcInit() { $('#fc').onclick = () => $('#fc').classList.toggle('on');
  $('#fcOk').onclick = () => { fc.ok++; fc.i++; fcShow(); };
  $('#fcKo').onclick = () => { fc.deck.push(fc.deck[fc.i]); fc.i++; fcShow(); }; fcStart(); }

/* =========================================================
   GÉNÉRATEUR D'ANNALES
   ========================================================= */
let ANNALE = null;
const fig = (G, sm, cap) => `<div class="gfig${sm ? ' sm' : ''}">${svgGraph(G)}</div>${cap ? `<div class="figcap">${cap}</div>` : ''}`;
const ptsTxt = p => String(p).replace('.', ',');

/* ---- Ex 1 : Union-Find ---- */
function exUF() {
  let G, P, edges, t = 0;
  do { G = randComponents(10, 3); edges = shuffle(edgesOf(G)); P = ufRun(10, edges, true, true); } while (ufDepth(P) < 2 && t++ < 40);
  const cc = components(G).cc, comp = r => range(10).filter(x => cc[x] === cc[r]);
  const simple = () => ufRun(10, shuffle(edgesOf(G)), false, false);
  let v1 = simple(), v2 = simple(); for (let k = 0; k < 20 && v1.join() === v2.join(); k++) v2 = simple();
  const nonRoot = v => range(10).filter(x => v[x] >= 0);
  const bads = [];
  { const v = simple(); range(10).forEach(x => { if (v[x] < 0) v[x] = -comp(x).length; }); bads.push({ v, why: 'les racines contiennent une taille : impossible sans union pondérée (racine = -1)' }); }
  { const v = simple(); const x = pick(nonRoot(v)); const y = pick(range(10).filter(z => cc[z] !== cc[x])); v[x] = y; bads.push({ v, why: `P[${x}] = ${y} relie ${x} à une autre composante` }); }
  { const v = simple(); const xs = nonRoot(v); let a, b, k = 0; do { a = pick(xs); b = pick(xs); } while ((a === b || cc[a] !== cc[b]) && k++ < 50);
    if (a !== b && cc[a] === cc[b]) { v[a] = b; v[b] = a; bads.push({ v, why: `P[${a}] = ${b} et P[${b}] = ${a} forment une boucle : pas de racine` }); } }
  { const v = simple(); const x = pick(nonRoot(v)); v[x] = -1; bads.push({ v, why: `${x} est une racine en trop : sa composante aurait deux représentants` }); }
  const cands = shuffle([{ v: v1, ok: true }, { v: v2, ok: true }, ...shuffle(bads).slice(0, 2)]);
  cands.forEach(c => c.bad = ufCheckSimple(c.v, cc));
  const r = range(10).filter(x => P[x] < 0); const [ra, rb] = shuffle(r);
  const a = pick(comp(ra).filter(x => x !== ra).concat([ra])), b = pick(comp(rb));
  const P2 = P.slice(); ufUnion(P2, a, b, true, true);
  const sa = comp(a).length, sb = comp(b).length;
  const head = '<tr><th></th>' + range(10).map(i => `<th>${i}</th>`).join('') + '</tr>';
  const en = `<p>Soit le graphe non orienté $G=\\langle S,A\\rangle$, où les sommets sont numérotés de 0 à 9. Les algorithmes <code>trouver</code> (avec compression des chemins) et <code>réunir</code> (union pondérée) appliqués à la liste des arêtes $A$ de $G$ ont permis de construire le vecteur $P$ suivant :</p>
  <table class="vt" style="margin:2mm auto">${head}<tr><th>P</th>${P.map(v => `<td>${v}</td>`).join('')}</tr></table>
  <ol class="qs"><li>Donner la matrice d'adjacence de $G^*$, la fermeture transitive de $G$ (pas de valeur = faux, 1 = vrai).</li>
  <li>On applique cette fois les versions <b>non optimisées</b> de <code>trouver</code> et <code>réunir</code> à la liste des arêtes $A$ (mélangée aléatoirement à chaque fois). Pour chaque vecteur, indiquer s'il peut correspondre au résultat. Dans le cas contraire, entourer les valeurs qui posent problème.
  <table class="vt" style="margin:2mm 0">${head}${cands.map((c, i) => `<tr><th>P${i + 1}</th>${c.v.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></li>
  <li>À partir de $P$, on ajoute l'arête $\\{${a},${b}\\}$ (avec l'union pondérée et la compression des chemins). Donner le nouveau vecteur $P$, puis le nombre d'arêtes ajoutées à la fermeture transitive.</li></ol>`;
  const co = `<p><b>Composantes</b> (on remonte jusqu'aux racines ${r.join(', ')}) : ${r.map(x => `$\\{${comp(x).join(',')}\\}$ (racine ${x}, taille ${-P[x]})`).join(' ; ')}.</p>
  <h4>1. Un bloc de 1 par composante</h4>${closureTable(cc)}
  <h4>2. Vecteurs (valeurs en cause marquées)</h4><table class="vt">${head}${cands.map((c, i) => `<tr><th>P${i + 1} ${c.ok ? '✓' : '✗'}</th>${c.v.map((x, j) => `<td class="${c.bad.includes(j) ? 'bad' : ''}">${x}</td>`).join('')}</tr>`).join('')}</table>
  <ul class="lines">${cands.map((c, i) => `<li>P${i + 1} : ${c.ok ? 'possible : chaque arbre correspond à une composante, racines à -1.' : 'impossible : ' + c.why + '.'}</li>`).join('')}</ul>
  <h4>3. Ajout de {${a}, ${b}}</h4><ul class="lines"><li><code>trouver(${a})</code> → ${P[a] < 0 ? a : ufFind(P.slice(), a, false)}, <code>trouver(${b})</code> → ${P[b] < 0 ? b : ufFind(P.slice(), b, false)} (les chemins parcourus sont compressés).</li><li>Tailles ${sa} et ${sb} : ${sa >= sb ? `la racine de ${b} passe sous celle de ${a}` : `la racine de ${a} passe sous celle de ${b}`}${sa === sb ? ' (égalité : la première racine garde son rôle)' : ''}.</li></ul>
  <table class="vt">${head}<tr><th>P</th>${P2.map((v, i) => `<td class="${v !== P[i] ? 'bad' : ''}">${v}</td>`).join('')}</tr></table>
  <p>Arêtes ajoutées à $G^*$ : $${sa}\\times${sb}=${sa * sb}$.</p>`;
  return { t: 'Connectivity', pts: 4, en, co, dots: 5 };
}

/* ---- Ex 2 : BFS (banque) ---- */
const BFSBANK = [
() => { const G = randConnected(10, 4), s = range(10);
  return { t: 'Smallest Level', en: `<p><b>Définition :</b> la <b>distance</b> entre deux sommets est le nombre d'arêtes d'une plus courte chaîne entre ces deux sommets.</p><p>On cherche dans un graphe non orienté connexe le plus petit ensemble de sommets à une même distance strictement positive d'une source donnée. S'il y a plusieurs possibilités, on prend la liste des sommets à la plus petite distance.</p><p>Écrire la fonction <code>smallest_level(G, src)</code> qui retourne cette liste.</p>${fig(G, 1, 'Graphe G')}<p>Exemples avec le graphe G :</p><pre class="py"><code>${s.map(x => `${x} => ${vec(smallestLevel(G, x))}`).join('\n')}</code></pre>`,
  co: `<p>BFS niveau par niveau ; on garde le plus petit niveau non vide (inégalité stricte) ; un niveau de taille 1 ⇒ on renvoie tout de suite (optimisation).</p><pre class="py"><code>def smallest_level(G, src):
    M = [False] * G.order
    M[src] = True
    level = [src]
    best = None
    while level:
        nxt = []
        for x in level:
            for y in G.adjlists[x]:
                if not M[y]:
                    M[y] = True
                    nxt.append(y)
        if nxt and (best is None or len(nxt) &lt; len(best)):
            best = nxt
            if len(best) == 1:
                return best
        level = nxt
    return best</code></pre>` }; },
() => { const G = randConnected(9, 3), c = center(G);
  return { t: 'Influencers', en: `<p>Dans un graphe non orienté connexe, l'<b>excentricité</b> d'un sommet est sa plus grande distance aux autres sommets. Les <b>influenceurs</b> sont les sommets d'excentricité minimale.</p><ol class="qs"><li>Donner l'excentricité de chaque sommet du graphe G, puis ses influenceurs.</li><li>Écrire <code>influencers(G)</code>. Pour l'optimisation, la fonction auxiliaire doit arrêter son parcours dès que l'excentricité dépasse le meilleur résultat déjà connu.</li></ol>${fig(G, 1, 'Graphe G')}`,
  co: `<p><b>1.</b> ecc = <code>${vec(c.ecc)}</code> ; rayon ${c.r}, influenceurs <code>${vec(c.c)}</code>.</p><pre class="py"><code>def __eccentricity(G, s, excMin):
    """min(ecc(s), excMin + 1)"""
    dist = [-1] * G.order
    dist[s] = 0
    q = Queue()
    q.enqueue(s)
    while not q.isempty():
        x = q.dequeue()
        if dist[x] &gt; excMin:
            return excMin + 1
        for y in G.adjlists[x]:
            if dist[y] == -1:
                dist[y] = dist[x] + 1
                q.enqueue(y)
    return dist[x]

def influencers(G):
    excMin = __eccentricity(G, 0, G.order)
    L = [0]
    for s in range(1, G.order):
        exc = __eccentricity(G, s, excMin)
        if exc &lt; excMin:
            L = [s]
            excMin = exc
        elif exc == excMin:
            L.append(s)
    return L</code></pre>` }; },
() => { const G = randConnected(10, 3), src = ri(0, 9), t1 = ri(3, 5), t2 = t1 + ri(1, 2);
  return { t: 'Fake news', en: `<p>Une information d'indice de fiabilité <code>truth</code> $&gt; 2$ est publiée par <code>src</code>. À chaque transmission elle perd 1 point ; une personne qui la reçoit plusieurs fois ne tient compte que de la première. C'est une « fake news » si elle a perdu 50 % ou plus de son indice.</p><p>Écrire <code>fakenews(G, src, truth)</code> qui retourne la liste (croissante) des sommets du graphe non orienté connexe G qui ont reçu une fake news.</p>${fig(G, 1, 'Graphe G')}<pre class="py"><code>&gt;&gt;&gt; fakenews(G, ${src}, ${t1})
${vec(fakenews(G, src, t1))}
&gt;&gt;&gt; fakenews(G, ${src}, ${t2})
${vec(fakenews(G, src, t2))}</code></pre>`,
  co: `<p>Perte = distance (première réception = plus court chemin). Fake ⇔ $2d\\ge truth$. On ne développe pas au-delà de <code>(truth + 1) // 2</code> : les non-atteints sont la réponse.</p><pre class="py"><code>def fakenews(G, src, truth):
    limit = (truth + 1) // 2
    dist = [-1] * G.order
    dist[src] = 0
    q = Queue()
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        if dist[x] + 1 &lt; limit:
            for y in G.adjlists[x]:
                if dist[y] == -1:
                    dist[y] = dist[x] + 1
                    q.enqueue(y)
    L = []
    for s in range(G.order):
        if dist[s] == -1:
            L.append(s)
    return L</code></pre>` }; },
() => { const Gs = [randConnected(8, 2), randConnected(8, 3)]; const res = Gs.map(g => !!bipartite(g));
  return { t: 'Two colors', en: `<p>Colorer un graphe, c'est donner une couleur à chaque sommet de sorte que deux sommets adjacents soient de couleurs différentes. $\\chi(G)$ est le nombre minimal de couleurs nécessaires.</p><ol class="qs"><li>Donner une définition formelle de $\\chi(G)$.</li><li>Pour chacun des graphes $G_1$ et $G_2$, a-t-on $\\chi\\le 2$ ?</li><li>Écrire <code>two_coloring(G)</code> qui vérifie si $\\chi(G)\\le 2$ ($G$ non orienté, pas forcément connexe).</li></ol><div class="twocol"><div>${fig(Gs[0], 0, '$G_1$')}</div><div>${fig(Gs[1], 0, '$G_2$')}</div></div>`,
  co: `<p><b>1.</b> $\\chi(G)=\\min\\{k \\mid \\exists c:S\\to\\{1..k\\},\\ \\forall\\{x,y\\}\\in A,\\ c(x)\\ne c(y)\\}$.</p><p><b>2.</b> $G_1$ : ${res[0] ? 'oui' : 'non (cycle impair)'} ; $G_2$ : ${res[1] ? 'oui' : 'non (cycle impair)'}.</p><pre class="py"><code>def _two_coloringBFS(G, src, vect):
    """colorie la composante de src ; False si conflit"""
    q = Queue()
    vect[src] = -1
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        for y in G.adjlists[x]:
            if vect[y] == 0:
                vect[y] = -1 * vect[x]
                q.enqueue(y)
            elif vect[y] == vect[x]:
                return False
    return True

def two_coloring(G):
    vect = [0] * G.order
    for s in range(G.order):
        if vect[s] == 0:
            if _two_coloringBFS(G, s, vect) == False:
                return False
    return True</code></pre>` }; },
() => { const G = randConnected(10, 4); const [a, b] = shuffle(range(10)).slice(0, 2);
  return { t: 'That\'s the way', en: `<p>Écrire <code>shortest_path(G, src, dst)</code> qui retourne la liste des sommets d'une plus courte chaîne de <code>src</code> à <code>dst</code> dans le graphe non orienté G (liste vide s'il n'y en a pas). L'ordre de visite des voisins est croissant.</p>${fig(G, 1, 'Graphe G')}<pre class="py"><code>&gt;&gt;&gt; shortest_path(G, ${a}, ${b})
${vec(shortestPath(G, a, b))}</code></pre>`,
  co: `<p>BFS avec vecteur des pères, arrêt dès que <code>dst</code> est découvert, puis remontée.</p><pre class="py"><code>def shortest_path(G, src, dst):
    P = [None] * G.order
    P[src] = -1
    q = Queue()
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        for y in G.adjlists[x]:
            if P[y] is None:
                P[y] = x
                if y == dst:
                    path = []
                    while y != -1:
                        path.append(y)
                        y = P[y]
                    path.reverse()
                    return path
                q.enqueue(y)
    return []</code></pre>` }; },
];

/* ---- Ex 3 : DFS à la main + code (banque) ---- */
const DFSBANK = [
{ dag: true, t: 'Longest Path', en: G => `<li>Écrire la fonction <code>longest_path(G)</code>, utilisant <b>obligatoirement un parcours profondeur</b>, qui retourne <code>None</code> si le graphe G n'est pas acyclique, et sinon la liste des sommets d'un plus long chemin (ou uniquement sa longueur, pour moins de points).</li>`,
  extra: G => `<li>Remplir le vecteur <code>long</code>, où <code>long[s]</code> est la longueur du plus long chemin depuis $s$.</li>`, xco: G => vtable([['long', longest(G).long]]) + `<p>Un plus long chemin : $${longest(G).path.join('\\to')}$.</p>`,
  co: `<pre class="py"><code>def __longest(G, x, state, long, succ):
    """DFS depuis x ; False si circuit"""
    state[x] = 1
    for y in G.adjlists[x]:
        if state[y] == 0:
            if not __longest(G, y, state, long, succ):
                return False
        elif state[y] == 1:
            return False
        if long[y] + 1 &gt; long[x]:
            long[x] = long[y] + 1
            succ[x] = y
    state[x] = 2
    return True

def longest_path(G):
    n = G.order
    state, long, succ = [0] * n, [0] * n, [-1] * n
    for s in range(n):
        if state[s] == 0:
            if not __longest(G, s, state, long, succ):
                return None
    x = 0
    for s in range(1, n):
        if long[s] &gt; long[x]:
            x = s
    path = [x]
    while succ[x] != -1:
        x = succ[x]
        path.append(x)
    return path</code></pre>` },
{ dag: true, t: 'Compilation', en: G => `<li>Écrire <code>topological_sort(G)</code> qui retourne un tri topologique du graphe orienté G sous forme de liste, et déclenche une exception s'il n'en existe pas.</li>`,
  extra: G => `<li>Donner le tri topologique obtenu à partir des ordres suffixes de la question 1.</li>`, xco: G => `<p>Suffixe décroissant : <code>${vec(range(G.n).sort((a, b) => dfsFull(G).suff[b] - dfsFull(G).suff[a]))}</code>.</p>`,
  co: `<pre class="py"><code>def __topo(G, x, state, L):
    """DFS depuis x : ajoute x à L à sa sortie"""
    state[x] = 1
    for y in G.adjlists[x]:
        if state[y] == 0:
            __topo(G, y, state, L)
        elif state[y] == 1:
            raise Exception("not a DAG")
    state[x] = 2
    L.append(x)

def topological_sort(G):
    state = [0] * G.order
    L = []
    for s in range(G.order):
        if state[s] == 0:
            __topo(G, s, state, L)
    L.reverse()
    return L</code></pre>` },
{ dag: false, t: 'Circuits', en: G => `<li>Écrire <code>has_circuit(G)</code> qui indique si le graphe orienté G contient un circuit, avec un parcours profondeur.</li>`,
  extra: G => `<li>Le graphe G contient-il un circuit ? Justifier à l'aide de la question 1.</li>`, xco: G => { const R = dfsFull(G).arcs.filter(a => a.t === 'R'); return `<p>${R.length ? `Oui : l'arc retour ${R[0].x}→${R[0].y} ferme un circuit.` : 'Non : aucun arc retour.'}</p>`; },
  co: `<pre class="py"><code>def __circuit(G, x, state):
    """True si un circuit est atteignable depuis x"""
    state[x] = 1
    for y in G.adjlists[x]:
        if state[y] == 0:
            if __circuit(G, y, state):
                return True
        elif state[y] == 1:            # arc retour
            return True
    state[x] = 2
    return False

def has_circuit(G):
    state = [0] * G.order
    for s in range(G.order):
        if state[s] == 0:
            if __circuit(G, s, state):
                return True
    return False</code></pre>` },
];
function exDFS() {
  const B = pick(DFSBANK); const G = B.dag ? randDAG(ri(8, 9), ri(11, 13)) : randDigraph(ri(8, 9), ri(11, 13));
  const r = dfsFull(G, 0), o = r.arcs.filter(a => a.t !== 'T'), by = t => o.filter(a => a.t === t).map(a => `${a.x}→${a.y}`).join(', ') || 'aucun';
  const en = `<p>Soit le graphe orienté G suivant.</p>${fig(G, 0, 'Graphe G')}<ol class="qs"><li>Un peu d'aide
    <ol class="sq" type="a"><li>Construire la forêt couvrante du parcours profondeur complet de G en choisissant les sommets en ordre croissant. Ajouter à la forêt les autres arcs rencontrés en les qualifiant d'une légende explicite.</li><li>Donner les vecteurs <code>pref</code> et <code>suff</code> (un seul compteur).</li>${B.extra(G).replace('<li>', '<li>')}</ol></li>${B.en(G)}</ol>`;
  const co = `<h4>1(a) Forêt couvrante</h4><div class="gfig sm">${svgForest(r.kids, r.roots)}</div>
    <ul class="lines"><li><b>Retour :</b> ${by('R')}</li><li><b>Avant :</b> ${by('A')}</li><li><b>Croisés :</b> ${by('C')}</li></ul>
    <h4>1(b) Ordres</h4>${vtable([['P', r.P], ['pref', r.pref], ['suff', r.suff]])}<h4>1(c)</h4>${B.xco(G)}<h4>2. ${B.t}</h4>${B.co}`;
  return { t: B.t, pts: 8, en, co, dots: 14 };
}
function exBFS() { const b = pick(BFSBANK)(); return { t: b.t, pts: 5, en: b.en, co: b.co, dots: 12 }; }

/* ---- Ex 4 : What does it do ? ---- */
const MYST = [
() => { const G = randComponents(ri(9, 10), 3), c = components(G);
  return { en: `<pre class="py"><code>def mystery(G, x, M, k):
    M[x] = k
    for y in G.adjlists[x]:
        if M[y] == 0:
            mystery(G, y, M, k)

def what(G):
    M = [0] * G.order
    k = 0
    for s in range(G.order):
        if M[s] == 0:
            k += 1
            mystery(G, s, M, k)
    return (k, M)</code></pre>${fig(G, 1, 'Graphe $G_{myst}$')}<ol class="qs"><li>Que retourne <code>what(</code>$G_{myst}$<code>)</code> ?</li><li>Que calcule <code>what(G)</code> pour un graphe non orienté G quelconque ?</li></ol>`,
  co: `<p><b>1.</b> <code>(${c.k}, ${vec(c.cc)})</code></p><p><b>2.</b> Le nombre de composantes connexes, et pour chaque sommet le numéro de sa composante.</p>` }; },
() => { const G = randDAG(ri(8, 9), ri(10, 12)), L = longest(G);
  return { en: `<pre class="py"><code>def mystery(G, x, M):
    if M[x] == -2:
        return -1
    if M[x] &gt;= 0:
        return M[x]
    M[x] = -2
    r = 0
    for y in G.adjlists[x]:
        v = mystery(G, y, M)
        if v == -1:
            return -1
        r = max(r, v + 1)
    M[x] = r
    return r

def what(G):
    M = [-1] * G.order
    best = 0
    for s in range(G.order):
        v = mystery(G, s, M)
        if v == -1:
            return -1
        best = max(best, v)
    return best</code></pre>${fig(G, 0, 'Graphe $G_{myst}$')}<ol class="qs"><li>Donner le contenu de <code>M</code> à la fin de <code>what(</code>$G_{myst}$<code>)</code>, et la valeur retournée.</li><li>Dans quel cas <code>what(G)</code> retourne-t-elle -1 ? Que calcule-t-elle sinon ?</li></ol>`,
  co: `<p><b>1.</b></p>${vtable([['M', L.long]])}<p>Valeur retournée : ${Math.max(...L.long)}.</p><p><b>2.</b> -1 quand G a un circuit (on retombe sur un sommet « en cours », marqué -2). Sinon : la longueur d'un plus long chemin, et <code>M[x]</code> = longueur du plus long chemin depuis x.</p>` }; },
() => { const G = randConnected(9, 3), s = ri(0, 8), d = distFrom(G, s), mx = Math.max(...d);
  return { en: `<pre class="py"><code>def mystery(G, src):
    M = [-1] * G.order
    M[src] = 0
    q = Queue()
    q.enqueue(src)
    L = []
    while not q.isempty():
        x = q.dequeue()
        if L == [] or M[x] &gt; M[L[0]]:
            L = [x]
        else:
            L.append(x)
        for y in G.adjlists[x]:
            if M[y] == -1:
                M[y] = M[x] + 1
                q.enqueue(y)
    return L</code></pre>${fig(G, 1, 'Graphe $G_{myst}$')}<ol class="qs"><li>Donner le vecteur <code>M</code> et le résultat de <code>mystery(</code>$G_{myst}$<code>, ${s})</code>.</li><li>Que calcule <code>mystery(G, src)</code> ? Comment en déduire l'excentricité de <code>src</code> ?</li></ol>`,
  co: `<p><b>1.</b></p>${vtable([['M', d]])}<p>Résultat : <code>${vec(bfsFull(G, s).lines[0].filter(x => d[x] === mx))}</code>.</p><p><b>2.</b> <code>M</code> = distances depuis <code>src</code> ; le résultat est la liste des sommets les plus éloignés (dans l'ordre du BFS). L'excentricité est <code>M[L[0]]</code>.</p>` }; },
];
function exMyst() { const m = pick(MYST)(); return { t: 'What does it do?', pts: 3, en: m.en, co: m.co, dots: 4 }; }

function genAnnale() { ANNALE = [exUF(), exBFS(), exDFS(), exMyst()]; }
function annHead(Y, cor) { return `<div class="shd"><div><b>Algorithmique</b><br><span class="sc">${cor ? 'Corrigé ' : ''}Partiel n° 3 (P3) – décembre ${Y}</span></div><div style="text-align:right"><b>Info-Spé - S3</b><br><span class="sc">Epita</span></div></div>`; }
const ANNEXE = `<div class="sheet annexe"><h3 class="exh">Annexes</h3><p>Les classes <code>Graph</code> et <code>Queue</code> sont supposées importées.</p><h4>Les graphes</h4><p>Tous les exercices utilisent l'implémentation par listes d'adjacence des graphes. Les listes d'adjacence sont triées en ordre croissant. Les graphes manipulés ne peuvent pas être vides. Il n'y a pas de liaisons multiples ni de boucles.</p>
<pre class="py"><code>class Graph:
    def __init__(self, order, directed, labels=None):
        self.order = order
        self.directed = directed
        self.adjlists = []
        for i in range(order):
            self.adjlists.append([])
        self.labels = labels</code></pre>
<div class="twocol"><div><h4>Les files</h4><ul><li><code>Queue()</code> returns a new queue</li><li><code>q.enqueue(e)</code> enqueues e in q</li><li><code>q.dequeue()</code> returns the first element of q, dequeued</li><li><code>q.isempty()</code> tests whether q is empty</li></ul></div>
<div><h4>Autres</h4><ul><li><code>range</code>, <code>min</code>, <code>max</code></li><li>sur les listes : <code>len(L)</code>, <code>L.append(elt)</code>, <code>L.pop()</code>, <code>L.pop(index)</code>, <code>L.insert(index, elt)</code>, <code>L.reverse()</code></li><li>et n'importe quel opérateur…</li></ul></div></div>
<h4>Vos fonctions</h4><p>Vous pouvez également écrire vos propres fonctions, dans ce cas elles doivent être <b>documentées</b> (on doit savoir ce qu'elles font).</p></div>`;
function renderAnnale(mode) {
  if (!ANNALE) genAnnale(); const Y = $('#annY').value || '2026', cor = mode === 'cor';
  let h = '';
  if (!cor) h += `<div class="sheet cover"><div class="ct">Algorithmique</div><div class="ct2">Partiel n° 3 (P3)</div><div class="ct4">Info-Spé - S3 · Epita</div><div class="ct4"><i>${ri(14, 19)} décembre ${Y} - 9 : 30</i></div>
    <div class="consignes"><div class="cst">Consignes (à lire) :</div><ul><li>Vous devez répondre sur les feuilles de réponses prévues à cet effet. Les réponses en dehors des espaces prévus ne seront pas corrigées. Aucune réponse au crayon de papier ne sera corrigée.</li><li>La présentation est notée en moins : jusqu'à 2 points retirés de la note sur 20.</li><li>Tout code doit être écrit en Python. Tout code Python non indenté ne sera pas corrigé.</li><li>Tout ce dont vous avez besoin (classes, fonctions, méthodes) est indiqué dans l'énoncé.</li><li>Vos fonctions auxiliaires doivent être documentées.</li><li>Comme d'habitude, l'optimisation est notée : des fonctions non optimisées rapportent moins de points.</li><li>Durée : 2h00.</li></ul></div></div>`;
  ANNALE.forEach((e, i) => { h += `<div class="sheet">${annHead(Y, cor)}${cor && i === 0 ? '<div class="cortitle">Partiel P3 : corrigé</div>' : ''}<h3 class="exh">Exercice ${i + 1} (${e.t} – ${ptsTxt(e.pts)} points)</h3><div class="exen">${e.en}</div>${cor ? '<div class="exco"><div class="cot">Corrigé</div>' + e.co + '</div>' : ''}</div>`; });
  if (!cor) h += ANNEXE;
  const doc = $('#annaleDoc'); doc.innerHTML = h;
  if (!cor) ANNALE.forEach((e, i) => { const sh = doc.querySelectorAll('.sheet:not(.cover):not(.annexe)')[i], en = sh.querySelector('.exen');
    const leaves = [...en.querySelectorAll('li')].filter(li => !li.querySelector('ol')); const dots = k => '<div class="dots">' + '<i></i>'.repeat(k) + '</div>';
    if (leaves.length) leaves.forEach(li => li.insertAdjacentHTML('beforeend', dots(Math.max(3, Math.round(e.dots / leaves.length) + 2)))); else en.insertAdjacentHTML('beforeend', dots(e.dots)); });
  hlCode(doc); renderMath(doc); fitSheets();
}
function fitSheets() { const doc = $('#annaleDoc'); if (!doc.offsetParent) return; const W = doc.clientWidth; const mm = document.createElement('div'); mm.style.width = '210mm'; doc.appendChild(mm); const sw = mm.getBoundingClientRect().width; mm.remove();
  const z = Math.min(1, (W - 4) / sw); doc.querySelectorAll('.sheet').forEach(s => s.style.zoom = z < 1 ? z : ''); }
window.addEventListener('resize', () => { if ($('#annales').classList.contains('on')) fitSheets(); });
let annMode = 'suj';
function annInit() {
  $$('#annMode button').forEach(b => b.onclick = () => { annMode = b.dataset.m; $$('#annMode button').forEach(x => x.classList.toggle('on', x === b)); renderAnnale(annMode); });
  $('#annNew').onclick = () => { ANNALE = null; renderAnnale(annMode); };
  $('#annY').onchange = () => renderAnnale(annMode);
  const pr = m => { annMode = m; $$('#annMode button').forEach(x => x.classList.toggle('on', x.dataset.m === m)); renderAnnale(m); document.body.classList.add('pa');
    const t = document.title; document.title = (m === 'cor' ? 'Corrige-' : 'Sujet-') + 'P3-Graphes-' + ($('#annY').value || '2026');
    setTimeout(() => { window.print(); }, 150);
    const done = () => { document.body.classList.remove('pa'); document.title = t; window.removeEventListener('afterprint', done); }; window.addEventListener('afterprint', done); };
  $('#annPdfS').onclick = () => pr('suj'); $('#annPdfC').onclick = () => pr('cor');
  renderAnnale('suj');
}

/* ---------- démarrage ---------- */
function init() {
  hlCode(document); renderMath(document.body);
  simInit(); hmInit(); renderEx(); renderQcm(); $('#qcmReset').onclick = renderQcm; fcInit(); annInit();
  const h = (location.hash || '').slice(1); if (h && $('#' + h) && $('#' + h).classList.contains('tab')) showTab(h);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
