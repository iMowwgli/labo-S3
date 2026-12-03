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
  if (!$('#simG')) return;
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
  $('#hmSim').onclick = () => { const G = HM.G, e = []; G.adj.forEach((l, x) => l.forEach(y => { if (G.d || x < y) e.push([x, y]); }));
    try { localStorage.setItem('labo-graphes-handoff', JSON.stringify({ n: G.n, d: G.d, e, pos: G.pos || null, algo: HM.algo, src: HM.src })); } catch (err) {}
    location.href = HM.algo === 'dfs' ? 'forets/' : 'pasapas/'; };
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
{ g: 'Annale déc. 2025', t: '1. Connectivity (Union-Find)', p: '3,5 points', en: () => `
<p>$G$ non orienté, sommets 0 à 9. <code>trouver</code> (avec compression des chemins) et <code>réunir</code> (union pondérée), appliqués à la liste des arêtes de $G$, ont donné :</p>
${vtable([['P', [5, 6, 7, 5, 5, -4, -4, 6, 9, -2]]])}
<ol class="qs"><li>On recommence avec les arêtes mélangées aléatoirement. Lesquels de ces vecteurs pourraient sortir ? Pour les faux, entourer les valeurs qui posent problème.
${vtable([['P1', [3, 6, 7, -4, 3, 3, -4, 6, -2, 8]], ['P2', [-4, 6, 6, 6, 0, 0, 6, -4, -2, 8]], ['P3', [5, 6, 5, 6, 5, -4, -4, 6, 9, -2]], ['P4', [-4, 6, -4, 0, 0, 0, 2, 2, -2, 8]]])}</li>
<li>On ajoute l'arête $\\{2, 8\\}$. Donner le nouveau vecteur $P$.</li></ol>`,
co: () => `<p><b>D'abord, lire $P$ :</b> 3 composantes, $\\{0,3,4,5\\}$ (racine 5, taille 4), $\\{1,2,6,7\\}$ (racine 6, taille 4) et $\\{8,9\\}$ (racine 9, taille 2). Un vecteur possible doit avoir <b>les mêmes composantes</b>, une racine par composante avec <code>-taille</code>, et des arbres d'au plus 2 niveaux (union pondérée).</p>
<ul class="lines"><li><b>P1 : possible.</b> $\\{0,3,4,5\\}$ sous 3 (-4), $\\{1,2,6,7\\}$ sous 6 avec $2\\to7\\to6$, $\\{8,9\\}$ sous 8.</li>
<li><b>P2 : faux.</b> <code>P[3] = 6</code> met 3 avec 6 (or 3 est avec 0, d'où le -4 de 0 incohérent), et <code>P[6] = 6</code> : un sommet ne peut pas être son propre père (une racine est négative).</li>
${vtable([['P2', [-4, 6, 6, 6, 0, 0, 6, -4, -2, 8], [3, 6]]])}
<li><b>P3 : faux.</b> <code>P[2] = 5</code> met 2 avec 0 et 5, <code>P[3] = 6</code> met 3 avec 6 : ce ne sont plus les composantes de $G$.</li>
${vtable([['P3', [5, 6, 5, 6, 5, -4, -4, 6, 9, -2], [2, 3]]])}
<li><b>P4 : possible.</b> 0 racine de $\\{0,3,4,5\\}$, 2 racine de $\\{1,2,6,7\\}$ avec $1\\to6\\to2$, 8 racine de $\\{8,9\\}$.</li></ul>
<p><b>2. Ajout de $\\{2,8\\}$ :</b> <code>trouver(2)</code> : $2\\to7\\to6$, compression <code>P[2] = 6</code>. <code>trouver(8)</code> : $8\\to9$. Taille 4 contre 2 : 9 passe sous 6, <code>P[9] = 6</code>, <code>P[6] = -6</code>.</p>
${vtable([['P', [5, 6, 6, 5, 5, -4, -6, 6, 9, 6], [2, 6, 9]]])}` },
{ g: 'Annale déc. 2025', t: '2. What is this?', p: '2,5 points', en: () => `
<pre class="py"><code>def __aux(G, x, M, S, c, L):
    c += 1
    M[x] = c
    for y in G.adjlists[x]:
        if M[y] == None:
            c = __aux(G, y, M, S, c, L)
        else:
            if S[y] and M[y] &lt; M[x]:
                L.append((x, y))
    S[x] = True
    return c

def what(G):
    M = [None] * G.order
    S = [False] * G.order
    cpt = 0
    L = []
    for s in range(G.order):
        if M[s] == None:
            cpt = __aux(G, s, M, S, cpt, L)
    return L</code></pre>
<div class="gbox sm">${svgGraph(BANK.GW.G)}</div>
<p>Quel est le résultat de <code>what(Gw)</code> ?</p>`,
co: () => `<ul class="lines"><li><code>M[x]</code> = numéro <b>préfixe</b>, <code>S[x]</code> = « $x$ est fini » (suffixe atteint).</li>
<li>On garde l'arc $x\\to y$ quand $y$ est <b>déjà fini</b> et <b>rencontré avant</b> $x$ : c'est un <b>arc croisé</b>. (Avant : $y$ fini mais $M[y] &gt; M[x]$. Retour : $y$ pas fini.)</li>
<li>Donc <code>what(G)</code> renvoie la liste des arcs croisés, dans l'ordre où le DFS complet les rencontre.</li></ul>
${vtable([['pref', [1, 10, 3, 12, 7, 6, 4, 8, 2, 5, 11, 9]]])}
<p>DFS depuis 0 : $0\\to8\\to2$, puis $8\\to6\\to9\\to5\\to4$, $9\\to7$, puis $6\\to11$. Relance en 1 : $1\\to10\\to3$.</p>
<p><b>Résultat :</b> <code>[(7, 5), (11, 2), (1, 0), (3, 8), (10, 11)]</code></p>
<p>Pièges : $0\\to11$ est un arc <b>avant</b> (11 fini mais $M[11] = 9 &gt; M[0] = 1$), donc pas dans la liste ; $2\\to0$, $5\\to4$… sont des arcs <b>retour</b>.</p>` },
{ g: 'Annale déc. 2025', t: '3. Diamètre', p: '7 points', en: () => `
<p>$G$ non orienté connexe. <code>distance(x, y)</code> = nombre d'arêtes d'une plus courte chaîne ; $ecc(x) = \\max_y distance(x, y)$ ; <code>diameter(G)</code> = la plus grande excentricité.</p>
<div class="gbox sm">${svgGraph(BANK.GDIAM.G)}</div>
<ol class="qs"><li>(a) Excentricités de 0, 3 et 12. (b) Diamètre de $G_{diam}$.</li>
<li>Écrire <code>diameter(G, dmax)</code> ($dmax &gt; 0$) : le diamètre $d$ si $d \\le dmax$, sinon <code>-1</code>.</li></ol>`,
co: () => `<p><b>1.</b> Un BFS depuis chaque sommet demandé : son excentricité est la distance du <b>dernier</b> sommet sorti de la file.</p>
${vtable([['dist 0', [0, 1, 2, 2, 1, 1, 3, 1, 2, 3, 2, 2, 3]], ['dist 3', [2, 1, 2, 0, 2, 3, 1, 3, 4, 1, 4, 4, 5]], ['dist 12', [3, 4, 5, 5, 4, 3, 6, 2, 1, 6, 2, 3, 0]]])}
<p>(a) $ecc(0) = 3$, $ecc(3) = 5$, $ecc(12) = 6$. (b) Diamètre $= 6$ (entre 12 et 6, ou 12 et 9).</p>
<p><b>2.</b> Un BFS par sommet, avec <b>sortie anticipée</b> dès qu'une distance dépasse <code>dmax</code> : inutile de finir le calcul. Coût : $\\mathcal{O}(n(n+m))$ au pire.</p>
<pre class="py"><code>def __ecc(G, src, dmax):
    """BFS depuis src : excentricité de src, ou -1 si elle dépasse dmax"""
    dist = [-1] * G.order
    dist[src] = 0
    q = Queue()
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        for y in G.adjlists[x]:
            if dist[y] == -1:
                dist[y] = dist[x] + 1
                if dist[y] &gt; dmax:       # sortie anticipée
                    return -1
                q.enqueue(y)
    return dist[x]                      # x = dernier sorti = le plus loin

def diameter(G, dmax):
    d = 0
    for s in range(G.order):
        e = __ecc(G, s, dmax)
        if e == -1:
            return -1
        d = max(d, e)
    return d</code></pre>` },
{ g: 'Annale déc. 2025', t: '4. Euler', p: '7 points', en: `
<p>Théorème d'Euler : un graphe non orienté admet une <b>chaîne eulérienne</b> si et seulement s'il est <b>connexe</b> et a <b>0 ou 2</b> sommets de degré impair (0 : c'est un <b>cycle</b> eulérien).</p>
<p>Écrire <code>Euler(G)</code>, avec <b>obligatoirement un parcours profondeur</b>, pour $G$ non orienté simple :</p>
<ul class="lines"><li><code>None</code> si $G$ n'est pas eulérien ;</li><li><code>[]</code> s'il a un cycle eulérien ;</li><li>la liste des <b>deux extrémités</b> s'il a une chaîne eulérienne.</li></ul>
<p>Exemples du sujet : <code>[0, 1]</code> (chaîne), <code>[]</code> (cycle), <code>None</code> (3 sommets de degré impair), <code>None</code> (non connexe : un sommet isolé suffit).</p>
<p>Aide : le degré de $s$ est <code>len(G.adjlists[s])</code>.</p>`,
co: `<ul class="lines"><li><b>Degrés d'abord</b> (rien qu'une boucle, $\\mathcal{O}(n)$) : dès qu'on a plus de 2 sommets impairs, c'est <code>None</code>, pas besoin de parcours.</li>
<li><b>Puis connexité avec le DFS</b> : on compte les sommets atteints depuis 0 ; s'il en manque, <code>None</code>.</li>
<li>Le nombre de sommets impairs est toujours pair : 0 ⇒ <code>[]</code>, 2 ⇒ la liste des deux.</li></ul>
<pre class="py"><code>def __count(G, x, M):
    """DFS depuis x : nombre de sommets atteints (M marque)"""
    M[x] = True
    nb = 1
    for y in G.adjlists[x]:
        if not M[y]:
            nb += __count(G, y, M)
    return nb

def Euler(G):
    odd = []
    for s in range(G.order):
        if len(G.adjlists[s]) % 2 == 1:
            odd.append(s)
            if len(odd) &gt; 2:            # sortie anticipée
                return None
    M = [False] * G.order
    if __count(G, 0, M) != G.order:     # pas connexe
        return None
    return odd                          # [] ou [a, b]</code></pre>
<p>Piège : un sommet <b>isolé</b> rend le graphe non connexe (exemple G4), même si tous les degrés sont pairs.</p>` },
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
{ g: 'TD2', t: '3.5 Plus long chemin', p: 'DAG', en: `<p>Écrire <code>longest_path(G)</code> pour un graphe orienté : <code>None</code> si $G$ a un circuit, sinon la liste des sommets d'un plus long chemin.</p><p>C'est aussi l'exercice « Longest Path » de l'annale promo 2027 (10 points), avec un DFS obligatoire.</p>`,
co: `<ul class="lines"><li>DFS à 3 états (<code>0</code> non vu, <code>1</code> en cours, <code>2</code> fini) : un voisin <code>en cours</code> = arc retour = circuit ⇒ <code>None</code>.</li><li>À la sortie de $x$, tous ses successeurs sont finis : <code>long[x] = max(long[y] + 1)</code>, et <code>succ[x]</code> retient le $y$ qui donne ce max.</li><li>On part du sommet de <code>long</code> maximal et on suit <code>succ</code>. Coût : $\mathcal{O}(n+m)$.</li></ul>
<pre class="py"><code>def __longest(G, x, state, long, succ):
    state[x] = 1                         # en cours
    for y in G.adjlists[x]:
        if state[y] == 0:
            if not __longest(G, y, state, long, succ):
                return False
        elif state[y] == 1:              # arc retour : circuit
            return False
        if long[y] + 1 &gt; long[x]:        # y est fini ici
            long[x] = long[y] + 1
            succ[x] = y
    state[x] = 2                         # fini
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
    return path</code></pre><p>Sur le DAG de l'annale promo 2027 : <code>[7, 5, 0, 2, 3, 4]</code>, de longueur 5.</p>` },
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
let exGrp = 'TD2';
const isPast = e => e.g.startsWith('Annale');
function renderEx() {
  const groups = [...new Set(EX.filter(e => !isPast(e)).map(e => e.g))];
  $('#exNav').innerHTML = groups.map(g => `<button class="${g === exGrp ? 'on' : ''}">${g}</button>`).join('');
  $$('#exNav button').forEach(b => b.onclick = () => { exGrp = b.textContent; renderEx(); });
  const f = v => typeof v === 'function' ? v() : v;
  $('#exBox').innerHTML = EX.filter(e => e.g === exGrp).map(e => `<div class="card"><div class="ex-title"><h3>${e.t}</h3><span class="pts">${e.p}</span></div>${f(e.en)}${CORR('', f(e.co))}</div>`).join('');
  hlCode($('#exBox')); renderMath($('#exBox'));
}
const PAST_ORDER = ['Annale déc. 2025', 'Annale 2027', 'Annale 2026'];
let pastGrp = PAST_ORDER[0];
const PAST_LABEL = { 'Annale déc. 2025': 'Promo 2029 · déc. 2025', 'Annale 2027': 'Promo 2027', 'Annale 2026': 'Promo 2026' };
function renderPast() {
  const groups = [...new Set(EX.filter(isPast).map(e => e.g))].sort((a, b) => (PAST_ORDER.indexOf(a) + 99) % 99 - (PAST_ORDER.indexOf(b) + 99) % 99);
  if (!groups.includes(pastGrp)) pastGrp = groups[0];
  $('#pastNav').innerHTML = groups.map(g => `<button data-g="${g}" class="${g === pastGrp ? 'on' : ''}">${PAST_LABEL[g] || g}</button>`).join('');
  $$('#pastNav button').forEach(b => b.onclick = () => { pastGrp = b.dataset.g; renderPast(); });
  const f = v => typeof v === 'function' ? v() : v, items = EX.filter(e => e.g === pastGrp);
  const pts = items.reduce((t, e) => t + (parseFloat(String(e.p).replace(',', '.')) || 0), 0);
  $('#pastBox').innerHTML = `<p class="muted">${items.length} exercices${pts ? ` · ${String(pts).replace('.', ',')} points` : ''}</p>` + items.map(e => `<div class="card"><div class="ex-title"><h3>${e.t}</h3><span class="pts">${e.p}</span></div>${f(e.en)}${CORR('', f(e.co))}</div>`).join('');
  hlCode($('#pastBox')); renderMath($('#pastBox'));
}
function annKindInit() {
  $$('#annKind button').forEach(b => b.onclick = () => {
    $$('#annKind button').forEach(c => c.classList.toggle('on', c === b));
    $('#annPast').hidden = b.dataset.k !== 'past'; $('#annRand').hidden = b.dataset.k !== 'rand'; if (b.dataset.k === 'rand') fitSheets();
  });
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
   GÉNÉRATEUR D'ANNALES — style des partiels P3 EPITA
   ========================================================= */
let ANNALE = null;
const ptsTxt = p => String(p).replace('.', ',');
const arrow = L => L.join(' → ');
function sfig(ctx, G, name, o = {}) { ctx.f++; return `<div class="sfig${o.sm ? ' sm' : ''}">${svgGraph(G, { ell: true, pos: o.pos })}<div class="figcap"><span class="sc">Figure</span> ${ctx.f} – Graphe ${name}</div></div>`; }
const cbox = lines => `<div class="cbox">${lines.map((l, i) => `<div><span class="ln">${i + 1}</span>${esc(l) || ' '}</div>`).join('')}</div>`;
const dash = items => `<ul class="dash">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;
const plur = (k, w) => k + ' ' + w + (k > 1 ? 's' : '');
function levelsProse(G, s) {
  const L = levelSizes(G, s), m = L.length - 1, d = distFrom(G, s);
  return range(m).map(i => i + 1).map(k => k === 1 ? `${plur(L[k], 'sommet')} à la distance ${k},` : k < m ? `${L[k]} à la distance ${k}${k === m - 1 ? '' : ','}` :
    (L[k] === 1 ? `et 1 seul à la distance ${k} (le sommet ${range(G.n).find(x => d[x] === k)}).` : `et ${L[k]} à la distance ${k}.`));
}

/* ---------- Exercice 1 : Connectivity (Union-Find) ---------- */
function exUF() {
  let G, P, t = 0;
  do { G = randComponents(10, 3); P = ufRun(10, shuffle(edgesOf(G)), true, true); } while (ufDepth(P) < 2 && t++ < 40);
  const cc = components(G).cc, comp = r => range(10).filter(x => cc[x] === cc[r]);
  const simple = () => ufRun(10, shuffle(edgesOf(G)), false, false);
  let v1 = simple(), v2 = simple(); for (let k = 0; k < 20 && v1.join() === v2.join(); k++) v2 = simple();
  const nonRoot = v => range(10).filter(x => v[x] >= 0), bads = [];
  { const v = simple(); range(10).forEach(x => { if (v[x] < 0) v[x] = -comp(x).length; }); bads.push({ v, why: 'les racines contiennent une taille : impossible sans union pondérée (racine = -1)' }); }
  { const v = simple(); const x = pick(nonRoot(v)); const y = pick(range(10).filter(z => cc[z] !== cc[x])); v[x] = y; bads.push({ v, why: `P[${x}] = ${y} relie ${x} à une autre composante` }); }
  { const v = simple(); const xs = nonRoot(v); let a, b, k = 0; do { a = pick(xs); b = pick(xs); } while ((a === b || cc[a] !== cc[b]) && k++ < 60);
    if (a !== b && cc[a] === cc[b]) { v[a] = b; v[b] = a; bads.push({ v, why: `P[${a}] = ${b} et P[${b}] = ${a} forment une boucle : pas de racine` }); } }
  { const v = simple(); const x = pick(nonRoot(v)); v[x] = -1; bads.push({ v, why: `${x} est une racine en trop : sa composante aurait deux représentants` }); }
  const cands = shuffle([{ v: v1, ok: true }, { v: v2, ok: true }, ...shuffle(bads).slice(0, 2)]); cands.forEach(c => c.bad = ufCheckSimple(c.v, cc));
  const roots = range(10).filter(x => P[x] < 0), [ra, rb] = shuffle(roots);
  const a = pick(comp(ra).filter(x => x !== ra).concat([ra])), b = pick(comp(rb));
  const P2 = P.slice(); ufUnion(P2, a, b, true, true); const sa = comp(a).length, sb = comp(b).length;
  const head = '<tr><th></th>' + range(10).map(i => `<th>${i}</th>`).join('') + '</tr>';
  const en = `<p>Soit le graphe non orienté $G=\\langle S,A\\rangle$, où les sommets sont numérotés de 0 à 9.</p>
  <p>Les algorithmes <code>trouver</code> (avec compression des chemins) et <code>réunir</code> (union pondérée) appliqués à la liste des arêtes $A$ de $G$ ont permis de construire le vecteur $P$ suivant.</p>
  <table class="vt" style="margin:2mm auto">${head}<tr><th>P</th>${P.map(v => `<td>${v}</td>`).join('')}</tr></table>
  <ol class="qs"><li>Donner la matrice d'adjacence de $G^*$ la fermeture transitive de $G$ (pas de valeur = <i>faux</i>, 1 = <i>vrai</i>).</li>
  <li>On applique cette fois-ci les versions non optimisées de <code>trouver</code> et <code>réunir</code> à la liste des arêtes $A$ (mélangée aléatoirement à chaque fois) de $G$.<br>Pour chaque vecteur donné ci-dessous (feuille de réponses), indiquer s'il peut correspondre au résultat. Dans le cas contraire, entourer les valeurs qui posent problème.
  <table class="vt" style="margin:2mm 0">${head}${cands.map((c, i) => `<tr><th>P<sub>${i + 1}</sub></th>${c.v.map(x => `<td>${x}</td>`).join('')}</tr>`).join('')}</table></li>
  <li>À partir de $P$, on ajoute l'arête $\\{${a}, ${b}\\}$ (avec l'union pondérée et la compression des chemins). Donner le nouveau vecteur $P$, et le nombre d'arêtes ajoutées à la fermeture transitive.</li></ol>`;
  const co = `<p><b>Composantes</b> (on remonte jusqu'aux racines) : ${roots.map(x => `$\\{${comp(x).join(', ')}\\}$ (racine ${x}, taille ${-P[x]})`).join(' ; ')}.</p>
  <p><b>1.</b> Un bloc de 1 par composante :</p>${closureTable(cc)}
  <p><b>2.</b> ✓ = vecteur possible ; les valeurs qui posent problème sont encadrées.</p><table class="vt">${head}${cands.map((c, i) => `<tr><th>P<sub>${i + 1}</sub> ${c.ok ? '✓' : '✗'}</th>${c.v.map((x, j) => `<td class="${c.bad.includes(j) ? 'bad' : ''}">${x}</td>`).join('')}</tr>`).join('')}</table>
  ${dash(cands.map((c, i) => `P<sub>${i + 1}</sub> : ${c.ok ? 'possible (chaque arbre est une composante, racines à -1)' : 'impossible : ' + c.why}`))}
  <p><b>3.</b> <code>trouver(${a})</code> = ${ufFind(P.slice(), a, false)} et <code>trouver(${b})</code> = ${ufFind(P.slice(), b, false)} (chemins compressés). Tailles ${sa} et ${sb} : ${sa >= sb ? `la racine de ${b} passe sous celle de ${a}` : `la racine de ${a} passe sous celle de ${b}`}.</p>
  <table class="vt">${head}<tr><th>P</th>${P2.map((v, i) => `<td class="${v !== P[i] ? 'bad' : ''}">${v}</td>`).join('')}</tr></table>
  <p>Arêtes ajoutées à $G^*$ : $${sa}\\times${sb}=${sa * sb}$.</p>`;
  return { t: 'Connectivity', pts: 5, en, co };
}

/* ---------- Exercice 2 : parcours profondeur (10 points) ---------- */
const HELP_A = (name, k) => `Construire la forêt couvrant du parcours profondeur complet du graphe ${name} (figure ${k}) en choisissant les sommets en ordre croissant. <i>Ajouter à la forêt les autres arcs rencontrés en les qualifiant d'une légende explicite.</i>`;
function forestCo(G, name) {
  const r = dfsFull(G, 0), o = r.arcs.filter(a => a.t !== 'T'), by = t => o.filter(a => a.t === t).map(a => `${a.x} → ${a.y}`).join(', ') || 'aucun';
  return { r, html: `<div class="sfig sm">${svgForest(r.kids, r.roots)}<div class="figcap">Forêt couvrante du parcours profondeur de ${name}</div></div>${dash([`<b>arcs retour</b> : ${by('R')}`, `<b>arcs avant</b> : ${by('A')}`, `<b>arcs croisés</b> : ${by('C')}`])}` };
}
const DFSX = [
function longestPath(ctx) {
  let G1, t = 0; do { G1 = randDAG(5, 6); } while (longest(G1).path.length > 4 && t++ < 60); const G2 = randDAG(9, 13), L1 = longest(G1), L2 = longest(G2);
  const f1 = sfig(ctx, G1, 'G<sub>1</sub>', { sm: 1 }), f2 = sfig(ctx, G2, 'G<sub>2</sub>');
  const { r, html } = forestCo(G2, 'G<sub>2</sub>');
  const en = `<p>On cherche dans un graphe orienté acyclique le plus long chemin.</p><div class="figs">${f1}${f2}</div>
  <p><i>Exemples :</i></p>${dash([`dans le graphe G<sub>1</sub> un plus long chemin est ${arrow(L1.path)} de longueur ${L1.path.length - 1} ;`, `dans le graphe G<sub>2</sub> un plus long chemin est ${arrow(L2.path)} de longueur ${L2.path.length - 1}.`])}
  <ol class="qs"><li><i>Un peu d'aide</i><ol class="sq" type="a"><li>${HELP_A('G<sub>2</sub>', ctx.f)}</li><li>Remplir le vecteur <i>long</i>, avec $\\forall s\\in S_2$, $long[s]$ est la longueur du plus long chemin depuis $s$ dans $G_2=\\langle S_2,A_2\\rangle$.</li></ol></li>
  <li>Écrire la fonction <code>longest_path(G)</code>, utilisant <b>obligatoirement un parcours profondeur</b>${dash(['qui retourne <code>None</code> si le graphe $G$ n\'est pas acyclique ;', 'sinon, si $G$ est acyclique (sans circuit), la fonction retourne' + dash(['soit la liste des sommets du plus long chemin dans le graphe orienté $G$ (tous les points),', 'soit uniquement la longueur de ce plus long chemin (moins de points<sup>2</sup>).'])])}Indiquer la version choisie sur les feuilles de réponses.</li></ol>
  <div class="fn">2. Des fois, il vaut mieux moins de points que pas de points.</div>`;
  const co = `<p><b>1. (a)</b></p>${html}<p><b>(b)</b> À la sortie de $x$, tous ses successeurs sont finis : $long(x)=\\max_{x\\to y}(long(y)+1)$.</p>${vtable([['long', L2.long]])}
  <p><b>2.</b> Un seul parcours profondeur, $\\mathcal{O}(n+m)$ : un sommet fini a déjà son <i>long</i>, on ne le reparcourt pas.</p>
<pre class="py"><code>def __longest(G, x, state, long, succ):
    """DFS depuis x : remplit long et succ
    state : 0 non vu, 1 en cours, 2 fini ; False si circuit"""
    state[x] = 1
    for y in G.adjlists[x]:
        if state[y] == 0:
            if not __longest(G, y, state, long, succ):
                return False
        elif state[y] == 1:            # arc retour : circuit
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
    return path</code></pre>`;
  return { t: 'Longest Path', pts: 10, en, co };
},
function compilation(ctx) {
  const G1 = randDAG(6, 7), G2 = randDAG(9, 13), T1 = topo(G1), T2 = topo(G2);
  const f1 = sfig(ctx, G1, 'G<sub>1</sub>', { sm: 1 }), f2 = sfig(ctx, G2, 'G<sub>2</sub>');
  const { r, html } = forestCo(G2, 'G<sub>2</sub>');
  const en = `<p><b>Définition :</b></p>${dash(['Un <b>tri topologique</b> d\'un graphe orienté $G=\\langle S,A\\rangle$ est une liste de tous ses sommets telle que pour tout arc $x\\to y$, $x$ apparaît avant $y$.'])}
  <p>Un tri topologique n'existe que si le graphe est sans circuit. Par exemple, la liste ${vec(T1)} est un tri topologique du graphe G<sub>1</sub> : c'est celui obtenu à partir des ordres suffixes d'un parcours profondeur en ordre croissant.</p><div class="figs">${f1}${f2}</div>
  <ol class="qs"><li><i>Un peu d'aide</i><ol class="sq" type="a"><li>${HELP_A('G<sub>2</sub>', ctx.f)}</li><li>Donner les ordres préfixe et suffixe de visite des sommets de G<sub>2</sub> (un unique compteur), puis en déduire un tri topologique de G<sub>2</sub>.</li></ol></li>
  <li>Écrire la fonction <code>topological_sort(G)</code>, utilisant <b>obligatoirement un parcours profondeur</b>${dash(['qui retourne <code>None</code> si le graphe orienté $G$ n\'est pas acyclique ;', 'sinon la liste des sommets de $G$ dans un ordre topologique.'])}</li></ol>
  <p><i>Exemples d'applications avec les graphes des figures ${ctx.f - 1} et ${ctx.f} :</i></p>${cbox(['>>> topological_sort(G1)', vec(T1), '>>> topological_sort(G2)', vec(T2)])}`;
  const co = `<p><b>1. (a)</b></p>${html}<p><b>(b)</b></p>${vtable([['pref', r.pref], ['suff', r.suff]])}<p>Suffixe décroissant : ${vec(T2)}.</p>
  <p><b>2.</b> Tout arc $x\\to y$ d'un graphe sans circuit vérifie $suff(y)&lt;suff(x)$ : on ajoute chaque sommet à sa sortie, puis on inverse. Un voisin « en cours » ⇒ arc retour ⇒ circuit.</p>
<pre class="py"><code>def __topo(G, x, state, L):
    """DFS depuis x : ajoute chaque sommet à L à sa sortie
    False si un circuit est trouvé"""
    state[x] = 1
    for y in G.adjlists[x]:
        if state[y] == 0:
            if not __topo(G, y, state, L):
                return False
        elif state[y] == 1:
            return False
    state[x] = 2
    L.append(x)
    return True

def topological_sort(G):
    state = [0] * G.order
    L = []
    for s in range(G.order):
        if state[s] == 0:
            if not __topo(G, s, state, L):
                return None
    L.reverse()
    return L</code></pre>`;
  return { t: 'Compilation', pts: 10, en, co };
},
function roundTrip(ctx) {
  let G1, G2, t = 0; do { G1 = randDigraph(5, 7); } while (!findCircuit(G1).length && t++ < 100);
  t = 0; do { G2 = randDigraph(9, 12); } while (!findCircuit(G2).length && t++ < 100);
  const C1 = findCircuit(G1), C2 = findCircuit(G2), D = randDAG(5, 6);
  const f1 = sfig(ctx, G1, 'G<sub>1</sub>', { sm: 1 }), f2 = sfig(ctx, G2, 'G<sub>2</sub>');
  const { r, html } = forestCo(G2, 'G<sub>2</sub>');
  const en = `<p>On cherche un circuit dans un graphe orienté.</p><div class="figs">${f1}${f2}</div>
  <p>Par exemple, dans le graphe G<sub>1</sub>, ${arrow([...C1, C1[0]])} est un circuit.</p>
  <ol class="qs"><li><i>Un peu d'aide</i><ol class="sq" type="a"><li>${HELP_A('G<sub>2</sub>', ctx.f)}</li><li>Donner les ordres préfixe et suffixe de visite (un unique compteur). Quel type d'arc signale un circuit ? Comment retrouver les sommets de ce circuit ?</li></ol></li>
  <li>Écrire la fonction <code>find_circuit(G)</code>, utilisant <b>obligatoirement un parcours profondeur</b> (sommets en ordre croissant)${dash(['qui retourne la liste vide si le graphe orienté $G$ est sans circuit ;', 'sinon la liste des sommets du premier circuit trouvé, en commençant par le sommet atteint par l\'arc retour.'])}</li></ol>
  <p><i>Exemples d'applications avec les graphes des figures ${ctx.f - 1} et ${ctx.f} :</i></p>${cbox(['>>> find_circuit(G1)', vec(C1), '>>> find_circuit(G2)', vec(C2)])}`;
  const co = `<p><b>1. (a)</b></p>${html}<p><b>(b)</b></p>${vtable([['P', r.P], ['pref', r.pref], ['suff', r.suff]])}
  <p>Un <b>arc retour</b> $x\\to y$ ($y$ en cours) ferme un circuit : $y\\to\\dots\\to x$ dans la forêt, puis $x\\to y$. On le retrouve en remontant les pères de $x$ jusqu'à $y$.</p>
<pre class="py"><code>def __circuit(G, x, state, P):
    """DFS depuis x ; retourne (x, y) pour le premier arc retour x -> y,
    None s'il n'y en a pas"""
    state[x] = 1
    for y in G.adjlists[x]:
        if state[y] == 0:
            P[y] = x
            r = __circuit(G, y, state, P)
            if r != None:
                return r
        elif state[y] == 1:            # arc retour
            return (x, y)
    state[x] = 2
    return None

def find_circuit(G):
    state = [0] * G.order
    P = [-1] * G.order
    for s in range(G.order):
        if state[s] == 0:
            r = __circuit(G, s, state, P)
            if r != None:
                (x, y) = r
                L = []
                while x != y:          # remontée des pères jusqu'à y
                    L.append(x)
                    x = P[x]
                L.append(y)
                L.reverse()
                return L
    return []</code></pre>`;
  return { t: 'Round Trip', pts: 10, en, co };
},
];

/* ---------- Exercice 3 : parcours largeur (5 points) ---------- */
const DIST_DEF = `<p><b>Définition :</b></p>${dash('La <b>distance</b> entre deux sommets d\'un graphe est le nombre d\'arêtes (d\'arcs) d\'une <b>plus courte chaîne (chemin)</b> entre ces deux sommets.'.split('|'))}`;
const loopBox = (n, call, f) => cbox(['>>> for s in range(' + n + '):', '        print(s, "=>", ' + call + ')', '', ...range(n).map(s => `${s} => ${f(s)}`)]);
const BFSX = [
function smallest(ctx) {
  let G, s0, s1, t = 0;
  for (; t < 80; t++) { G = randConnected(10, ri(4, 6));
    const prof = range(10).map(s => levelSizes(G, s)); const uniq = s => { const L = prof[s].slice(1), m = Math.min(...L); return L.filter(x => x === m).length === 1; }; const cand = range(10).filter(s => prof[s].length >= 5 && prof[s][1] >= 3 && uniq(s)); s0 = cand.length ? cand[0] : -1;
    s1 = range(10).find(s => { if (s === s0) return false; const L = prof[s].slice(1), m = Math.min(...L); return L.filter(x => x === m).length > 1; });
    if (s0 >= 0 && s1 !== undefined) break; }
  if (s0 < 0) s0 = 0;
  const name = 'G3', L1 = levelSizes(G, s1).slice(1), m1 = Math.min(...L1), k1 = L1.indexOf(m1) + 1;
  const en = `${DIST_DEF}<p>On cherche dans un graphe non orienté connexe le plus petit ensemble de sommets à une même distance strictement positive d'une source donnée.</p>
  <p>Par exemple dans le graphe ${name}, à partir du sommet ${s0}, il y a</p>${dash(levelsProse(G, s0))}${sfig(ctx, G, name)}
  <p>Si plusieurs possibilités, on prendra la liste des sommets à la plus petite distance. Par exemple, à partir du sommet ${s1} :</p>${dash(levelsProse(G, s1).map(l => l.replace(/ \(le sommet \d+\)/, '')))}
  <p>Ce sont les sommets à la distance ${k1} qui seront retenus (${smallestLevel(G, s1).join(', ').replace(/, (\d+)$/, ' et $1')}).</p>
  <p>Écrire la fonction <code>smallest_level(G, src)</code> qui retourne la plus petite liste des sommets à une même distance ($&gt;0$) du sommet <i>src</i> dans le graphe non orienté connexe $G$.</p>
  <p><i>Exemples d'applications avec ${name} le graphe de la figure ${ctx.f} :</i></p>${loopBox(10, 'smallest_level(G3, s)', s => vec(smallestLevel(G, s)))}`;
  const co = `${dash(['Parcours largeur <b>niveau par niveau</b> : on construit la liste du niveau suivant à partir du niveau courant.', 'On garde le plus petit niveau non vide (inégalité stricte : en cas d\'égalité, le plus proche reste).', 'Optimisation : un niveau de taille 1 ne peut pas être battu, on le retourne tout de suite.'])}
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
            if len(best) == 1:
                return best
        level = nxt
    return best</code></pre>`;
  return { t: 'Smallest Level', pts: 5, en, co };
},
function levelsEx(ctx) {
  const G = randConnected(10, ri(3, 5)), name = 'G3', s0 = range(10).sort((a, b) => levelSizes(G, b).length - levelSizes(G, a).length)[0];
  const en = `${DIST_DEF}<p>On veut connaître, depuis une source donnée, le nombre de sommets à chaque distance dans un graphe non orienté connexe.</p>
  <p>Par exemple dans le graphe ${name}, à partir du sommet ${s0}, il y a</p>${dash(levelsProse(G, s0))}${sfig(ctx, G, name)}
  <p>Écrire la fonction <code>levels(G, src)</code> qui retourne la liste $L$ telle que $L[d]$ est le nombre de sommets à la distance $d$ du sommet <i>src</i> ($L[0]=1$).</p>
  <p><i>Exemples d'applications avec ${name} le graphe de la figure ${ctx.f} :</i></p>${loopBox(10, 'levels(G3, s)', s => vec(levelSizes(G, s)))}`;
  const co = `${dash(['Parcours largeur avec le vecteur des distances.', 'La liste grandit d\'une case quand on découvre le premier sommet d\'une nouvelle distance : les distances arrivent dans l\'ordre.', 'Un seul parcours, $\\mathcal{O}(n+m)$.'])}
<pre class="py"><code>def levels(G, src):
    dist = [-1] * G.order
    dist[src] = 0
    L = [1]
    q = Queue()
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        for y in G.adjlists[x]:
            if dist[y] == -1:
                dist[y] = dist[x] + 1
                if dist[y] == len(L):      # nouvelle distance
                    L.append(0)
                L[dist[y]] += 1
                q.enqueue(y)
    return L</code></pre>`;
  return { t: 'Levels', pts: 5, en, co };
},
function farthestEx(ctx) {
  const G = randConnected(10, ri(3, 5)), name = 'G3', s0 = ri(0, 9), d = distFrom(G, s0), F = range(10).filter(x => d[x] === Math.max(...d));
  const en = `${DIST_DEF}<p>On cherche dans un graphe non orienté connexe les sommets les plus éloignés d'une source donnée.</p>
  <p>Par exemple dans le graphe ${name}, à partir du sommet ${s0}, la plus grande distance est ${Math.max(...d)} : ${F.length > 1 ? `les sommets ${F.join(', ').replace(/, (\d+)$/, ' et $1')} sont à cette distance` : `seul le sommet ${F[0]} est à cette distance`}.</p>${sfig(ctx, G, name)}
  <p>Écrire la fonction <code>farthest(G, src)</code> qui retourne la liste, en ordre croissant, des sommets les plus éloignés du sommet <i>src</i> dans le graphe non orienté connexe $G$.</p>
  <p><i>Exemples d'applications avec ${name} le graphe de la figure ${ctx.f} :</i></p>${loopBox(10, 'farthest(G3, s)', s => { const e = distFrom(G, s), m = Math.max(...e); return vec(range(10).filter(x => e[x] === m)); })}`;
  const co = `${dash(['Parcours largeur avec les distances.', 'Le dernier sommet défilé est le plus loin : sa distance est le maximum, pas besoin de le chercher.', 'Un passage final sur les sommets donne la liste en ordre croissant.'])}
<pre class="py"><code>def farthest(G, src):
    dist = [-1] * G.order
    dist[src] = 0
    q = Queue()
    q.enqueue(src)
    while not q.isempty():
        x = q.dequeue()
        for y in G.adjlists[x]:
            if dist[y] == -1:
                dist[y] = dist[x] + 1
                q.enqueue(y)
    L = []
    for s in range(G.order):           # x : dernier défilé, le plus loin
        if dist[s] == dist[x]:
            L.append(s)
    return L</code></pre>`;
  return { t: 'Far Away', pts: 5, en, co };
},
function influencersEx(ctx) {
  const G = randConnected(10, ri(3, 5)), name = 'G3', c = center(G), s0 = c.ecc.indexOf(c.D), d = distFrom(G, s0), far = d.indexOf(c.D);
  const en = `<p><b>Définitions :</b> dans un graphe non orienté connexe $G=\\langle S,A\\rangle$</p>${dash(['<b>Distance</b> : $\\forall x,y\\in S$, $distance(x,y)$ = nombre d\'arêtes d\'une plus courte chaîne entre $x$ et $y$.', '<b>Excentricité</b> : $\\forall x\\in S$, $ecc(x)=\\max_{y\\in S}\\{distance(x,y)\\}$.', '<b>Rayon</b> : $radius(G)=\\min_{s\\in S}\\{ecc(s)\\}$.'])}
  <p>Lorsqu'une personne du réseau social $G$ envoie un message à tous ses amis, ceux-ci le transmettent à leur tour à tous leurs amis. Les <b>influenceurs</b> sont les personnes qui diffusent une information à tout le réseau le plus rapidement possible : les sommets d'excentricité égale au rayon.</p>
  <p>Par exemple dans le graphe ${name}, l'excentricité du sommet ${s0} est ${c.D} : le sommet ${far} est à la distance ${c.D}, et aucun sommet n'est plus loin.</p>${sfig(ctx, G, name)}
  <p>Écrire la fonction <code>influencers(G)</code> qui retourne la liste des influenceurs du graphe non orienté connexe $G$. Pour l'optimisation, le calcul d'une excentricité doit s'arrêter dès qu'elle dépasse la plus petite excentricité déjà trouvée.</p>
  <p><i>Exemple d'application avec ${name} le graphe de la figure ${ctx.f} :</i></p>${cbox(['>>> influencers(G3)', vec(c.c)])}`;
  const co = `<p>Excentricités : ${vec(c.ecc)}, rayon ${c.r}.</p>
<pre class="py"><code>def __eccentricity(G, s, excMin):
    """retourne min(ecc(s), excMin + 1) : le parcours largeur
    s'arrête dès qu'un sommet est à une distance &gt; excMin"""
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
    return L</code></pre>`;
  return { t: 'Influencers', pts: 5, en, co };
},
function fakeEx(ctx) {
  const G = randConnected(10, ri(3, 4)), name = 'G3', s0 = center(G).ecc.indexOf(center(G).D), t0 = 5, d = distFrom(G, s0);
  const en = `<p>Les graphes représentent des réseaux sociaux. Lorsqu'une personne lit un message pour la première fois, elle l'envoie à son tour à tous ses amis.</p>
  <p>Une nouvelle information publiée se voit attribuer un « indice de fiabilité » <i>truth</i> $&gt;2$. À chaque fois que l'information est transmise, elle est modifiée et perd 1 point de fiabilité. Si une personne reçoit l'information de plusieurs personnes, elle ne tient compte que de la première. Une information est une <b>fake news</b> si elle a perdu 50 % ou plus de son indice de fiabilité.</p>
  <p>Par exemple dans le graphe ${name}, si le sommet ${s0} publie une information d'indice ${t0}, les sommets à la distance 3 ou plus la reçoivent avec un indice d'au plus 2 : ${vec(fakenews(G, s0, t0))} reçoivent une fake news.</p>${sfig(ctx, G, name)}
  <p>Écrire la fonction <code>fakenews(G, src, truth)</code> qui retourne la liste, en ordre croissant, des sommets du graphe non orienté connexe $G$ qui ont reçu une « fake news » à partir d'une information d'indice de fiabilité <i>truth</i> publiée par <i>src</i>.</p>
  <p><i>Exemples d'applications avec ${name} le graphe de la figure ${ctx.f} :</i></p>${cbox(['>>> for truth in range(3, 9):', `        print(truth, "=>", fakenews(G3, ${s0}, truth))`, '', ...range(3, 9).map(t => `${t} => ${vec(fakenews(G, s0, t))}`)])}`;
  const co = `${dash(['Première réception = plus courte chaîne : l\'indice perdu est la distance $d$. Fake news ⇔ $2d\\ge truth$.', 'Optimisation : on ne développe pas les sommets au-delà de <code>(truth + 1) // 2 - 1</code> ; le graphe étant connexe, les sommets non atteints sont exactement la réponse.'])}
<pre class="py"><code>def fakenews(G, src, truth):
    limit = (truth + 1) // 2           # 1re distance « fake »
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
    return L</code></pre>`;
  return { t: 'Fake News', pts: 5, en, co };
},
];

function genAnnale() {
  const ctx = { f: 0 };
  ANNALE = { day: ri(14, 19), ex: [exUF(), pick(DFSX)(ctx), pick(BFSX)(ctx)] };
}
function annHead(Y, cor) { return `<div class="shd"><div><b>Algorithmique</b><br><span class="sc">${cor ? 'Correction ' : ''}Partiel n<sup>o</sup> 3 (P3)</span> – <i>${ANNALE.day} décembre ${Y} - 9 : 30</i></div><div style="text-align:right"><span class="sc">Info-spé - S3</span><br><span class="sc">Epita</span></div></div>`; }
const COVER = (Y) => `<div class="sheet cover"><div class="ct">Algorithmique</div><div class="ct2">Partiel n<sup>o</sup> 3 (P3)</div><div class="ct4 sc">Info-spé - S3</div><div class="ct4 sc" style="margin-top:1mm">Epita</div><div class="ct4" style="font-weight:normal"><i>${ANNALE.day} décembre ${Y} - 9 : 30</i></div>
<div class="consignes"><div class="cst"><b>Consignes (à lire) :</b></div>
<ul class="box2"><li>Vous devez répondre sur <b>les feuilles de réponses prévues à cet effet</b>.${dash(['Aucune autre feuille ne sera ramassée (gardez vos brouillons pour vous).', 'Répondez dans les espaces prévus, <b>les réponses en dehors ne seront pas corrigées</b> : utilisez des brouillons !', 'Ne séparez pas les feuilles à moins de pouvoir les ré-agrafer pour les rendre.', 'Aucune réponse au crayon de papier ne sera corrigée.'])}</li>
<li>La présentation est notée en moins, c'est-à-dire que vous êtes noté sur 20 et que les points de présentation (2 au maximum) sont retirés de cette note.</li>
<li><b>Le code :</b>${dash(['Tout code doit être écrit dans le langage <code>Python</code> (pas de C, <span class="sc">Caml</span>, <span class="sc">Algo</span> ou autre).', '<b>Tout code <code>Python</code> non indenté ne sera pas corrigé.</b>', 'Tout ce dont vous avez besoin (classes, fonctions, méthodes) est indiqué dans l\'énoncé !', 'Vous pouvez également écrire vos propres fonctions auxiliaires, dans ce cas <b>elles doivent être documentées</b> (on doit savoir ce qu\'elles font).', 'Comme d\'habitude l\'optimisation est notée. Si vous écrivez des fonctions non optimisées, vous serez noté sur moins de points.<sup>1</sup>'])}</li>
<li>Durée : 2h00</li></ul></div><div class="fn">1. Des fois, il vaut mieux moins de points que pas de points.</div></div>`;
function renderAnnale(mode) {
  if (!ANNALE) genAnnale(); const Y = $('#annY').value || '2026', cor = mode === 'cor';
  let h = cor ? '' : COVER(Y);
  ANNALE.ex.forEach((e, i) => { h += `<div class="sheet">${annHead(Y, cor)}${cor && i === 0 ? '<div class="cortitle">Correction du partiel P3</div>' : ''}<h3 class="exh">Exercice ${i + 1} (${e.t} – <i>${ptsTxt(e.pts)} points</i>)</h3><div class="exen">${e.en}</div>${cor ? '<div class="exco"><div class="cot">Solution</div>' + e.co + '</div>' : ''}</div>`; });
  if (!cor) h += ANNEXE;
  const doc = $('#annaleDoc'); doc.innerHTML = h; hlCode(doc); renderMath(doc); fitSheets();
}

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
  for (const f of [simInit, hmInit, renderEx, renderPast, annKindInit, renderQcm, () => { $('#qcmReset').onclick = renderQcm; }, fcInit, annInit]) { try { f(); } catch (e) { console.error(e); } }
  const h = (location.hash || '').slice(1); if (h && $('#' + h) && $('#' + h).classList.contains('tab')) showTab(h);
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init); else init();
