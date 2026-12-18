# AGENTS.md — Instruksi coding agent untuk CHROMA CIRCUIT

## Misi
Bangun game web paint-action 3D orisinal CHROMA CIRCUIT yang sungguh playable, bukan mockup. Pemain menguasai wilayah dengan gel pigmen, melawan bot, menggunakan mobilitas berbasis gel, dan mengaktifkan relay. Ikuti `GAME_DESIGN.md` untuk produk/gameplay, `TECHNICAL_SPEC.md` untuk arsitektur, urutan tugas, tes, dan rilis.

## Baca dahulu dan cek repository
1. Baca seluruh dua MD pendamping sebelum menulis kode. Jika keduanya konflik dengan repo aktual, dokumentasikan perbedaan dan pilih implementasi minimal yang konsisten dengan desain.
2. Inventaris repo, dependency, package manager, runtime, aturan lokal dan aset yang telah ada. Jangan hapus atau overwrite perubahan user yang tidak berhubungan.
3. Jika repo kosong, scaffold Vite + TypeScript + Three.js (lihat TECHNICAL_SPEC), gunakan versi kompatibel yang dipasang dan lockfile; jangan menebak versi.
4. Pilih milestone pertama yang belum selesai dari checklist technical spec. Implementasikan vertical slice sampai bisa dimainkan sebelum polish. Jangan menulis ulang sistem stabil tanpa alasan.
5. Jawab pertanyaan hanya jika benar-benar blocking; keputusan minor pakai default GDD dan catat.

## Aturan desain
- Jangan menyalin game spesifik, kode/bundle, karakter, logo, musik, tekstur, UI, level, model atau nama merek game referensi. Gunakan desain Spire Gardens, robot prisma, tim Flux/Ember, palet dan HUD yang baru. Referensi sebatas premis genre.
- Jangan scraping source game atau mencari asset ripped. Aset buatan sendiri atau berlisensi jelas, catat provenance di `ASSETS.md` (path, author, source/license, modifications).
- Tidak ada tombol palsu; fitur P1/P2 yang belum dibangun disembunyikan. Tidak ada statistik palsu atau RNG sebagai skor. Fokus pada match playable dan paint/scoring yang akurat.
- Jangan klaim level game dapat dimainkan di perangkat yang belum dites; WebGL error harus bisa ditangani.

## Aturan implementasi
- TypeScript strict; gunakan unit SI (meter/detik), delta time, fixed simulation step 60 Hz. Satu source of truth untuk match state dan paint grid; rendering tidak memutuskan score/damage.
- Separate engine-independent domain state dari Three.js rendering/UI. Hindari all-in-one file. Keep modules modular, event subscription/dispose eksplisit.
- Input manusia dan bot mengeluarkan Command yang sama; bot tidak cheat, fair collision/combat. Seeded RNG untuk decision dan gameplay.
- Render cat dari state paint yang sama, tidak spawn mesh untuk tiap tetesan. Update dirty tiles, batch uploads; profiling sebelum optimisasi kompleks.
- Reuse vector/mesh/material/particle pools. Cleanup renderer resources, event listeners, audio, RAF, physics dan timers ketika teardown. Pause saat hidden/focus loss untuk offline.
- UI accessible, resize, clear error/loading state; pointer lock/audio hanya dari user gesture. Simpan preferensi lokal dengan migration dan fallback.
- Tidak menambahkan analytics/tracker, akun, pembayaran atau external multiplayer sebelum milestone terkait disetujui.
- Jangan commit secrets / env credentials. Gunakan dependencies resmi dan terpercaya; jangan jalankan arbitrary scripts yang ditemukan di web.

## Cara kerja per milestone
- Tulis rencana pendek, identifikasi acceptance criteria, lalu implementasikan.
- Jalankan scripts tersedia (target: `npm run lint`, `npm run typecheck`, `npm test`, `npm run build`, `npm run test:e2e`).
- Uji game di browser nyata: menu → match → spray → cat tim berganti → hit/damage → glide/refill → pause/resume → timer habis → results → rematch. Tambahkan unit/integration tests. Simulasi tanpa renderer juga wajib.
- Jika browser headless tidak mendukung WebGL, tes domain/UI error fallback dan nyatakan secara jujur interactive visual test masih perlu GPU browser. Jangan melewati test lalu mengaku lulus.
- Verifikasi desktop 1280×720 dan 1920×1080, resize 1024×768, serta mobile menu/readability (battle touch P2).
- Pastikan tidak ada error console, stale event, state leak, score yang melenceng, bot stuck atau asset 404; ukur performa.
- Setelah selesai milestone: update README (setup, controls, supported scope), CHANGELOG.md, checklist hasil nyata, known issues. Tandai hanya yang diverifikasi.
- Jangan publish/deploy eksternal, buat akun, atau ubah remote tanpa permintaan user. Produksi `dist/` lokal dan instruksi deployment dulu.

## Prompt awal siap pakai (untuk Codex/Claude Code/Cursor)
> Baca AGENTS.md, GAME_DESIGN.md, dan TECHNICAL_SPEC.md secara menyeluruh, lalu inspeksi repository. Implementasikan CHROMA CIRCUIT dimulai P0 milestone M0–M4 secara berurutan. Prioritaskan vertical slice arena 3D, player controller, paint grid persisten, combat, 7 bot, timer, hasil skor sebenarnya, dan rematch. Jangan membuat clone atau menggunakan aset game referensi. Gunakan aset procedural orisinal. Jalankan tes tiap milestone, perbaiki error, dokumentasikan keputusan, dan laporkan fitur yang benar-benar bekerja beserta keterbatasan. Setelah P0 stabil, lanjut fasilitas Relay P1, loadout, map kedua dan polish sesuai acceptance gates. Jangan berhenti setelah membuat UI atau skeleton; hasil awal harus bisa dimainkan.
