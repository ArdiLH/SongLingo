# SongLingo – Belajar Inggris lewat Lagu

Website statis (HTML, CSS, JS murni) untuk belajar bahasa Inggris dari lirik lagu, dengan terjemahan Indonesia, kosakata, dan kuis.

## Fitur
- Lagu dan lirik diinput sendiri lewat `songs.js` (tampil untuk semua pengunjung) atau tombol **+ Lirik sendiri** (tersimpan di browser pengguna)
- Format baris `English | Terjemahan`, atau tanpa terjemahan agar otomatis; opsional timestamp `[00:12.50]`
- Lirik sinkron dengan video YouTube (tempel link lagu)
- Ketuk kata untuk arti, simpan ke kosakata, kuis 10 soal
- Mode isi kata kosong, sembunyikan terjemahan, tempel lirik sendiri
- Dark/light mode, responsif, cache terjemahan di browser

## Deploy ke GitHub Pages
1. Buat repo baru di GitHub, upload semua file ini (index.html, style.css, app.js, songs.js, README.md).
2. Buka **Settings → Pages**.
3. Pada **Build and deployment**, pilih **Deploy from a branch**, branch `main`, folder `/ (root)`, lalu Save.
4. Tunggu 1–2 menit, situs tampil di `https://USERNAME.github.io/NAMA-REPO/`.

Untuk mencoba lokal: `python3 -m http.server` lalu buka http://localhost:8000.

## Catatan
Terjemahan memakai endpoint publik Google Translate (cadangan: MyMemory). Keduanya gratis dan bisa dibatasi kuota; hasil di-cache di localStorage.
