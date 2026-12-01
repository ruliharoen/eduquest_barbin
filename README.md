# EduQuest — Learn, Play & Discover

EduQuest adalah aplikasi web edukatif interaktif bergaya Duolingo untuk siswa Sekolah Dasar (SD) di Indonesia, dimulai dari **Kelas 1 (Fase A)**.

> **Catatan Kurikulum**: Materi disusun berdasarkan tujuan pembelajaran yang mengacu pada konteks Fase A Kurikulum Merdeka sebagai referensi awal, dan belum mengklaim keselarasan resmi tanpa validasi terhadap Capaian Pembelajaran (CP) yang berlaku.

## Status Pengembangan

Saat ini proyek berada pada **Fase 1: Foundation**:
- Struktur proyek modular (HTML5, CSS3, Vanilla JS ES6+, JSON)
- Halaman Beranda (*Home*) dengan profil siswa lokal, pemilihan kelas, dan bagian *Lanjutkan Belajar*
- Navigasi pemilihan mata pelajaran (*Matematika*, *Bahasa Indonesia*, *IPAS*)
- Navigasi pemilihan topik dengan data JSON contoh untuk 9 topik awal Kelas 1
- Tata letak responsif (*mobile-first*) untuk ponsel, tablet, dan desktop
- Jalur relatif agar kompatibel dengan **GitHub Pages**

## Struktur Proyek

```text
eduquest/
  index.html
  README.md
  css/
    style.css          # Design tokens, layout dasar, tipografi, aksesibilitas
    components.css     # Komponen kartu, tombol 3D, nav, progress bar, modal
  js/
    app.js             # Entry point dan inisialisasi aplikasi
    router.js          # Hash-based router agar aman di GitHub Pages subpath
    storage.js         # Penyimpanan lokal aman (LocalStorage) + validasi
    progress.js        # Ringkasan progres & tampilan profil lokal
    gamification.js    # Utilitas XP & level (disiapkan penuh di Fase 3)
    learning-engine.js # Kerangka mesin pelajaran (disiapkan penuh di Fase 2)
    quiz-engine.js     # Kerangka mesin kuis (disiapkan penuh di Fase 2)
  data/
    catalog.json       # Konfigurasi kelas & daftar mata pelajaran
    grade-1/
      mathematics.json
      bahasa-indonesia.json
      ipas.json
  assets/
    images/
    icons/
    sounds/
```

## Menjalankan Secara Lokal

Karena aplikasi memuat data JSON menggunakan `fetch()` dan ES6 Modules, jalankan melalui static web server lokal (bukan `file://`):

```bash
# Menggunakan Node.js
npx serve .

# Atau menggunakan Python
python -m http.server 8080
```

Lalu buka `http://localhost:8080` di browser.

## Privasi & Penyimpanan Lokal

Seluruh progres belajar (nama panggilan opsional, avatar, kelas terpilih, XP, dan aktivitas terakhir) disimpan **secara lokal di browser/perangkat saat ini** menggunakan `localStorage`. Tidak ada data pribadi sensitif yang dikirim ke server mana pun.
