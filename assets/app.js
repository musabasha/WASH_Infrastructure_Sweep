/* WASH Infrastructure Sweep dashboard – plain JS, no build step */
(function () {
  const W = window.WASH, C = W.cols, Dct = W.dict, N = C.k.length;
  const val = (k, i) => (C[k][i] < 0 ? null : Dct[k][C[k][i]]);
  const recs = [];
  for (let i = 0; i < N; i++) {
    recs.push({
      s: val('s', i), l: val('l', i), st: val('st', i), m: val('m', i), k: val('k', i),
      wt: val('wt', i), f: val('f', i), ct: val('ct', i), da: val('da', i), py: val('py', i),
      hd: val('hd', i), pol: val('pol', i), hw: val('hw', i), hwf: val('hwf', i), g: val('g', i),
      lk: val('lk', i), cl: val('cl', i), lt: val('lt', i), n: C.n[i], nf: C.nf[i],
      la: C.la[i], lo: C.lo[i]
    });
  }
  const IMPROVED = new Set(['Hand pump', 'Motorised (generator/grid)', 'Solar borehole', 'Piped / tap stand']);
  const STATUS = [
    { key: 'F', label: 'Fully functional', css: 'var(--good)' },
    { key: 'P', label: 'Partially functional', css: 'var(--warning)' },
    { key: 'N', label: 'Not functional', css: 'var(--critical)' }
  ];
  const fmt = n => n.toLocaleString('en-US');
  const pct = (a, b) => (b ? (100 * a / b) : NaN);
  const p1 = v => (isNaN(v) ? '–' : v.toFixed(v >= 10 || v === 0 ? 0 : 1) + '%');
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

  /* ---------- theme ---------- */
  const root = document.documentElement;
  try { const t = localStorage.getItem('washTheme'); if (t) root.dataset.theme = t; } catch (e) {}
  document.getElementById('themeBtn').onclick = () => {
    const dark = root.dataset.theme ? root.dataset.theme === 'dark' : matchMedia('(prefers-color-scheme: dark)').matches;
    root.dataset.theme = dark ? 'light' : 'dark';
    try { localStorage.setItem('washTheme', root.dataset.theme); } catch (e) {}
    drawMap();
  };
  const cssVar = n => getComputedStyle(document.querySelector('.viz-root')).getPropertyValue(n).trim();

  /* ---------- tooltip ---------- */
  const tip = document.getElementById('tip');
  function showTip(e, html) { tip.innerHTML = html; tip.hidden = false; moveTip(e); }
  function moveTip(e) {
    const r = tip.getBoundingClientRect();
    let x = e.clientX + 14, y = e.clientY + 14;
    if (x + r.width > innerWidth - 8) x = e.clientX - r.width - 14;
    if (y + r.height > innerHeight - 8) y = e.clientY - r.height - 14;
    tip.style.left = x + 'px'; tip.style.top = y + 'px';
  }
  function hideTip() { tip.hidden = true; }
  document.addEventListener('mousemove', e => { if (!tip.hidden) moveTip(e); });

  /* ---------- filters ---------- */
  const fState = document.getElementById('fState'), fLga = document.getElementById('fLga'), fSet = document.getElementById('fSet');
  const uniq = (arr) => [...new Set(arr.filter(Boolean))].sort();
  function fillSel(sel, items, allLabel) {
    const cur = sel.value;
    sel.innerHTML = `<option value="">${allLabel}</option>` + items.map(x => `<option>${esc(x)}</option>`).join('');
    if (items.includes(cur)) sel.value = cur;
  }
  fillSel(fState, uniq(recs.map(r => r.s)), 'All states');
  function refreshLga() { fillSel(fLga, uniq(recs.filter(r => !fState.value || r.s === fState.value).map(r => r.l)), 'All LGAs'); }
  refreshLga();
  fillSel(fSet, uniq(recs.map(r => r.st)), 'All locations');
  fState.onchange = () => { refreshLga(); render(); };
  fLga.onchange = render; fSet.onchange = render;
  document.getElementById('fReset').onclick = () => { fState.value = ''; refreshLga(); fLga.value = ''; fSet.value = ''; render(); };

  const months = uniq(recs.map(r => r.m));
  const mname = m => new Date(m + '-01T00:00').toLocaleString('en-GB', { month: 'short', year: 'numeric' });
  document.getElementById('period').textContent = `${mname(months[0])} – ${mname(months[months.length - 1])}`;

  const filtered = () => recs.filter(r => (!fState.value || r.s === fState.value) && (!fLga.value || r.l === fLga.value) && (!fSet.value || r.st === fSet.value));

  /* ---------- chart helpers ---------- */
  // stacked 100% row: parts = [{label,css,value}]
  function stackRows(el, rows, opts = {}) {
    if (!rows.length) { el.innerHTML = '<div class="empty">No records for this selection.</div>'; return; }
    el.innerHTML = rows.map((r, ri) => {
      const tot = r.parts.reduce((a, p) => a + p.value, 0);
      const segs = r.parts.filter(p => p.value > 0).map(p => `<div class="seg-f" style="width:${100 * p.value / tot}%;background:${p.css}"></div>`).join('');
      const head = r.parts.find(p => p.key === (opts.headKey || 'N'));
      return `<div class="row${tot < 10 ? ' small-n' : ''}" data-i="${ri}"><div class="rl" title="${esc(r.label)}">${esc(r.label)}</div>
        <div class="track">${segs}</div><div class="rv">${p1(pct(head ? head.value : 0, tot))} <small>n=${fmt(tot)}</small></div></div>`;
    }).join('');
    el.querySelectorAll('.row').forEach(rowEl => {
      const r = rows[+rowEl.dataset.i], tot = r.parts.reduce((a, p) => a + p.value, 0);
      rowEl.onmouseenter = e => showTip(e, `<b>${esc(r.label)}</b>` + r.parts.map(p =>
        `<div class="k"><span><i style="background:${p.css}"></i>${p.label}</span><span>${fmt(p.value)} (${p1(pct(p.value, tot))})</span></div>`).join('') +
        `<div class="k"><span>Total ${opts.unit || 'records'}</span><span>${fmt(tot)}</span></div>`);
      rowEl.onmouseleave = hideTip;
    });
  }
  // simple % bar rows: [{label, num, den, note}]
  function pctRows(el, rows, opts = {}) {
    rows = rows.filter(r => r.den > 0);
    if (!rows.length) { el.innerHTML = '<div class="empty">No records for this selection.</div>'; return; }
    el.innerHTML = rows.map((r, ri) => {
      const v = pct(r.num, r.den);
      return `<div class="row${r.den < 10 ? ' small-n' : ''}" data-i="${ri}"><div class="rl" title="${esc(r.label)}">${esc(r.label)}</div>
        <div class="track"><div class="bar" style="width:${v}%;background:${opts.css || 'var(--series-1)'}"></div></div>
        <div class="rv">${p1(v)} <small>n=${fmt(r.den)}</small></div></div>`;
    }).join('');
    el.querySelectorAll('.row').forEach(rowEl => {
      const r = rows[+rowEl.dataset.i];
      rowEl.onmouseenter = e => showTip(e, `<b>${esc(r.label)}</b><div class="k"><span>${opts.numLabel || 'Yes'}</span><span>${fmt(r.num)}</span></div>
        <div class="k"><span>${opts.denLabel || 'Answered'}</span><span>${fmt(r.den)}</span></div><div class="k"><span>Share</span><span>${p1(pct(r.num, r.den))}</span></div>` +
        (r.den < 10 ? '<div style="margin-top:4px;color:var(--text-secondary)">Fewer than 10 facilities – interpret with care</div>' : ''));
      rowEl.onmouseleave = hideTip;
    });
  }
  const statusLegend = () => STATUS.map(s => `<span><i style="background:${s.css}"></i>${s.label}</span>`).join('');
  document.querySelectorAll('.status-legend').forEach(el => el.innerHTML = statusLegend());

  function count(arr, fn) { let c = 0; for (const r of arr) if (fn(r)) c++; return c; }
  function yesShare(arr, key, yes = 'yes') { const a = arr.filter(r => r[key] != null && r[key] !== 'unable_confirm'); return { num: count(a, r => r[key] === yes), den: a.length }; }

  /* ---------- render ---------- */
  let current = [];
  function render() {
    const R = filtered(); current = R;
    const WP = R.filter(r => r.k === 'W'), LT = R.filter(r => r.k === 'L'), X = R.filter(r => r.k === 'X');
    const WPi = WP.filter(r => IMPROVED.has(r.wt) && r.f);
    document.getElementById('nrec').textContent = `${fmt(R.length)} records`;
    const parts = [fState.value, fLga.value, fSet.value].filter(Boolean);
    document.getElementById('fNote').textContent = parts.length ? 'Showing: ' + parts.join(' · ') : 'Showing all records';

    // KPIs
    const stalls = LT.reduce((a, r) => a + r.n, 0), nfStalls = LT.reduce((a, r) => a + r.nf, 0);
    const hw = yesShare(LT, 'hw'), ct = yesShare(WP, 'ct');
    const hwfun = { num: count(LT, r => r.hwf === 'yes'), den: count(LT, r => r.hw != null) };
    const wNF = pct(count(WPi, r => r.f === 'N'), WPi.length), lNF = pct(nfStalls, stalls);
    const flag = v => v >= 30 ? '<span class="flag" style="color:var(--critical)">▲ High</span>' : '';
    const kp = [
      { lab: 'Water points mapped', val: fmt(WP.length), ctx: `${fmt(WPi.length)} boreholes &amp; taps` },
      { lab: 'Boreholes &amp; taps not functional', val: p1(wNF), ctx: `${fmt(count(WPi, r => r.f === 'N'))} of ${fmt(WPi.length)} · ${p1(pct(count(WPi, r => r.f === 'P'), WPi.length))} partially ${flag(wNF)}` },
      { lab: 'Latrine stalls mapped', val: fmt(stalls), ctx: `in ${fmt(LT.length)} latrines / blocks` },
      { lab: 'Latrine stalls not functional', val: p1(lNF), ctx: `${fmt(nfStalls)} of ${fmt(stalls)} ${flag(lNF)}` },
      { lab: 'Latrines with handwashing station', val: p1(pct(hw.num, hw.den)), ctx: `${p1(pct(hwfun.num, hwfun.den))} have one with water + soap/ash` },
      { lab: 'Water points with a caretaker', val: p1(pct(ct.num, ct.den)), ctx: `${fmt(ct.num)} of ${fmt(ct.den)}` },
      { lab: 'Sites with no water point or latrine', val: fmt(X.length), ctx: 'communities / places reporting none' }
    ];
    document.getElementById('kpis').innerHTML = kp.map(k => `<div class="kpi"><div class="lab">${k.lab}</div><div class="val">${k.val}</div><div class="ctx">${k.ctx}</div></div>`).join('');

    // functionality by water source type
    const types = ['Hand pump', 'Motorised (generator/grid)', 'Solar borehole', 'Piped / tap stand', 'Protected well', 'Unprotected well', 'Other'];
    stackRows(document.getElementById('cWtype'), types.map(t => {
      const a = WP.filter(r => r.wt === t && r.f);
      return { label: t, parts: STATUS.map(s => ({ ...s, value: count(a, r => r.f === s.key) })) };
    }).filter(r => r.parts.some(p => p.value)), { unit: 'water points' });

    // by LGA (water)
    const lgas = uniq(R.map(r => r.l));
    const byL = lgas.map(l => {
      const a = WPi.filter(r => r.l === l);
      return { label: l, parts: STATUS.map(s => ({ ...s, value: count(a, r => r.f === s.key) })) };
    }).filter(r => r.parts.some(p => p.value));
    byL.sort((a, b) => pct(b.parts[2].value, b.parts.reduce((x, p) => x + p.value, 0)) - pct(a.parts[2].value, a.parts.reduce((x, p) => x + p.value, 0)));
    stackRows(document.getElementById('cWlga'), byL, { unit: 'boreholes & taps' });

    // by LGA (latrine stalls)
    const byLL = lgas.map(l => {
      const a = LT.filter(r => r.l === l), n = a.reduce((x, r) => x + r.n, 0), nf = a.reduce((x, r) => x + r.nf, 0);
      return { label: l, parts: [{ key: 'F', label: 'Functional stalls', css: 'var(--good)', value: n - nf }, { key: 'N', label: 'Not functional stalls', css: 'var(--critical)', value: nf }] };
    }).filter(r => r.parts[0].value + r.parts[1].value > 0);
    byLL.sort((a, b) => pct(b.parts[1].value, b.parts[0].value + b.parts[1].value) - pct(a.parts[1].value, a.parts[0].value + a.parts[1].value));
    stackRows(document.getElementById('cLlga'), byLL, { unit: 'stalls' });

    // water access
    const acc = [
      ['Has a caretaker', yesShare(WP, 'ct')],
      ['Accessible to people with disabilities', yesShare(WP, 'da')],
      ['Users pay to collect water', yesShare(WP, 'py')],
      ['Latrine within 15 m (contamination risk)', yesShare(WP, 'pol')]
    ].map(([label, s]) => ({ label, ...s }));
    pctRows(document.getElementById('cWacc'), acc);

    // latrine quality
    const q = [
      ['Has a handwashing station', yesShare(LT, 'hw')],
      ['Handwashing with water + soap/ash', { num: count(LT, r => r.hwf === 'yes'), den: count(LT, r => r.hw != null) }],
      ['Gender-marked', yesShare(LT, 'g')],
      ['Lockable from inside', { num: count(LT, r => r.lk === 'yes'), den: count(LT, r => r.lk && r.lk !== 'unable_confirm') }],
      ['Lit inside', yesShare(LT, 'lt')],
      ['Clean', { num: count(LT, r => r.cl === 'clean'), den: count(LT, r => r.cl && r.cl !== 'unable_confirm') }],
      ['Accessible to people with disabilities', yesShare(LT, 'da')]
    ].map(([label, s]) => ({ label, ...s }));
    pctRows(document.getElementById('cLq'), q, { numLabel: 'Meets standard', denLabel: 'Latrines assessed' });

    // by setting
    const sets = uniq(R.map(r => r.st));
    const sw = sets.map(s => { const a = WPi.filter(r => r.st === s); return { label: s, num: count(a, r => r.f === 'N'), den: a.length }; }).sort((a, b) => pct(b.num, b.den) - pct(a.num, a.den));
    pctRows(document.getElementById('cSetW'), sw, { css: 'var(--critical)', numLabel: 'Not functional', denLabel: 'Boreholes & taps' });
    const sl = sets.map(s => { const a = LT.filter(r => r.st === s); return { label: s, num: a.reduce((x, r) => x + r.nf, 0), den: a.reduce((x, r) => x + r.n, 0) }; }).sort((a, b) => pct(b.num, b.den) - pct(a.num, a.den));
    pctRows(document.getElementById('cSetL'), sl, { css: 'var(--critical)', numLabel: 'Not functional stalls', denLabel: 'Stalls' });

    // pumping hours (ordinal sequential ramp)
    const HRS = [
      { key: '3_hours', label: 'Under 3 h', css: '#cce3fd' }, { key: '5_hours', label: '3–5 h', css: '#84b9f3' },
      { key: '8_hours', label: '5–10 h', css: '#2370cd' }, { key: '10_hours', label: 'Over 10 h', css: '#0e3d7e' }];
    document.getElementById('hrsLegend').innerHTML = HRS.map(h => `<span><i style="background:${h.css}"></i>${h.label}</span>`).join('');
    stackRows(document.getElementById('cHrs'), ['Hand pump', 'Motorised (generator/grid)', 'Solar borehole'].map(t => {
      const a = WP.filter(r => r.wt === t && r.hd);
      return { label: t, parts: HRS.map(h => ({ ...h, value: count(a, r => r.hd === h.key) })) };
    }).filter(r => r.parts.some(p => p.value)), { headKey: '3_hours', unit: 'pumps' });
    document.querySelector('#cHrs').closest('.card').querySelector('.cap').innerHTML =
      'Hours a day the pump runs in the dry season, by borehole type. Used as a proxy for yield. The right-hand figure is the share running <b>under 3 hours</b>.';

    table(R);
    drawMap();
  }

  /* ---------- LGA table ---------- */
  let tableRows = [], sortKey = null, sortDir = -1;
  const COLS = [
    ['State', 'state'], ['LGA', 'lga'], ['Water points', 'wp'], ['Boreholes & taps', 'wpi'], ['% not functional', 'wnf', 1], ['% partially', 'wpf', 1],
    ['% with caretaker', 'ct', 1], ['Latrines', 'lt'], ['Stalls', 'st'], ['% stalls not functional', 'lnf', 1], ['% with handwashing', 'hw', 1], ['No WP / latrine', 'x']];
  function summarise(a, state, lga) {
    const WP = a.filter(r => r.k === 'W'), WPi = WP.filter(r => IMPROVED.has(r.wt) && r.f), LT = a.filter(r => r.k === 'L');
    const st = LT.reduce((x, r) => x + r.n, 0), nf = LT.reduce((x, r) => x + r.nf, 0), c = yesShare(WP, 'ct'), h = yesShare(LT, 'hw');
    return { state, lga, wp: WP.length, wpi: WPi.length, wnf: pct(count(WPi, r => r.f === 'N'), WPi.length), wpf: pct(count(WPi, r => r.f === 'P'), WPi.length),
      ct: pct(c.num, c.den), lt: LT.length, st, lnf: pct(nf, st), hw: pct(h.num, h.den), x: count(a, r => r.k === 'X') };
  }
  function table(R) {
    const keys = uniq(R.map(r => r.s + '|' + r.l));
    tableRows = keys.map(k => { const [s, l] = k.split('|'); return summarise(R.filter(r => r.s === s && r.l === l), s, l); });
    if (sortKey) tableRows.sort((a, b) => ((a[sortKey] > b[sortKey]) - (a[sortKey] < b[sortKey])) * sortDir);
    const tot = summarise(R, 'Total', '');
    const cell = (r, c) => c[2] ? p1(r[c[1]]) : (typeof r[c[1]] === 'number' ? fmt(r[c[1]]) : esc(r[c[1]]));
    document.getElementById('tLga').innerHTML =
      `<thead><tr>${COLS.map(c => `<th data-k="${c[1]}" scope="col">${c[0]}${sortKey === c[1] ? (sortDir < 0 ? ' ▾' : ' ▴') : ''}</th>`).join('')}</tr></thead><tbody>` +
      tableRows.map(r => `<tr>${COLS.map(c => `<td>${cell(r, c)}</td>`).join('')}</tr>`).join('') +
      `<tr class="tot">${COLS.map(c => `<td>${cell(tot, c)}</td>`).join('')}</tr></tbody>`;
    document.querySelectorAll('#tLga th').forEach(th => th.onclick = () => {
      const k = th.dataset.k; sortDir = sortKey === k ? -sortDir : -1; sortKey = k; table(current);
    });
    tableRows.push(tot);
  }
  document.getElementById('dlCsv').onclick = () => {
    const lines = [COLS.map(c => '"' + c[0] + '"').join(',')].concat(tableRows.map(r => COLS.map(c => {
      const v = r[c[1]]; return typeof v === 'number' ? (isNaN(v) ? '' : (c[2] ? v.toFixed(1) : v)) : '"' + v + '"';
    }).join(',')));
    const a = document.createElement('a');
    a.href = URL.createObjectURL(new Blob([lines.join('\n')], { type: 'text/csv' }));
    a.download = 'wash_sweep_lga_summary.csv'; a.click();
  };

  /* ---------- map ---------- */
  let map, layer, tiles, tileMode, mapLayer = 'W';
  const STC = { F: '--good', P: '--warning', N: '--critical' };
  function drawMap() {
    if (!window.L) { document.getElementById('map').innerHTML = '<div class="empty" style="padding:16px">Map library could not load.</div>'; return; }
    if (!map) {
      map = L.map('map', { preferCanvas: true, scrollWheelZoom: false }).setView([12.0, 12.2], 7);
    }
    const dark = cssVar('color-scheme') === 'dark' || getComputedStyle(document.querySelector('.viz-root')).colorScheme === 'dark';
    const mode = dark ? 'dark_all' : 'light_all';
    if (mode !== tileMode) {
      if (tiles) tiles.remove();
      tiles = L.tileLayer('https://{s}.basemaps.cartocdn.com/' + mode + '/{z}/{x}/{y}{r}.png', {
        attribution: '&copy; OpenStreetMap contributors &copy; CARTO', maxZoom: 18 }).addTo(map);
      tileMode = mode;
    }
    if (layer) layer.remove();
    const ring = cssVar('--surface-1') || '#fff';
    const pts = current.filter(r => r.k === mapLayer && r.la != null && r.f);
    layer = L.layerGroup(pts.map(r => {
      const m = L.circleMarker([r.la, r.lo], { radius: 4, weight: 1, color: ring, fillColor: cssVar(STC[r.f]), fillOpacity: .9 });
      const st = STATUS.find(s => s.key === r.f).label;
      m.bindTooltip(`<b>${r.k === 'W' ? esc(r.wt) : 'Latrine' + (r.n > 1 ? ' block (' + r.n + ' stalls)' : '')}</b><br>${st}${r.k === 'L' && r.nf ? ' – ' + r.nf + ' stall(s) not functional' : ''}<br>${esc(r.l)} · ${esc(r.st)}`);
      return m;
    })).addTo(map);
    document.getElementById('mapLegend').innerHTML = statusLegend() + `<span>· ${fmt(pts.length)} ${mapLayer === 'W' ? 'water points' : 'latrines'} with GPS</span>`;
    if (pts.length && (fState.value || fLga.value)) {
      const b = L.latLngBounds(pts.map(r => [r.la, r.lo])); map.fitBounds(b.pad(0.05), { maxZoom: 12 });
    } else if (!fState.value && !fLga.value) map.setView([12.0, 12.2], 7);
  }
  document.querySelectorAll('.segb').forEach(b => b.onclick = () => {
    document.querySelectorAll('.segb').forEach(x => x.classList.toggle('on', x === b)); mapLayer = b.dataset.layer; drawMap();
  });

  render();
})();
