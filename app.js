(function () {
const $ = s => document.querySelector(s);
let S = [];
const SB_URL = 'https://kdcpnmdundkqtpqlqlqw.supabase.co', SB_KEY = 'sb_publishable_2auS1pZkFdbqa5o7gO_PqQ_Z3pif1GR';
const sb = supabase.createClient(SB_URL, SB_KEY);
const K = 'ujian140_progress', LK = 'ujian140_login';
const store = {
  get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
  set(k, v) { try { localStorage.setItem(k, v); } catch (e) {} },
  del(k) { try { localStorage.removeItem(k); } catch (e) {} }
};
let P = {}; try { P = JSON.parse(store.get(K) || '{}'); } catch (e) {}
const st = { mode: 'home', no: S.length ? S[0].no : 1, only: false, lvl: 50, seed: 1, flip: false, len: false };
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const save = () => store.set(K, JSON.stringify(P));
const hafal = n => (P[n] && P[n].s >= 2);
const MODES = [['home', 'Beranda'], ['kartu', 'Kartu hafalan'], ['isian', 'Isian'], ['inisial', 'Inisial huruf'], ['lengkapi', 'Lengkapi kata']];

/* ---------- login (Supabase Auth) ---------- */
async function enter() {
  $('#login').hidden = true; $('#appwrap').hidden = false;
  $('#app').innerHTML = '<p class="empty">Memuat soal...</p>';
  const { data, error } = await sb.from('soal').select('no,q,a').order('no');
  if (error) { await sb.auth.signOut(); $('#appwrap').hidden = true; $('#login').hidden = false; $('#lerr').textContent = 'Sesi berakhir, silakan masuk lagi.'; return; }
  S = data; if (S.length) st.no = S[0].no; render();
}
$('#lf').addEventListener('submit', async e => {
  e.preventDefault();
  const btn = $('#lf button'); btn.disabled = true; $('#lerr').textContent = '';
  const { error } = await sb.auth.signInWithPassword({ email: $('#uid').value.trim().toLowerCase() + '@miracleimanuelsaragih.github.io', password: $('#upw').value });
  btn.disabled = false;
  if (error) $('#lerr').textContent = 'ID atau password salah. Coba lagi.'; else enter();
});
sb.auth.getSession().then(({ data }) => { if (data.session) enter(); });

/* latar foto opsional: taruh file gunung.jpg di repo */
const im = new Image();
im.onload = () => { const s = $('#scene'); s.style.backgroundImage = 'url(gunung.jpg)'; s.classList.add('photo'); };
im.src = 'gunung.jpg';

/* ---------- pencocokan teks ---------- */
const norm = s => s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim();
const words = s => norm(s).split(' ').filter(Boolean);
function cmp(user, key) {
  const T = key.split(/\s+/), kw = [], own = [];
  T.forEach((t, i) => words(t).forEach(w => { kw.push(w); own.push(i); }));
  const uw = words(user), n = uw.length, m = kw.length;
  const d = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = 1; i <= n; i++) for (let j = 1; j <= m; j++)
    d[i][j] = uw[i - 1] === kw[j - 1] ? d[i - 1][j - 1] + 1 : Math.max(d[i - 1][j], d[i][j - 1]);
  const hit = new Set(); let i = n, j = m;
  while (i > 0 && j > 0) {
    if (uw[i - 1] === kw[j - 1]) { hit.add(j - 1); i--; j--; }
    else if (d[i - 1][j] >= d[i][j - 1]) i--; else j--;
  }
  const ok = T.map(() => true);
  kw.forEach((w, k) => { if (!hit.has(k)) ok[own[k]] = false; });
  return { r: m ? d[n][m] / m : 1, html: T.map((t, k) => `<span class="${ok[k] ? 'g' : 'b'}">${esc(t)}</span>`).join(' ') };
}
function record(no, pass) {
  const p = P[no] = P[no] || { s: 0, ok: 0, bad: 0 };
  if (pass) { p.s++; p.ok++; } else { p.s = 0; p.bad++; }
  save();
}
const initials = a => a.split(/\s+/).map(t => {
  if (/\d/.test(t)) return t;
  const m = t.match(/^([^\p{L}\p{N}]*)([\p{L}\p{N}])(.*?)([,.;:!?)]*)$/u);
  if (!m) return t;
  const rest = st.len ? '_'.repeat(Math.max(0, m[3].replace(/[^\p{L}\p{N}]/gu, '').length)) : '';
  return m[1] + m[2] + rest + m[4];
}).join(' ');

/* ---------- ayat terkait ---------- */
const BK = { Why: 'Wahyu', Yeh: 'Yehezkiel', Mat: 'Matius', Luk: 'Lukas', Kor: 'Korintus', Yos: 'Yosua' };
function refs(q) {
  const seen = new Set(), out = [];
  [q.q, ...q.a].forEach(text => {
    const re = /\b((?:[12] )?(?:Why|Yeh|Mat|Luk|Kor|Yos))\s+(\d+)(?::(\d+)(?:[-–](\d+))?|[-–](\d+))?/g; let m;
    while ((m = re.exec(text))) {
      const parts = m[1].split(' '), b = (parts.length > 1 ? parts[0] + ' ' : '') + BK[parts[parts.length - 1]];
      const add = (c, v1, v2) => { const k = b + '|' + c + '|' + (v1 || '') + '|' + (v2 || ''); if (!seen.has(k)) { seen.add(k); out.push({ b, c, v1, v2 }); } };
      const ch = +m[2], hasV = m[3] !== undefined;
      if (hasV) add(ch, +m[3], m[4] ? +m[4] : +m[3]);
      else if (m[5]) { for (let c = ch; c <= +m[5]; c++) add(c); }
      else add(ch);
      const cont = /^\s*,\s*(\d+)(?::(\d+)(?:[-–](\d+))?|[-–](\d+))?(?!\d|\s*[A-Za-z])/;
      let rest = text.slice(re.lastIndex), c;
      while ((c = cont.exec(rest))) {
        if (hasV && c[2] === undefined && c[4] === undefined) add(ch, +c[1], +c[1]);
        else if (hasV && c[4]) add(ch, +c[1], +c[4]);
        else if (c[2]) add(+c[1], +c[2], c[3] ? +c[3] : +c[2]);
        else if (c[4]) { for (let x = +c[1]; x <= +c[4]; x++) add(x); }
        else add(+c[1]);
        re.lastIndex += c[0].length; rest = text.slice(re.lastIndex);
      }
    }
  });
  return out;
}
const refLabel = r => r.b + ' ' + r.c + (r.v1 ? ':' + r.v1 + (r.v2 !== r.v1 ? '-' + r.v2 : '') : '');
function ayatPanel(q) {
  const rs = refs(q);
  if (!rs.length) return '';
  const url = r => 'https://alkitab.sabda.org/passage.php?passage=' + encodeURIComponent(refLabel(r)).replace(/%20/g, '+');
  return `<section class="ayat"><h4>Ayat terkait</h4>
    <div class="chips">${rs.map(r => `<a class="chip" href="${esc(url(r))}" target="_blank" rel="noopener noreferrer">${esc(refLabel(r))}</a>`).join('')}</div>
    <p class="hint">Ketuk untuk membuka ayat (Terjemahan Baru) di alkitab.sabda.org. Teks TB © Lembaga Alkitab Indonesia.</p></section>`;
}

/* ---------- navigasi soal ---------- */
const cur = () => S.find(x => x.no == st.no) || S[0];
const lst = () => S.filter(x => !st.only || !hafal(x.no) || x.no == st.no);
function go(d) {
  const l = lst(), i = l.findIndex(x => x.no == st.no);
  st.no = l[(i + d + l.length) % l.length].no; st.flip = false; st.seed = Math.random() * 1e9 | 0; render();
}
function rnd(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

/* ---------- tampilan ---------- */
function render() {
  $('#tabs').innerHTML = MODES.map(m => `<button class="${st.mode === m[0] ? 'on' : ''}" data-act="mode" data-v="${m[0]}">${m[1]}</button>`).join('');
  if (!S.length) { $('#app').innerHTML = '<p class="empty">Belum ada soal. Isi file soal.js terlebih dahulu.</p>'; return; }
  $('#app').innerHTML = st.mode === 'home' ? home() : bar() + card();
  const sel = $('#sel'); if (sel) sel.value = st.no;
}
function home() {
  const done = S.filter(x => hafal(x.no)).length, pct = Math.round(done / S.length * 100);
  const grid = S.map(x => {
    const p = P[x.no], c = hafal(x.no) ? 'g' : (p && p.bad ? 'w' : '');
    return `<button class="cell ${c}" data-act="open" data-v="${x.no}">${x.no}</button>`;
  }).join('');
  return `<section class="panel"><h3>${done} dari ${S.length} soal sudah hafal</h3>
    <div class="meter"><i style="width:${pct}%"></i></div>
    <p class="hint">Soal dianggap hafal setelah dijawab benar 2 kali berturut-turut. Progres tersimpan di perangkat ini saja.</p>
    <div class="grid">${grid}</div>
    <div class="legend"><span class="cell g">hafal</span><span class="cell w">pernah salah</span><span class="cell">belum dicoba</span></div>
    <div class="row"><button class="ghost" data-act="export">Simpan progres ke file</button>
    <label class="ghost btn">Muat progres<input type="file" id="imp" accept=".json" hidden></label>
    <button class="ghost danger" data-act="reset">Hapus progres</button></div></section>`;
}
function bar() {
  const opts = S.map(x => `<option value="${x.no}">Soal nomor ${x.no}${hafal(x.no) ? ' (hafal)' : ''}</option>`).join('');
  return `<div class="bar"><select id="sel">${opts}</select>
    <button class="ghost" data-act="prev" aria-label="Soal sebelumnya">&lsaquo;</button>
    <button class="ghost" data-act="next" aria-label="Soal berikutnya">&rsaquo;</button>
    <button class="ghost" data-act="random">Acak</button>
    <label class="chk"><input type="checkbox" data-act="only" ${st.only ? 'checked' : ''}> Hanya yang belum hafal</label></div>`;
}
const qhead = q => `<p class="no">Soal ${q.no}${hafal(q.no) ? ' · hafal' : ''}</p><p class="q">${esc(q.q)}</p>`;
const mic = SR => SR ? '<button type="button" class="mic" data-act="mic" aria-label="Jawab dengan suara">Bicara</button>' : '';
const SRC = window.SpeechRecognition || window.webkitSpeechRecognition;

function card() {
  const q = cur();
  if (st.mode === 'kartu') {
    const back = q.a.map((a, i) => `<p>${q.a.length > 1 ? `<b>${i + 1}.</b> ` : ''}${esc(a)}</p>`).join('');
    return `<section class="panel flipcard">${qhead(q)}
      ${st.flip ? `<div class="key">${back}</div><div class="row"><button class="bad" data-act="rate" data-v="0">Belum hafal</button><button class="good" data-act="rate" data-v="1">Hafal</button></div>`
        : '<button class="primary" data-act="flip">Tampilkan jawaban</button>'}</section>`;
  }
  if (st.mode === 'lengkapi') {
    const r = rnd(st.seed + q.no * 7919);
    const body = q.a.map(a => `<p class="cloze">${a.split(/\s+/).map(t => (words(t).length && r() < st.lvl / 100)
      ? `<input data-k="${esc(t)}" style="width:${Math.max(4, t.length + 1)}ch" autocomplete="off" autocapitalize="none">` : esc(t)).join(' ')}</p>`).join('');
    return `<section class="panel">${qhead(q)}
      <label class="chk">Jumlah kata yang dikosongkan: <b id="lv">${st.lvl}%</b><input type="range" id="lvl" min="0" max="100" step="10" value="${st.lvl}"></label>
      ${body}<div class="row"><button class="primary" data-act="checkc">Periksa</button><button class="ghost" data-act="reseed">Acak ulang kata</button></div><div id="res"></div>${ayatPanel(q)}</section>`;
  }
  const ini = st.mode === 'inisial';
  const boxes = q.a.map((a, i) => `${q.a.length > 1 ? `<p class="sub">Cabang ${i + 1}</p>` : ''}
    ${ini ? `<p class="ini">${esc(initials(a))}</p>` : ''}
    <div class="ans"><textarea rows="3" placeholder="Ketik atau ucapkan jawabanmu"></textarea>${mic(SRC)}</div>`).join('');
  return `<section class="panel">${qhead(q)}
    ${ini ? `<label class="chk"><input type="checkbox" data-act="len" ${st.len ? 'checked' : ''}> Tampilkan panjang tiap kata</label>` : ''}
    ${boxes}<div class="row"><button class="primary" data-act="check">Periksa</button><button class="ghost" data-act="show">Lihat jawaban</button></div><div id="res"></div>
    ${SRC ? '' : '<p class="hint">Input suara belum didukung browser ini. Gunakan Chrome di Android atau komputer.</p>'}</section>`;
}

/* ---------- aksi ---------- */
let rec = null;
function toggleMic(btn) {
  if (rec) { rec.stop(); return; }
  const ta = btn.previousElementSibling, base = ta.value ? ta.value.trim() + ' ' : '';
  rec = new SRC(); rec.lang = 'id-ID'; rec.continuous = true; rec.interimResults = true;
  btn.classList.add('live'); btn.textContent = 'Berhenti';
  rec.onresult = e => { let t = ''; for (const r of e.results) t += r[0].transcript; ta.value = base + t; };
  rec.onend = () => { btn.classList.remove('live'); btn.textContent = 'Bicara'; rec = null; };
  rec.onerror = () => {};
  rec.start();
}
function showRes(items, q) {
  const all = items.every(x => x.r >= 0.85);
  record(q.no, all);
  $('#res').innerHTML = items.map((x, i) => `<div class="result"><p class="sub">${q.a.length > 1 ? 'Cabang ' + (i + 1) + ': ' : ''}${Math.round(x.r * 100)}% cocok</p><p>${x.html}</p></div>`).join('')
    + `<p class="verdict ${all ? 'good' : 'bad'}">${all ? 'Benar. Lanjut ke soal berikutnya atau ulangi sekali lagi.' : 'Kata merah belum terucap atau terketik. Coba lagi.'}</p>`;
}
document.addEventListener('click', e => {
  const t = e.target.closest('[data-act]'); if (!t) return;
  const a = t.dataset.act, q = S.length ? cur() : null;
  if (a === 'logout') { sb.auth.signOut().then(() => location.reload()); }
  else if (a === 'mode') { st.mode = t.dataset.v; st.flip = false; render(); }
  else if (a === 'open') { st.no = +t.dataset.v; st.mode = 'kartu'; st.flip = false; render(); }
  else if (a === 'prev') go(-1); else if (a === 'next') go(1);
  else if (a === 'random') { const l = lst(); st.no = l[Math.random() * l.length | 0].no; st.flip = false; st.seed++; render(); }
  else if (a === 'flip') { st.flip = true; render(); }
  else if (a === 'rate') { record(q.no, t.dataset.v === '1'); go(1); }
  else if (a === 'mic') toggleMic(t);
  else if (a === 'reseed') { st.seed = Math.random() * 1e9 | 0; render(); }
  else if (a === 'show') {
    $('#res').innerHTML = q.a.map(x => `<div class="result key"><p>${esc(x)}</p></div>`).join('');
  }
  else if (a === 'check') {
    const tas = [...document.querySelectorAll('.ans textarea')];
    showRes(q.a.map((k, i) => cmp(tas[i].value, k)), q);
  }
  else if (a === 'checkc') {
    const ins = [...document.querySelectorAll('.cloze input')]; let okAll = true;
    ins.forEach(i => { const ok = norm(i.value) === norm(i.dataset.k); i.className = ok ? 'g' : 'b'; if (!ok) { okAll = false; i.title = i.dataset.k; i.placeholder = i.dataset.k; } });
    if (!ins.length) { $('#res').innerHTML = '<p class="hint">Tidak ada kata yang dikosongkan. Geser slider ke atas 0% untuk mulai berlatih.</p>'; return; }
    record(q.no, okAll);
    $('#res').innerHTML = `<p class="verdict ${okAll ? 'good' : 'bad'}">${okAll ? 'Semua kata benar.' : 'Ada yang kurang tepat. Jawaban benar muncul di kotak yang merah.'}</p>`;
  }
  else if (a === 'export') {
    const b = new Blob([JSON.stringify(P)], { type: 'application/json' }), l = document.createElement('a');
    l.href = URL.createObjectURL(b); l.download = 'progres-ujian-1-40.json'; l.click();
  }
  else if (a === 'reset') { if (confirm('Hapus semua progres di perangkat ini?')) { P = {}; save(); render(); } }
});
document.addEventListener('change', e => {
  const t = e.target;
  if (t.id === 'sel') { st.no = +t.value; st.flip = false; render(); }
  else if (t.id === 'lvl') { st.lvl = +t.value; render(); }
  else if (t.dataset.act === 'only') { st.only = t.checked; render(); }
  else if (t.dataset.act === 'len') { st.len = t.checked; render(); }
  else if (t.id === 'imp' && t.files[0]) {
    const f = new FileReader();
    f.onload = () => { try { P = JSON.parse(f.result); save(); render(); } catch (x) { alert('File progres tidak valid.'); } };
    f.readAsText(t.files[0]);
  }
});
document.addEventListener('input', e => { if (e.target.id === 'lvl') $('#lv').textContent = e.target.value + '%'; });
})();
