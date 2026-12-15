/* 여주 디지털 생태지도 — 지도·목록·상세 창 */
{
const root = document.getElementById('eco');
const B = (root.dataset.base || '.').replace(/\/$/, '');
const D = window.ECO;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const RN = Object.fromEntries(D.regions.map(r => [r.id, r.name]));
const img = (p) => `${B}/img/${p}`;
const recsOf = id => D.records.filter(r => r.region === id);
const pad = n => String(n).padStart(2, '0');
const rangeTxt = a => {
  if (!a || !a.length) return '';
  const run = a.every((v, i) => i === 0 || v === a[i-1] + 1);
  return (run && a.length > 2 ? `${a[0]}∼${a[a.length-1]}` : a.join(', ')) + '영역';
};
const fills = ['#cfe3c0','#bcd9ad','#d9e9c9','#c4dfb3','#b2d3a2','#d3e6c2','#c9e0b8','#bfdcb0','#d6e8c6','#c1ddb1','#cde2bd','#b8d7a9'];

/* 상세 창 */
const dlg = document.getElementById('eco-dlg');
const dbody = dlg.querySelector('.dc');
dlg.addEventListener('click', e => { if (e.target === dlg || e.target.closest('.x')) dlg.close(); });
function openRecord(id) {
  const r = D.records.find(x => x.id === id); if (!r) return;
  dlg.className = 'eco-dlg';
  const rel = r.related && D.records.find(x => x.id === r.related);
  dbody.innerHTML = `
    <div class="dh"><small>${esc(RN[r.region])} · 조사 기록</small>
      <h2>${esc(r.name)}${r.sub ? `<span>(${esc(r.sub)})</span>` : ''}${r.en ? `<span>${esc(r.en)}</span>` : ''}</h2>
      <button class="x" aria-label="닫기">×</button></div>
    <div class="db">
      <img src="${img('species/' + r.photo + '.webp')}" alt="${esc(r.name)} 서식처 위성사진과 현장 사진" width="1000" height="364" data-pic="${img('species/' + r.photo + '.webp')}" data-cap="${esc(r.name)} · ${esc(r.habitat)}" style="cursor:zoom-in">
      <dl>
        <dt>서식처</dt><dd>${esc(r.habitat)}</dd>
        <dt>위치(지번)</dt><dd>${r.address.map(esc).join('<br>')}</dd>
        <dt>조사자</dt><dd>${esc(r.surveyor)}</dd>
        ${r.tag ? `<dt>구분</dt><dd>${esc(r.tag)}</dd>` : ''}
      </dl>
      <h3>소개</h3>
      ${r.lead ? `<p class="lead2">${esc(r.lead)}</p>` : ''}
      ${r.intro.map(p => `<p>${esc(p)}</p>`).join('')}
      <p class="src">${esc(r.source)}</p>
      ${r.status ? `<h3>현황 및 보완사항</h3><div class="stat"><ul>${r.status.map(s => `<li>${esc(s)}</li>`).join('')}</ul></div>` : ''}
      <div class="acts">
        <a href="${esc(r.link)}" target="_blank" rel="noopener">서식처 찾아가기 (지도)</a>
        ${rel ? `<button data-rec="${rel.id}">${esc(rel.sub)} ${esc(rel.name)} 보기</button>` : ''}
      </div>
    </div>`;
  if (!dlg.open) dlg.showModal();
  dlg.focus();
  dlg.scrollTop = 0;
}
function openPic(src, cap) {
  dlg.className = 'eco-dlg pic';
  dbody.innerHTML = `<button class="x" aria-label="닫기">×</button>
    <div class="zv"><img src="${src}" alt="${esc(cap)}" draggable="false"></div>
    <div class="zc"><button data-zm="-" aria-label="축소">−</button><span class="zp">100%</span><button data-zm="+" aria-label="확대">+</button><button data-zm="0">원래대로</button></div>
    <p>${esc(cap)}</p><p class="zh">Ctrl + 마우스 휠로 확대·축소 · 끌어서 이동 · 두 번 눌러 확대 (폰은 두 손가락으로)</p>`;
  if (!dlg.open) dlg.showModal();
  dlg.focus();
  zoomer(dbody.querySelector('.zv'), dbody.querySelector('.zp'));
}
function zoomer(vp, label) {
  const im = vp.querySelector('img');
  let s = 1, tx = 0, ty = 0;
  const pts = new Map(); let last = null, pinch = null;
  const apply = () => {
    const w = vp.clientWidth, h = vp.clientHeight;
    tx = Math.min(0, Math.max(w - w * s, tx)); ty = Math.min(0, Math.max(h - h * s, ty));
    im.style.transform = `translate(${tx}px,${ty}px) scale(${s})`;
    label.textContent = Math.round(s * 100) + '%';
    vp.classList.toggle('zoomed', s > 1);
  };
  const zoomAt = (ns, px, py) => {
    ns = Math.min(8, Math.max(1, ns));
    tx = px - (px - tx) * (ns / s); ty = py - (py - ty) * (ns / s); s = ns; apply();
  };
  const local = e => { const r = vp.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  vp.addEventListener('wheel', e => {
    if (!e.ctrlKey && !e.metaKey && s === 1) return;
    e.preventDefault();
    const [x, y] = local(e);
    if (e.ctrlKey || e.metaKey) zoomAt(s * Math.exp(-e.deltaY * 0.0025), x, y);
    else { tx -= e.deltaX; ty -= e.deltaY; apply(); }
  }, {passive: false});
  vp.addEventListener('dblclick', e => { const [x, y] = local(e); zoomAt(s > 1 ? 1 : 2.5, x, y); });
  vp.addEventListener('pointerdown', e => { vp.setPointerCapture(e.pointerId); pts.set(e.pointerId, local(e)); last = local(e); if (pts.size === 2) { const [a, b] = [...pts.values()]; pinch = {d: Math.hypot(a[0]-b[0], a[1]-b[1]), s}; } });
  vp.addEventListener('pointermove', e => {
    if (!pts.has(e.pointerId)) return;
    const p = local(e); pts.set(e.pointerId, p);
    if (pts.size === 2 && pinch) {
      const [a, b] = [...pts.values()];
      zoomAt(pinch.s * Math.hypot(a[0]-b[0], a[1]-b[1]) / pinch.d, (a[0]+b[0]) / 2, (a[1]+b[1]) / 2);
    } else if (pts.size === 1 && last && s > 1) { tx += p[0] - last[0]; ty += p[1] - last[1]; apply(); }
    last = p;
  });
  const up = e => { pts.delete(e.pointerId); if (pts.size < 2) pinch = null; last = pts.size ? [...pts.values()][0] : null; };
  vp.addEventListener('pointerup', up); vp.addEventListener('pointercancel', up);
  dbody.querySelector('.zc').addEventListener('click', e => {
    const b = e.target.closest('[data-zm]'); if (!b) return;
    const c = [vp.clientWidth / 2, vp.clientHeight / 2];
    if (b.dataset.zm === '0') { s = 1; tx = ty = 0; apply(); } else zoomAt(s * (b.dataset.zm === '+' ? 1.5 : 1 / 1.5), ...c);
  });
  apply();
}
root.addEventListener('click', e => {
  const t = e.target.closest('[data-rec],[data-pic],[data-go],[data-region],[data-zone]');
  if (!t) return;
  if (t.dataset.rec) return openRecord(t.dataset.rec);
  if (t.dataset.pic) return openPic(t.dataset.pic, t.dataset.cap || '');
  if (t.dataset.zone) { if (t.closest('svg')) select('namhan'); selectZone(+t.dataset.zone, !!t.dataset.go); }
  if (t.dataset.region) select(t.dataset.region, true);
  if (t.dataset.go) { if (dlg.open) dlg.close(); const g = t.dataset.go; if (g === 'donghak' || g === 'jurok') { tab(g); document.getElementById('special').scrollIntoView({behavior:'smooth'}); } else document.getElementById(g)?.scrollIntoView({behavior:'smooth'}); }
});

/* 기록 카드 */
document.getElementById('eco-cards').innerHTML = D.records.map(r => `
  <button class="eco-card" data-rec="${r.id}">
    <img src="${img('thumbs/' + r.photo + '.webp')}" alt="" loading="lazy" width="480" height="360">
    <div><em${r.tag ? ' class="red"' : ''}>${esc(r.tag ? '멸종위기' : RN[r.region])}</em>${r.tag ? `<em>${esc(RN[r.region])}</em>` : ''}
    <b>${esc(r.name)}${r.sub ? ` <small style="font-size:14px;color:#5b6660">(${esc(r.sub)})</small>` : ''}</b>
    <span>${esc(r.habitat)}</span></div>
  </button>`).join('');

/* 갤러리 */
function gallery(key, elId) {
  const g = D.galleries[key];
  document.getElementById(elId).innerHTML = g.items.map(([n, z], i) => {
    const src = img(`${key}/${pad(i+1)}.webp`);
    return `<button class="eco-ph" data-pic="${src}" data-cap="${esc(n)}" ${z ? `data-z="${z.join(',')}"` : ''}>
      <img src="${src}" alt="${esc(n)}" loading="lazy" width="300" height="300"><b>${esc(n)}</b>${z ? `<span>${rangeTxt(z)} 서식</span>` : ''}</button>`;
  }).join('');
}
gallery('namhan', 'eco-gal-namhan');
gallery('donghak', 'eco-gal-donghak');
gallery('jurok', 'eco-gal-jurok');

/* 특별 조사지 탭 */
const tabs = [...document.querySelectorAll('.eco-tabs [role=tab]')];
function tab(id) {
  tabs.forEach(b => { const on = b.getAttribute('aria-controls') === id; b.setAttribute('aria-selected', String(on)); b.tabIndex = on ? 0 : -1; document.getElementById(b.getAttribute('aria-controls')).hidden = !on; });
}
tabs.forEach((b, i) => {
  b.addEventListener('click', () => tab(b.getAttribute('aria-controls')));
  b.addEventListener('keydown', e => { if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return; const n = tabs[(i + (e.key === 'ArrowRight' ? 1 : tabs.length - 1)) % tabs.length]; tab(n.getAttribute('aria-controls')); n.focus(); });
});
tab('donghak');

/* 남한강 영역 */
const zoneBox = document.getElementById('eco-zones');
zoneBox.innerHTML = D.zones.map(z => `<button class="eco-zone" data-zone="${z.n}" aria-pressed="false"><i>${z.n}</i><div><b>${esc(z.name)}</b><span>${esc(z.coord)}</span></div></button>`).join('');
let curZone = 0;
function selectZone(n, force) {
  curZone = force ? n : (curZone === n ? 0 : n);
  zoneBox.querySelectorAll('.eco-zone').forEach(b => b.setAttribute('aria-pressed', String(+b.dataset.zone === curZone)));
  document.querySelectorAll('#eco-gal-namhan .eco-ph').forEach(p => { p.hidden = curZone && !p.dataset.z.split(',').includes(String(curZone)); });
  const cnt = curZone ? document.querySelectorAll('#eco-gal-namhan .eco-ph:not([hidden])').length : D.galleries.namhan.items.length;
  document.getElementById('eco-zone-note').textContent = curZone ? `${curZone}영역 · ${D.zones[curZone-1].name}에서 관찰된 ${cnt}종` : `6개 영역 전체 ${cnt}종 · 영역을 누르면 그곳의 종만 보입니다`;
  svg && svg.querySelectorAll('.zn').forEach(g => g.classList.toggle('on', +g.dataset.zone === curZone));
}

/* 지도 */
let svg, M;
const chips = document.getElementById('eco-chips');
chips.innerHTML = D.regions.map(r => `<button data-region="${r.id}" aria-pressed="false">${esc(r.name)}</button>`).join('') +
  `<button class="river" data-region="namhan" aria-pressed="false">남한강</button>`;
const panel = document.getElementById('eco-panel');
const overview = panel.innerHTML;

function select(id, fromUser) {
  const same = panel.dataset.cur === id;
  if (same && fromUser) id = '';
  panel.dataset.cur = id;
  chips.querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', String(b.dataset.region === id)));
  if (svg) {
    svg.querySelectorAll('.rg').forEach(p => p.classList.toggle('on', p.dataset.region === id));
    svg.querySelectorAll('.lbl').forEach(t => t.classList.toggle('on', t.dataset.region === id));
    mapBox.classList.toggle('sel', !!id && id !== 'namhan');
  }
  try { history.replaceState(null, '', id ? '#' + id : location.pathname + location.search); } catch (e) {}
  if (!id) { panel.innerHTML = overview; return; }
  if (id === 'namhan') {
    panel.innerHTML = `<div class="ph river"><small>특별 조사 구간</small><h2>남한강</h2></div><div class="pb">
      <p>이포보 하류부터 강천섬까지 남한강을 따라 6개 영역에서 강가 식물을 조사했습니다. 지도의 파란 번호가 각 영역입니다.</p>
      <h3>조사 영역</h3>${D.zones.map(z => `<button class="eco-link r" data-zone="${z.n}" data-go="namhan">${z.n}영역 · ${esc(z.name)}<span>›</span></button>`).join('')}
      <h3>남한강 서식종 ${D.galleries.namhan.items.length}종</h3><button class="eco-link r" data-go="namhan">사진으로 모두 보기<span>›</span></button></div>`;
    return;
  }
  const recs = recsOf(id);
  const zs = (M ? M.zones : []).filter(z => z.reg.includes(RN[id]));
  let extra = '';
  if (id === 'geumsa') extra = `<h3>특별 조사지</h3>
    <button class="eco-link" data-go="donghak">동학의 길 · ${D.galleries.donghak.items.length}종<span>›</span></button>
    <button class="eco-link" data-go="jurok">주록리계곡 · ${D.galleries.jurok.items.length}종<span>›</span></button>`;
  if (zs.length) extra += `<h3>이 지역의 남한강 조사 영역</h3>` + zs.map(z => `<button class="eco-link r" data-zone="${z.n}" data-go="namhan">${z.n}영역 · ${esc(z.name)}<span>›</span></button>`).join('');
  panel.innerHTML = `<div class="ph"><small>여주시 읍·면·동</small><h2>${esc(RN[id])}</h2></div><div class="pb">
    <h3>조사 기록 ${recs.length ? recs.length + '건' : ''}</h3>
    ${recs.length ? recs.map(r => `<button class="eco-rec" data-rec="${r.id}"><img src="${img('thumbs/' + r.photo + '.webp')}" alt="" loading="lazy"><div><b>${esc(r.name)}${r.sub ? ` (${esc(r.sub)})` : ''}</b><span>${esc(r.habitat)}</span></div></button>`).join('')
      : `<div class="eco-empty">아직 등록된 조사 기록이 없습니다. 조사 자료가 모이면 이곳에 추가됩니다.</div>`}
    ${extra}
    <h3>${esc(RN[id])} 생태 일러스트 지도</h3>
    <button class="eco-illus" data-pic="${img('maps/' + id + '.webp')}" data-cap="${esc(RN[id])} 생태 일러스트 지도"><img src="${img('maps/' + id + '.webp')}" alt="${esc(RN[id])} 일러스트 지도" loading="lazy"><span>눌러서 크게 보기</span></button>
  </div>`;
}

const mapBox = document.getElementById('eco-map');
const tip = mapBox.querySelector('.eco-tip');
fetch(`${B}/data/map.json`).then(r => r.json()).then(m => {
  M = m;
  const NS = 'http://www.w3.org/2000/svg';
  const order = Object.fromEntries(D.regions.map((r, i) => [r.id, i]));
  const rd = m.roads;
  const peaks = m.peaks.slice(0, 10).map(p => `<g><path d="M${p.x},${p.y-7}l6,10h-12z" fill="#8a7a55"/><text class="pk" x="${p.x+9}" y="${p.y+4}">${esc(p.n)}</text></g>`).join('');
  const html = `<svg viewBox="0 0 ${m.w} ${m.h}" role="img" aria-label="여주시 읍면동 지도. 읍면동을 누르면 조사 기록이 열립니다.">
    <defs><filter id="sh" x="-5%" y="-5%" width="110%" height="110%"><feDropShadow dx="0" dy="3" stdDeviation="5" flood-color="#153f22" flood-opacity=".25"/></filter></defs>
    <path d="${m.outline}" fill="#fff" filter="url(#sh)"/>
    <g>${m.regions.map(r => `<path class="rg" data-region="${r.id}" d="${r.d}" fill="${fills[order[r.id]]}" stroke="#fff" stroke-width="2" stroke-linejoin="round" tabindex="0" role="button" aria-label="${esc(r.name)}"/>`).join('')}</g>
    <g fill="none" stroke-linecap="round" stroke-linejoin="round" pointer-events="none">
      <path d="${m.streams}" stroke="#8ec3e4" stroke-width=".8" opacity=".8"/>
      ${Object.entries(m.rivers).map(([k, d]) => `<path d="${d}" stroke="#5aa6d6" stroke-width="${k === '남한강' ? 3 : 1.8}"/>`).join('')}
      <path d="${rd.secondary}" stroke="#fff" stroke-width="1.6" opacity=".9"/>
      <path d="${rd.primary}" stroke="#f5d48a" stroke-width="2"/>
      <path d="${rd.trunk}" stroke="#eeb75c" stroke-width="2.2"/>
      <path d="${rd.motorway}" stroke="#e58a54" stroke-width="2.6"/>
      <path d="${m.rail}" stroke="#555" stroke-width="1.4" stroke-dasharray="5 4" opacity=".7"/>
    </g>
    <path d="${m.water}" fill="#6fb2de" stroke="#3b8fc6" stroke-width=".6" pointer-events="none"/>
    <path d="${m.outline}" fill="none" stroke="#1d5e2e" stroke-width="2" stroke-dasharray="7 3 2 3" pointer-events="none"/>
    <g pointer-events="none">${peaks}</g>
    <g>${m.regions.map(r => `<text class="lbl" data-region="${r.id}" x="${r.cx}" y="${r.cy}">${esc(r.name)}</text>`).join('')}</g>
    <g>${m.zones.map(z => `<g class="zn" data-zone="${z.n}" tabindex="0" role="button" aria-label="남한강 ${z.n}영역 ${esc(z.name)}"><circle cx="${z.x}" cy="${z.y}" r="15"/><text x="${z.x}" y="${z.y+6}">${z.n}</text></g>`).join('')}</g>
  </svg>`;
  mapBox.insertAdjacentHTML('afterbegin', html);
  svg = mapBox.querySelector('svg');
  svg.addEventListener('keydown', e => {
    if (e.key !== 'Enter' && e.key !== ' ') return;
    const t = e.target.closest('.rg,.zn'); if (!t) return; e.preventDefault(); t.dispatchEvent(new MouseEvent('click', {bubbles:true}));
  });
  svg.addEventListener('pointermove', e => {
    const t = e.target.closest('.rg,.zn');
    if (!t || e.pointerType === 'touch') { tip.style.opacity = 0; return; }
    const r = mapBox.getBoundingClientRect();
    tip.textContent = t.classList.contains('zn') ? `남한강 ${t.dataset.zone}영역 · ${D.zones[t.dataset.zone-1].name}` : `${RN[t.dataset.region]} · 조사 기록 ${recsOf(t.dataset.region).length}건`;
    tip.style.left = (e.clientX - r.left) + 'px'; tip.style.top = (e.clientY - r.top) + 'px'; tip.style.opacity = 1;
  });
  svg.addEventListener('pointerleave', () => tip.style.opacity = 0);
  const h = location.hash.slice(1);
  if (h && (RN[h] || h === 'namhan')) select(h);
}).catch(() => { mapBox.insertAdjacentHTML('afterbegin', '<p style="padding:40px;text-align:center">지도를 불러오지 못했습니다. 새로고침해 주세요.</p>'); });

selectZone(0);

/* 위로 가기 */
const topBtn = document.getElementById('eco-top');
let topOn = false;
const onScroll = () => {
  const on = window.scrollY > 700;
  if (on === topOn) return; topOn = on;
  if (on) { topBtn.hidden = false; requestAnimationFrame(() => topBtn.classList.add('show')); }
  else { topBtn.classList.remove('show'); setTimeout(() => { if (!topOn) topBtn.hidden = true; }, 200); }
};
window.addEventListener('scroll', onScroll, {passive: true}); onScroll();
topBtn.addEventListener('click', () => {
  const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
  window.scrollTo({top: 0, behavior: reduce ? 'auto' : 'smooth'});
});
}
