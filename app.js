const $=(s,r=document)=>r.querySelector(s),$$=(s,r=document)=>[...r.querySelectorAll(s)];
const ld=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}},sv=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const esc=t=>String(t).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const enc=encodeURIComponent,shuf=a=>a.sort(()=>Math.random()-.5);
const ov=$('#ov'),sheet=$('#sheet'),pp=$('#pp');
let cur,P,tm,blank=false,filter='Semua';

/* ---------- Lagu bawaan (domain publik) ---------- */
const mk=(title,artist,level,genre,h,txt)=>({title,artist,level,genre,h,lines:txt.trim().split('\n').map(l=>{const[en,id]=l.split('|');return{en,id}})});
const SONGS=[
mk('Twinkle, Twinkle, Little Star','Lagu anak','Beginner','Kids',200,`Twinkle, twinkle, little star|Kerlap-kerlip, bintang kecil
How I wonder what you are|Aku bertanya-tanya, kamu itu apa
Up above the world so high|Di atas dunia yang begitu tinggi
Like a diamond in the sky|Seperti berlian di langit`),
mk('Row, Row, Row Your Boat','Lagu anak','Beginner','Kids',160,`Row, row, row your boat|Dayung, dayung, dayung perahumu
Gently down the stream|Pelan-pelan menyusuri sungai
Merrily, merrily, merrily, merrily|Dengan riang, riang, riang, riang
Life is but a dream|Hidup hanyalah mimpi`),
mk('Jingle Bells','James Lord Pierpont','Beginner','Holiday',350,`Jingle bells, jingle bells, jingle all the way|Lonceng berdenting, lonceng berdenting, berdenting sepanjang jalan
Oh, what fun it is to ride|Oh, serunya berkendara
In a one-horse open sleigh|Di kereta salju kuda tunggal tanpa atap`),
mk('Amazing Grace','John Newton','Intermediate','Classic',280,`Amazing grace, how sweet the sound|Anugerah yang menakjubkan, betapa merdu suaranya
That saved a wretch like me|Yang menyelamatkan orang malang sepertiku
I once was lost, but now am found|Dulu aku tersesat, tapi kini ditemukan
Was blind, but now I see|Dulu buta, tapi kini aku melihat`),
mk('Auld Lang Syne','Robert Burns','Advanced','Folk',30,`Should old acquaintance be forgot|Haruskah kawan lama dilupakan
And never brought to mind?|Dan tak pernah diingat lagi?
Should old acquaintance be forgot|Haruskah kawan lama dilupakan
And days of auld lang syne?|Dan hari-hari di masa lalu?
We'll take a cup of kindness yet|Kita akan bersulang kebaikan
For auld lang syne|Demi masa lalu`)];

/* ---------- Terjemahan (dengan cache) ---------- */
async function tr(t){const c=ld('tr',{});if(c[t])return c[t];let r;
 try{const j=await(await fetch('https://translate.googleapis.com/translate_a/single?client=gtx&sl=en&tl=id&dt=t&q='+enc(t))).json();r=j[0].map(x=>x[0]).join('')}
 catch{try{r=(await(await fetch('https://api.mymemory.translated.net/get?langpair=en|id&q='+enc(t))).json()).responseData.translatedText}catch{r=''}}
 if(r){c[t]=r;sv('tr',c)}return r||'(gagal menerjemahkan)'}
async function transAll(s){const q=s.lines.filter(l=>!l.id);let i=0;
 await Promise.all([...Array(5)].map(async()=>{while(i<q.length){const l=q[i++];l.id=await tr(l.en);const e=cur===s&&$(`[data-i="${s.lines.indexOf(l)}"] .id`);if(e)e.textContent=l.id}}))}

/* ---------- Pencarian LRCLIB ---------- */
const lrc=s=>s.split('\n').map(l=>{const m=l.match(/^\[(\d+):(\d+(?:\.\d+)?)\]\s*(.*)/);return m&&m[3].trim()?{t:+m[1]*60+ +m[2],en:m[3].trim()}:null}).filter(Boolean);
const fromApi=r=>{const sync=!!r.syncedLyrics;return{title:r.trackName,artist:r.artistName,sync,lines:sync?lrc(r.syncedLyrics):r.plainLyrics.split('\n').map(x=>x.trim()).filter(Boolean).map(en=>({en}))}};
let found=[];
$('#sf').onsubmit=async e=>{e.preventDefault();const q=$('#q').value.trim();if(!q)return;const R=$('#res');
 R.innerHTML='<div class="sk"></div>'.repeat(4);
 try{found=(await(await fetch('https://lrclib.net/api/search?q='+enc(q))).json()).filter(x=>x.plainLyrics||x.syncedLyrics).slice(0,12);
  R.innerHTML=found.length?found.map((r,i)=>`<button class="rw" style="animation-delay:${i*50}ms" data-f="${i}"><div class="art" style="--h:${(r.trackName.length*37)%360}"></div><span><b>${esc(r.trackName)}</b><small>${esc(r.artistName)}</small></span>${r.syncedLyrics?'<em>sinkron</em>':''}</button>`).join(''):'<p class="em">Tidak ditemukan. Coba judul + nama artis, atau tempel lirik sendiri lewat tombol “+ Lirik sendiri”.</p>'}
 catch{R.innerHTML='<p class="em">Gagal terhubung ke LRCLIB. Periksa internet, lalu coba lagi.</p>'}};

/* ---------- Kartu & filter ---------- */
function drawSongs(){const L=['Semua','Beginner','Intermediate','Advanced','Kids','Classic','Folk','Holiday'];
 $('#chips').innerHTML=L.map(x=>`<button class="chip ${x==filter?'on':''}" data-ch="${x}">${x}</button>`).join('');
 $('#track').innerHTML=SONGS.map((s,i)=>({s,i})).filter(({s})=>filter=='Semua'||s.level==filter||s.genre==filter).map(({s,i})=>`<button class="sc" data-b="${i}"><div class="art" style="--h:${s.h};position:relative"><span class="tag">${s.level}</span></div><h3>${s.title}</h3><small>${s.artist}</small></button>`).join('')}

/* ---------- Halaman belajar ---------- */
const wd=t=>t.split(/([A-Za-z']+)/).map((p,i)=>i%2?`<button class="w">${esc(p)}</button>`:esc(p)).join('');
function bl(t){const p=t.split(/([A-Za-z']+)/);let b=-1,m=3;p.forEach((x,i)=>{if(i%2&&x.length>m){m=x.length;b=i}});
 return p.map((x,i)=>i==b?`<input class="bk" data-a="${esc(x.toLowerCase())}" style="width:${x.length+1}ch" autocomplete="off" aria-label="isi kata">`:i%2?`<button class="w">${esc(x)}</button>`:esc(x)).join('')}
const rl=()=>{$('#ls').innerHTML=cur.lines.map((l,i)=>`<div class="ln" data-i="${i}"><p class="en">${blank?bl(l.en):wd(l.en)}</p><p class="id">${esc(l.id||'Menerjemahkan…')}</p></div>`).join('')};
function learn(s){cur=s;blank=false;sheet.className='sheet wide';
 sheet.innerHTML=`<div class="sh"><div><h2>${esc(s.title)}</h2><p>${esc(s.artist)}</p></div><button class="x" data-c aria-label="Tutup">✕</button></div>
 <div class="lw"><aside><div class="pl" id="pl"><div><p>Tempel link YouTube agar video diputar${s.sync?' dan lirik ikut berjalan':''}. ${s.sync?'':'Klik baris untuk menandai posisi.'}</p><div class="row"><input id="yi" placeholder="https://youtube.com/watch?v=…"><button class="pill dark sm" id="yg">Putar</button></div><a class="lk" target="_blank" rel="noopener" href="https://www.youtube.com/results?search_query=${enc(s.title+' '+s.artist)}">Cari di YouTube</a></div></div>
 <div class="tg"><label><input type="checkbox" id="t1"> Sembunyikan terjemahan</label><label><input type="checkbox" id="t2"> Mode isi kata kosong</label></div></aside><div class="ls" id="ls"></div></div>`;
 open();rl();transAll(s)}
function act(i){const o=$('.ln.on');if(o&&+o.dataset.i===i)return;o&&o.classList.remove('on');const n=$(`.ln[data-i="${i}"]`);if(n){n.classList.add('on');n.scrollIntoView({block:'center',behavior:'smooth'})}}
function yt(id){$('#pl').innerHTML='<div id="yt" style="width:100%;height:100%"></div>';
 const go=()=>{P=new YT.Player('yt',{videoId:id,playerVars:{playsinline:1},events:{onReady:()=>{clearInterval(tm);tm=setInterval(()=>{if(!cur.sync||!P.getCurrentTime)return;const t=P.getCurrentTime();let i=-1;cur.lines.forEach((l,k)=>{if(l.t<=t+.25)i=k});act(i)},250)}}})};
 if(window.YT&&YT.Player)go();else{window.onYouTubeIframeAPIReady=go;if(!$('#ytapi')){const s=document.createElement('script');s.id='ytapi';s.src='https://www.youtube.com/iframe_api';document.head.append(s)}}}

/* ---------- Kosakata & kuis ---------- */
const V=()=>ld('v',[]),count=()=>{$('#vc').textContent=$('#sn').textContent=V().length};
async function pop(b){const w=b.textContent.replace(/^'+|'+$/g,'').toLowerCase(),r=b.getBoundingClientRect();
 pp.hidden=false;pp.style.left=Math.min(r.left,innerWidth-226)+'px';pp.style.top=Math.min(r.bottom+8,innerHeight-150)+'px';pp.innerHTML=`<b>${esc(w)}</b><span>…</span>`;
 const t=await tr(w),has=V().some(x=>x.w==w);pp.innerHTML=`<b>${esc(w)}</b><span>${esc(t)}</span><button class="pill sm" ${has?'disabled':''} data-sv="${esc(w)}|${esc(t)}">${has?'Tersimpan ✓':'Simpan kata'}</button>`}
function vocab(){const v=V();sheet.className='sheet';
 sheet.innerHTML=`<div class="sh"><h2>Kosakata saya (${v.length})</h2><button class="x" data-c>✕</button></div>${v.length?`<div class="vl">${v.map((x,i)=>`<div><span><b>${esc(x.w)}</b><small>${esc(x.t)}</small></span><button data-d="${i}" aria-label="Hapus">✕</button></div>`).join('')}</div><button class="pill dark" data-q>Mulai kuis</button>`:'<p class="em">Belum ada kata. Buka lagu, ketuk kata apa pun, lalu pilih “Simpan kata”.</p>'}`;open()}
function quiz(n=0,sc=0){const v=V();if(v.length<4)return toast('Simpan minimal 4 kata dulu');
 if(n==10)return sheet.innerHTML=`<div class="sh"><h2>Selesai!</h2><button class="x" data-c>✕</button></div><p class="qw">${sc} / 10</p><p class="em">${sc>7?'Keren, kosakatamu makin kuat.':'Terus berlatih, ulangi kuisnya.'}</p><button class="pill dark" data-q>Main lagi</button>`;
 const a=v[Math.random()*v.length|0],o=shuf([a,...shuf(v.filter(x=>x!==a)).slice(0,3)]);
 sheet.innerHTML=`<div class="sh"><h2>Kuis ${n+1}/10</h2><button class="x" data-c>✕</button></div><p class="em">Apa arti kata ini?</p><p class="qw">${esc(a.w)}</p><div class="qo">${o.map(x=>`<button data-o2="${x===a?1:0}">${esc(x.t)}</button>`).join('')}</div>`;
 $$('.qo button').forEach(b=>b.onclick=()=>{const ok=b.dataset.o2==1;b.classList.add(ok?'ok':'no');if(!ok)$('[data-o2="1"]').classList.add('ok');$$('.qo button').forEach(x=>x.disabled=true);setTimeout(()=>quiz(n+1,sc+ok),900)})}
function paste(){sheet.className='sheet';sheet.innerHTML=`<div class="sh"><h2>Tempel lirik sendiri</h2><button class="x" data-c>✕</button></div><div class="f"><input id="pt" placeholder="Judul lagu"><input id="pa" placeholder="Artis"><textarea id="px" placeholder="Tempel lirik bahasa Inggris, satu baris per kalimat"></textarea><button class="pill dark" data-go>Mulai belajar</button></div>`;open()}

/* ---------- Util ---------- */
function open(){ov.classList.add('open');document.body.style.overflow='hidden'}
function close(){ov.classList.remove('open');document.body.style.overflow='';clearInterval(tm);try{P&&P.destroy()}catch{}P=null;pp.hidden=true}
let tt;function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('show');clearTimeout(tt);tt=setTimeout(()=>t.classList.remove('show'),2200)}

document.addEventListener('click',e=>{const g=s=>e.target.closest(s);let x;
 if(!g('.pp')&&!g('.w'))pp.hidden=true;
 if(g('[data-c]')||e.target===ov)return close();
 if(x=g('[data-b]'))return learn(SONGS[x.dataset.b]);
 if(x=g('[data-f]'))return learn(fromApi(found[x.dataset.f]));
 if(x=g('[data-ch]')){filter=x.dataset.ch;return drawSongs()}
 if(x=g('[data-s]'))return $('#track').scrollBy({left:x.dataset.s*280,behavior:'smooth'});
 if(x=g('[data-q]')){if(x.classList.contains('chip')){$('#q').value=x.dataset.q;return $('#sf').requestSubmit()}return quiz()}
 if(x=g('[data-o]'))return x.dataset.o=='vocab'?vocab():paste();
 if(x=g('[data-d]')){const v=V();v.splice(x.dataset.d,1);sv('v',v);count();return vocab()}
 if(x=g('[data-sv]')){const[w,t]=x.dataset.sv.split('|'),v=V();v.push({w,t});sv('v',v);count();x.textContent='Tersimpan ✓';x.disabled=true;return toast('Kata disimpan')}
 if(g('.w'))return pop(g('.w'));
 if(g('#yg')){const m=$('#yi').value.match(/(?:v=|youtu\.be\/|embed\/|shorts\/)([\w-]{11})/);return m?yt(m[1]):toast('Link YouTube tidak valid')}
 if(g('[data-go]')){const l=$('#px').value.split('\n').map(x=>x.trim()).filter(Boolean).map(en=>({en}));return l.length?learn({title:$('#pt').value||'Lagu saya',artist:$('#pa').value||'—',sync:false,lines:l}):toast('Tempel liriknya dulu')}
 if((x=g('.ln'))&&!g('.bk')){const i=+x.dataset.i;act(i);if(P&&cur.lines[i].t!=null)P.seekTo(cur.lines[i].t,true)}});
document.addEventListener('change',e=>{if(e.target.id=='t1')$('#ls').classList.toggle('hide',e.target.checked);if(e.target.id=='t2'){blank=e.target.checked;rl()}});
document.addEventListener('input',e=>{const b=e.target;if(b.classList.contains('bk')&&b.value.trim().toLowerCase()==b.dataset.a){b.classList.add('ok');b.disabled=true;toast('Benar! 🎉')}});
addEventListener('keydown',e=>{if(e.key=='Escape')close()});

/* ---------- Tema, animasi ---------- */
const th=ld('th',matchMedia('(prefers-color-scheme:dark)').matches?'dark':'light');
document.documentElement.dataset.theme=th;
$('#th').onclick=()=>{const t=document.documentElement.dataset.theme=='dark'?'light':'dark';document.documentElement.dataset.theme=t;sv('th',t)};
const io=new IntersectionObserver(es=>es.forEach(e=>e.isIntersecting&&(e.target.classList.add('in'),io.unobserve(e.target))),{threshold:.3});$$('.rv').forEach(x=>io.observe(x));
const vis=$('#vis');vis.onmousemove=e=>{const r=vis.getBoundingClientRect();vis.style.setProperty('--rx',((e.clientY-r.top)/r.height-.5)*-10+'deg');vis.style.setProperty('--ry',((e.clientX-r.left)/r.width-.5)*14+'deg')};
vis.onmouseleave=()=>{vis.style.setProperty('--rx','0deg');vis.style.setProperty('--ry','0deg')};
$$('.hcard').forEach(c=>c.style.cssText+=';--rx:inherit');
drawSongs();count();
$$('.stats b:not(#sn)').forEach(b=>{const n=+b.dataset.n;let i=0;const s=setInterval(()=>{b.textContent=Math.min(n,Math.ceil(n*++i/30));i>=30&&clearInterval(s)},40)});
