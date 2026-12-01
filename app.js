
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];

const ld = (k, d) => {
  try { return JSON.parse(localStorage.getItem(k)) ?? d; }
  catch { return d; }
};

const sv = (k, v) => {
  try { localStorage.setItem(k, JSON.stringify(v)); }
  catch {}
};

const esc = t => String(t).replace(/[&<>"]/g, c => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'
}[c]));

const enc = encodeURIComponent;
const shuf = a => a.sort(() => Math.random() - .5);

const ov = $('#ov'), sheet = $('#sheet'), pp = $('#pp');

let cur, P, tm, blank = false, filter = 'Semua';
let SONGS = [];

const GENRES = ['K-Pop', 'Pop', 'Indie Pop', 'R&B', 'Rock', 'Lainnya'];

/* ---------- DATA LAGU ---------- */

const mk = (title, artist, genre, txt, own, cover) => {
  let sync = false;

  const lines = txt.trim().split('\n')
    .map(l => l.trim())
    .filter(Boolean)
    .map(l => {
      const m = l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)/);

      if (m) {
        sync = true;
        l = m[3];
      }

      const [en, id] = l.split('|').map(x => x.trim());
      const o = id ? { en, id } : { en };

      if (m) o.t = +m[1] * 60 + +m[2];

      return o;
    })
    .filter(l => l.en);

  return {
    title,
    artist,
    cover,
    genre: genre || 'Lainnya',
    h: (title.length * 47) % 360,
    own,
    sync,
    lines
  };
};

const mine = () => ld('mine', []);

const all = () => [
  ...(window.MY_SONGS || []).map(s =>
    mk(s.title, s.artist, s.genre || 'Lainnya', s.lyrics, 0, s.cover)
  ),
  ...mine().map((s, i) =>
    mk(s.title, s.artist, s.genre || s.level || 'Lainnya', s.lyrics, i + 1, s.cover)
  )
];

/* ---------- TERJEMAHAN ---------- */

async function tr(t) {
  const c = ld('tr', {});
  if (c[t]) return c[t];

  let r;

  try {
    const j = await (
      await fetch(
        'https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q=' + enc(t)
      )
    ).json();

    r = j[0].map(x => x[0]).join('');
  } catch {
    try {
      r = (
        await (
          await fetch(
            'https://api.mymemory.translated.net/get?langpair=en|id&q=' + enc(t)
          )
        ).json()
      ).responseData.translatedText;
    } catch {
      r = '';
    }
  }

  if (r) {
    c[t] = r;
    sv('tr', c);
  }

  return r || '(gagal menerjemahkan)';
}

async function transAll(s) {
  const q = s.lines.filter(l => !l.id);
  let i = 0;

  await Promise.all([...Array(5)].map(async () => {
    while (i < q.length) {
      const l = q[i++];
      l.id = await tr(l.en);

      const e = cur === s &&
        $(`[data-i="${s.lines.indexOf(l)}"] .id`);

      if (e) e.textContent = l.id;
    }
  }));
}

/* ---------- KARTU LAGU & FILTER GENRE ---------- */

function drawSongs() {
  SONGS = all();

  $('#sl').textContent = SONGS.length;

  const genres = [
    'Semua',
    ...new Set(SONGS.map(s => s.genre).filter(Boolean))
  ];

  if (!genres.includes(filter)) filter = 'Semua';

  $('#chips').innerHTML = genres.map(x => `
    <button class="chip ${x === filter ? 'on' : ''}" data-ch="${esc(x)}">
      ${esc(x)}
    </button>
  `).join('');

  const items = SONGS
    .map((s, i) => ({ s, i }))
    .filter(({ s }) => filter === 'Semua' || s.genre === filter);

  $('#track').innerHTML = items.length
    ? items.map(({ s, i }) => `
      <button class="sc" data-b="${i}">
        <div class="art ${s.cover ? 'ph' : ''}"
          style="--h:${s.h};position:relative${s.cover ? `;background:url('${esc(s.cover)}') center/cover` : ''}">
          <span class="tag">${esc(s.genre)}</span>
        </div>
        <h3>${esc(s.title)}</h3>
        <small>${esc(s.artist)}</small>
      </button>
    `).join('')
    : '<p class="em">Belum ada lagu dalam kategori ini.</p>';
}

/* ---------- HALAMAN BELAJAR ---------- */

const wd = t => t.split(/([A-Za-z']+)/)
  .map((p, i) => i % 2
    ? `<button class="w">${esc(p)}</button>`
    : esc(p)
  ).join('');

function bl(t) {
  const p = t.split(/([A-Za-z']+)/);
  let b = -1, m = 3;

  p.forEach((x, i) => {
    if (i % 2 && x.length > m) {
      m = x.length;
      b = i;
    }
  });

  return p.map((x, i) =>
    i === b
      ? `<input class="bk" data-a="${esc(x.toLowerCase())}" style="width:${x.length + 1}ch" autocomplete="off" aria-label="isi kata">`
      : i % 2
        ? `<button class="w">${esc(x)}</button>`
        : esc(x)
  ).join('');
}

const rl = () => {
  $('#ls').innerHTML = cur.lines.map((l, i) => `
    <div class="ln" data-i="${i}">
      <p class="en">${blank ? bl(l.en) : wd(l.en)}</p>
      <p class="id">${esc(l.id || 'Menerjemahkan…')}</p>
    </div>
  `).join('');
};

function learn(s) {
  cur = s;
  blank = false;
  sheet.className = 'sheet wide';

  sheet.innerHTML = `
    <div class="sh">
      <div>
        <h2>${esc(s.title)}</h2>
        <p>${esc(s.artist)}</p>
      </div>
      <span style="display:flex;gap:8px;align-items:start">
        ${s.own ? `<button class="pill sm" data-del="${s.own - 1}">Hapus lagu</button>` : ''}
        <button class="x" data-c aria-label="Tutup">✕</button>
      </span>
    </div>

    <div class="lw">
      <aside>
        <div class="pl" id="pl">
          <div>
            <p>Tempel link YouTube agar video diputar${s.sync ? ' dan lirik ikut berjalan' : ''}.
            ${s.sync ? '' : 'Klik baris untuk menandai posisi.'}</p>
            <div class="row">
              <input id="yi" placeholder="https://youtube.com/watch?v=…">
              <button class="pill dark sm" id="yg">Putar</button>
            </div>
            <a class="lk" target="_blank" rel="noopener"
              href="https://www.youtube.com/results?search_query=${enc(s.title + ' ' + s.artist)}">
              Cari di YouTube
            </a>
          </div>
        </div>

        <div class="tg">
          <label><input type="checkbox" id="t1"> Sembunyikan terjemahan</label>
          <label><input type="checkbox" id="t2"> Mode isi kata kosong</label>
        </div>
      </aside>

      <div class="ls" id="ls"></div>
    </div>
  `;

  open();
  rl();
  transAll(s);
}



/* ---------- YOUTUBE PLAYER ---------- */

function yt(id) {
  const go = () => {
    if (!window.YT || !YT.Player) return;

    const pl = $('#pl');
    if (!pl) return;

    pl.innerHTML = '<div id="ytplayer"></div>';

    try {
      if (P) P.destroy();
    } catch {}

    P = new YT.Player('ytplayer', {
      width: '100%',
      height: '220',
      videoId: id,
      playerVars: {
        autoplay: 1,
        rel: 0
      },
      events: {
        onReady: () => {
          clearInterval(tm);

          tm = setInterval(() => {
            if (!P || !cur || !cur.sync) return;

            const time = P.getCurrentTime();
            let index = -1;

            cur.lines.forEach((line, i) => {
              if (line.t != null && line.t <= time) {
                index = i;
              }
            });

            if (index >= 0) act(index);
          }, 300);
        }
      }
    });
  };

  if (window.YT && YT.Player) {
    go();
  } else {
    window.onYouTubeIframeAPIReady = go;

    if (!$('#ytapi')) {
      const s = document.createElement('script');
      s.id = 'ytapi';
      s.src = 'https://www.youtube.com/iframe_api';
      document.head.append(s);
    }
  }
}


/* ---------- KOSAKATA ---------- */

const V = () => ld('v', []);

const count = () => {
  $('#vc').textContent = $('#sn').textContent = V().length;
};

async function pop(b) {
  const w = b.textContent.replace(/^'+|'+$/g, '').toLowerCase();
  const r = b.getBoundingClientRect();

  pp.hidden = false;
  pp.style.left = Math.min(r.left, innerWidth - 226) + 'px';
  pp.style.top = Math.min(r.bottom + 8, innerHeight - 150) + 'px';

  pp.innerHTML = `<b>${esc(w)}</b><span>…</span>`;

  const t = await tr(w);
  const has = V().some(x => x.w === w);

  pp.innerHTML = `
    <b>${esc(w)}</b>
    <span>${esc(t)}</span>
    <button class="pill sm" ${has ? 'disabled' : ''}
      data-sv="${esc(w)}|${esc(t)}">
      ${has ? 'Tersimpan ✓' : 'Simpan kata'}
    </button>
  `;
}

function vocab() {
  const v = V();
  sheet.className = 'sheet';

  sheet.innerHTML = `
    <div class="sh">
      <h2>Kosakata saya (${v.length})</h2>
      <button class="x" data-c>✕</button>
    </div>

    ${v.length ? `
      <div class="vl">
        ${v.map((x, i) => `
          <div>
            <span>
              <b>${esc(x.w)}</b>
              <small>${esc(x.t)}</small>
            </span>
            <button data-d="${i}" aria-label="Hapus">✕</button>
          </div>
        `).join('')}
      </div>
      <button class="pill dark" data-q>Mulai kuis</button>
    ` : `
      <p class="em">Belum ada kata. Buka lagu, ketuk kata apa pun, lalu pilih “Simpan kata”.</p>
    `}
  `;

  open();
}

/* ---------- KUIS ---------- */

function quiz(n = 0, sc = 0) {
  const v = V();

  if (v.length < 4) return toast('Simpan minimal 4 kata dulu');

  if (n === 10) {
    sheet.innerHTML = `
      <div class="sh">
        <h2>Selesai!</h2>
        <button class="x" data-c>✕</button>
      </div>
      <p class="qw">${sc} / 10</p>
      <p class="em">${sc > 7 ? 'Keren, kosakatamu makin kuat.' : 'Terus berlatih, ulangi kuisnya.'}</p>
      <button class="pill dark" data-q>Main lagi</button>
    `;
    return;
  }

  const a = v[Math.random() * v.length | 0];
  const o = shuf([a, ...shuf(v.filter(x => x !== a)).slice(0, 3)]);

  sheet.innerHTML = `
    <div class="sh">
      <h2>Kuis ${n + 1}/10</h2>
      <button class="x" data-c>✕</button>
    </div>
    <p class="em">Apa arti kata ini?</p>
    <p class="qw">${esc(a.w)}</p>
    <div class="qo">
      ${o.map(x => `
        <button data-o2="${x === a ? 1 : 0}">${esc(x.t)}</button>
      `).join('')}
    </div>
  `;

  $$('.qo button').forEach(b => {
    b.onclick = () => {
      const ok = b.dataset.o2 == 1;
      b.classList.add(ok ? 'ok' : 'no');

      if (!ok) $('[data-o2="1"]').classList.add('ok');

      $$('.qo button').forEach(x => x.disabled = true);

      setTimeout(() => quiz(n + 1, sc + (ok ? 1 : 0)), 900);
    };
  });
}

/* ---------- TAMBAH LAGU ---------- */

function paste() {
  sheet.className = 'sheet';

  sheet.innerHTML = `
    <div class="sh">
      <h2>Tambah lagu</h2>
      <button class="x" data-c>✕</button>
    </div>

    <div class="f">
      <input id="pt" placeholder="Judul lagu">
      <input id="pa" placeholder="Artis">

      <select id="pv">
        ${GENRES.map(g => `<option value="${esc(g)}">${esc(g)}</option>`).join('')}
      </select>

      <textarea id="px"
        placeholder="Satu baris per kalimat.&#10;Boleh pakai: English | Terjemahan Indonesia&#10;Tanpa terjemahan = diterjemahkan otomatis"></textarea>

      <small>Lagu tersimpan di browser ini saja. Untuk dipublish ke semua pengunjung, isi file songs.js.</small>

      <button class="pill dark" data-go>Simpan &amp; belajar</button>
    </div>
  `;

  open();
}

/* ---------- UTILITAS ---------- */

function open() {
  ov.classList.add('open');
  document.body.style.overflow = 'hidden';
}

function close() {
  ov.classList.remove('open');
  document.body.style.overflow = '';
  clearInterval(tm);

  try { P && P.destroy(); } catch {}

  P = null;
  pp.hidden = true;
}

let tt;

function toast(m) {
  const t = $('#toast');
  t.textContent = m;
  t.classList.add('show');

  clearTimeout(tt);

  tt = setTimeout(() => t.classList.remove('show'), 2200);
}

/* ---------- EVENT LISTENERS ---------- */

document.addEventListener('click', e => {
  const g = s => e.target.closest(s);
  let x;

  if (!g('.pp') && !g('.w')) pp.hidden = true;

  if (g('[data-c]') || e.target === ov) return close();

  if (x = g('[data-b]')) return learn(SONGS[x.dataset.b]);

  if (x = g('[data-ch]')) {
    filter = x.dataset.ch;
    return drawSongs();
  }

  if (x = g('[data-s]')) {
    return $('#track').scrollBy({
      left: x.dataset.s * 280,
      behavior: 'smooth'
    });
  }

  if (g('[data-q]')) return quiz();

  if (x = g('[data-o]')) {
    return x.dataset.o === 'vocab' ? vocab() : paste();
  }

  if (x = g('[data-d]')) {
    const v = V();
    v.splice(x.dataset.d, 1);
    sv('v', v);
    count();
    return vocab();
  }

  if (x = g('[data-sv]')) {
    const [w, t] = x.dataset.sv.split('|');
    const v = V();

    v.push({ w, t });
    sv('v', v);
    count();

    x.textContent = 'Tersimpan ✓';
    x.disabled = true;

    return toast('Kata disimpan');
  }

  if (g('.w')) return pop(g('.w'));

  if (g('#yg')) {
    const m = $('#yi').value.match(
      /(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/
    );

    return m ? yt(m[1]) : toast('Link YouTube tidak valid');
  }

  if (g('[data-go]')) {
    const t = $('#px').value.trim();

    if (!t) return toast('Tempel liriknya dulu');

    const m = mine();

    m.push({
      title: $('#pt').value.trim() || 'Lagu saya',
      artist: $('#pa').value.trim() || '—',
      genre: $('#pv').value,
      lyrics: t
    });

    sv('mine', m);
    drawSongs();
    toast('Lagu disimpan');

    return learn(SONGS[SONGS.length - 1]);
  }

  if (x = g('[data-del]')) {
    const m = mine();
    m.splice(x.dataset.del, 1);
    sv('mine', m);
    drawSongs();
    close();
    return toast('Lagu dihapus');
  }

  if ((x = g('.ln')) && !g('.bk')) {
    const i = +x.dataset.i;
    act(i);

    if (P && cur.lines[i].t != null) {
      P.seekTo(cur.lines[i].t, true);
    }
  }
});

document.addEventListener('change', e => {
  if (e.target.id === 't1') {
    $('#ls').classList.toggle('hide', e.target.checked);
  }

  if (e.target.id === 't2') {
    blank = e.target.checked;
    rl();
  }
});

document.addEventListener('input', e => {
  const b = e.target;

  if (
    b.classList.contains('bk') &&
    b.value.trim().toLowerCase() === b.dataset.a
  ) {
    b.classList.add('ok');
    b.disabled = true;
    toast('Benar! 🎉');
  }
});

addEventListener('keydown', e => {
  if (e.key === 'Escape') close();
});

/* ---------- DARK / LIGHT MODE ---------- */

function setTheme(t) {
  document.documentElement.dataset.theme = t;
  sv('th', t);

  const btn = $('#th');

  if (btn) {
    btn.textContent = t === 'dark' ? '☀' : '☾';
    btn.setAttribute(
      'aria-label',
      t === 'dark' ? 'Ganti ke mode terang' : 'Ganti ke mode gelap'
    );
    btn.title = t === 'dark' ? 'Mode terang' : 'Mode gelap';
  }
}

const savedTheme = ld(
  'th',
  matchMedia('(prefers-color-scheme:dark)').matches ? 'dark' : 'light'
);

setTheme(savedTheme);

$('#th').onclick = () => {
  const current = document.documentElement.dataset.theme;
  setTheme(current === 'dark' ? 'light' : 'dark');
};

/* ---------- ANIMASI SCROLL ---------- */

const io = new IntersectionObserver(es => {
  es.forEach(e => {
    if (e.isIntersecting) {
      e.target.classList.add('in');
      io.unobserve(e.target);
    }
  });
}, { threshold: .3 });

$$('.rv').forEach(x => io.observe(x));

/* ---------- ILUSTRASI HERO ---------- */

const vis = $('#vis');

if (vis) {
  vis.onmousemove = e => {
    const r = vis.getBoundingClientRect();

    vis.style.setProperty(
      '--rx',
      ((e.clientY - r.top) / r.height - .5) * -10 + 'deg'
    );

    vis.style.setProperty(
      '--ry',
      ((e.clientX - r.left) / r.width - .5) * 14 + 'deg'
    );
  };

  vis.onmouseleave = () => {
    vis.style.setProperty('--rx', '0deg');
    vis.style.setProperty('--ry', '0deg');
  };
}

$$('.hcard').forEach(c => {
  c.style.cssText += ';--rx:inherit';
});

/* ---------- INISIALISASI ---------- */

drawSongs();
count();

$$('.stats b[data-n]:not(#sn)').forEach(b => {
  const n = +b.dataset.n;
  let i = 0;

  const s = setInterval(() => {
    b.textContent = Math.min(n, Math.ceil(n * ++i / 30));

    if (i >= 30) clearInterval(s);
  }, 40);
});
