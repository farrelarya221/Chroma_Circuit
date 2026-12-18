# Laporan pengujian CHROMA CIRCUIT

1.0.0-rc.3 · 18 Desember 2026 · Windows · Node 24.16.0 · npm 11.13.0 · Intel Core i7-13650HX · NVIDIA GeForce RTX 3050 Laptop 6 GB, ANGLE D3D11.

## Verifikasi RC3

- Lint, typecheck, 44 tes Vitest di 7 berkas, build produksi dan 12 tes Playwright berhasil. Ketiga tes langkah tambahan memeriksa perpindahan telapak pada kecepatan 3,8, 6,2 dan 8,3 m/s. Seluruh 17 berkas dalam CHROMA_CIRCUIT_web.zip cocok dengan dist menurut SHA-256.
- Uji pembuka memastikan delapan bot menembak, area berubah, kamera bergerak, waktu berlanjut saat satu tombol ditekan dan kredit tampil. Tes mempercepat akhir demo untuk mengecek pergantian ronde tanpa menyimpan rekor. Saat mulai bermain, pertandingan baru memiliki tujuh bot, gel penuh dan skor area kedua tim nol.
- Pengujian lain mencakup lari, isi ulang, Glide, belokan, lompatan, bidikan, hit, reboot, jeda, penyimpanan, pengaturan, gamepad simulasi, WebGL gagal dan sepuluh rematch dipercepat. Lobi diperiksa di 390 × 844, 1024 × 768, 1280 × 720 dan 1920 × 1080.
- [Chrome 159](evidence/production.json) memuat index-BLbPhNn3.js. Semua 12 kombinasi arena, mode dan senjata lulus hingga menembak, gel berkurang, jeda dan kembali ke lobi tanpa error konsol, kegagalan HTTP atau exception halaman. Pengukuran awal Spire Gardens menunjukkan 76 draw calls dan 204.456 segitiga di Medium, 55 draw calls dan 83.046 segitiga di Low dengan gerakan dikurangi.
- [Ronde penuh Reservoir](evidence/reservoir-rc3.json) di build RC3 awal sebelum revisi lintasan kamera pembuka, detail arena dan pose tahan tembak selesai dalam 103,27 detik, tanpa error konsol. [Hasilnya](evidence/reservoir-rc3-results.jpg) 7–200 pada Circuit Control Expert dengan Arc Spitter. Input pemain hanya otomatis di bagian awal. Sampel 30 detik pada 1920 × 1080 Medium menghasilkan median interval callback requestAnimationFrame 6,9 ms dan p95 7,1 ms. Ronde ini memeriksa alur sampai hasil, tanpa mengukur peluang menang pemain manusia.
- [Video pembuka](evidence/intro.webm) 16 detik dan [rekaman permainan](evidence/movement.webm) 10,17 detik direkam dari produksi akhir, tanpa audio. Keduanya berhasil diputar di Chrome hingga selesai pada 1280 × 720. Jalankan `node tests/showcase.mjs` dan `node tests/preview.mjs` saat server preview aktif untuk membuat ulang.
- RC3 diuji di Chrome pada Windows. Hasil Edge dan Firefox di bagian berikut berasal dari RC2.

## Verifikasi RC2

- `npm run lint`, `npm run typecheck`, `npm test` dan `npm run build` berhasil. Ada 41 tes Vitest di 7 berkas. Semua 17 berkas di ZIP mempunyai hash SHA-256 yang sama dengan berkas di dist.
- Tes pengendali memeriksa sprint selama 10.800 langkah tanpa gel, jangkauan terbang tiga senjata melampaui batas lama dan isi ulang kedua tim di 4 sudut untuk tiap arena termasuk Latihan. Pemeriksaan 100 seed memastikan pelari yang mengikuti jalur Pulse lurus bisa masuk Glide. Deteksi baru memeriksa sisi luar telapak kaki ketika pusat kapsul berada di sel netral.
- Jangkauan dihitung sepanjang lintasan dari ujung senjata. Gravitasi, sudut tembak dan penghalang bisa membuat jarak horizontal lebih pendek. Shift mempercepat lari di lantai netral saat tidak menembak atau membidik. Glide tetap memerlukan sentuhan pada cat tim.
- Pengujian tampilan mencakup layar judul, pemilihan senjata, pergantian bahasa, pergerakan, interaksi dengan target, pengisian otomatis, fokus kamera, jeda, pengaturan dan 10 rematch dipercepat. Perangkat input fisik yang terhubung tidak diperlukan untuk tes gamepad simulasi.

## Pengujian browser dan performa RC2

- Kesebelas tes Playwright Chrome lulus, termasuk masuk Glide dari sprint dan pengisian di sudut Latihan. Screenshot lobi tersedia untuk [390 × 844](evidence/home-390.jpg), [1024 × 768](evidence/home-1024.jpg), [1280 × 720](evidence/home.jpg) dan [1920 × 1080](evidence/home-1920.jpg).
- Chrome 159, [Edge 159](evidence/production-msedge.json) dan [Firefox 162](evidence/production-firefox.json) masing-masing memuat index-DSN0krtr.js dan lulus 12 kombinasi dua arena, dua mode dan tiga senjata tanpa kegagalan HTTP, exception halaman atau error konsol. Setiap kombinasi diuji hingga menembak, penggunaan gel, jeda dan kembali ke lobi. Pengujian juga memeriksa bahwa pintasan dev untuk mengakhiri ronde tidak tersedia.
- [Satu ronde produksi](evidence/reservoir-rc2.json) Circuit Control, Reservoir Array, Expert, Arc Spitter, 1920 × 1080 Medium pada Chrome selesai dalam 142,46 detik termasuk transisi. [Hasil](evidence/reservoir-rc2-results.jpg) menunjukkan 51–200 untuk Ember. Input pemain diotomatisasi pada awal ronde dan bot bermain hingga akhir. Tidak ada error konsol. Dalam sampel 30 detik pada DPR 1, median interval requestAnimationFrame 6,9 ms, p95 7,1 ms dan maksimum 21 ms. Angka tersebut mengukur ritme callback browser pada laptop pengujian.
- Di awal Spire Gardens, Medium mencatat 73 draw calls dengan 184.910 segitiga. Low dengan gerakan dikurangi mencatat 53 draw calls dengan 75.720 segitiga. Resource Timing Chrome mencatat 1,88 MB badan respons terkompresi pada pemuatan awal.
- Rekaman pergerakan produksi berhasil diputar di Chrome hingga selesai, 1280 × 720 selama 9,95 detik.

## Keseimbangan bot

Semua simulasi menggunakan Coverage Clash Standard dengan delapan bot, tanpa renderer. Sasaran utama ialah rute yang setara pada sisi berlawanan, tanpa mengubah HP, gel, damage atau skor salah satu tim. Uji khusus memeriksa bahwa rute A* dari empat pasang spawn ke relay terdekat saling mencerminkan. Pengukuran diam mengambil sampel setiap 0,5 detik dengan perpindahan di bawah 0,15 m, di luar waktu Glide, lift atau reboot.

| Arena dan sampel | Menang Flux / Ember | Rata-rata area Flux / Ember | Diam terlama | Perjalanan lift |
|---|---:|---:|---:|---:|
| Spire Gardens, 1–30 | 12 / 18 | 30,21% / 31,17% | 2 dtk | 44 |
| Reservoir Array, 1–30 | 17 / 13 | 25,20% / 25,09% | 2 dtk | 31 |
| Reservoir Array, 31–90 | 31 / 29 | 25,17% / 25,00% | 2 dtk | 50 |
| Reservoir Array, total 1–90 | 48 / 42 | 25,18% / 25,03% | 2 dtk | 81 |

Pada seed 1–30 di Reservoir, [RC1](evidence/balance-motion.json) menghasilkan 21 kemenangan Flux dan 9 Ember. Dengan senjata baru sebelum koreksi rute setara, gabungan [seed 1–30](evidence/balance-arena.json) dan [31–90](evidence/reservoir-31-90.json) memberi 34 kemenangan Flux dan 56 Ember. Hasil akhir untuk algoritme rute tersimpan di [dua arena](evidence/paired-arenas.json) dan [60 simulasi tambahan](evidence/paired-reservoir.json). Data rute diperoleh sebelum koreksi kontak sepatu pada sel netral. Bot mengaktifkan Glide ketika pusat kaki sudah di cat tim. Selisih hasil sampel tidak membuktikan peluang menang 50% untuk pemain manusia atau mode lain.

## Bukti dan reproduksi

- [Judul](evidence/title.jpg), [lobi](evidence/home.jpg), [lompatan](evidence/air.jpg), [stasiun gel](evidence/refill.jpg), [kembali ke arena](evidence/reboot.jpg), [Reservoir](evidence/reservoir.jpg), [video gameplay](evidence/movement.webm).
- Jalankan `npm run test:e2e` untuk Playwright. Saat preview tersedia di 127.0.0.1 port 4173, jalankan `node tests/production.mjs` atau `node tests/preview.mjs` untuk merekam canvas tanpa HUD dan audio. Untuk memilih browser matriks produksi, set BROWSER_CHANNEL ke msedge atau firefox. Chrome menjadi pilihan bawaan.
- Untuk ronde penuh Reservoir pada preview sementara, set CIRCUIT=1, ROUNDS=1 dan RUN=reservoir-rc3 lalu jalankan `node tests/rounds.mjs`. Untuk simulasi Standard gunakan BALANCE=1 dan `npm test -- tests/balance.test.ts`. Tambahkan RESERVOIR=1 untuk sampel 31–90.
- Hasil terdahulu mencakup [tiga ronde Spire Gardens P0](evidence/p0.json) dan [satu ronde penuh Spire RC1](evidence/final.json). Bukti tersebut menggunakan model karakter lama.

## Batas verifikasi

Tes dilakukan otomatis di satu laptop Windows. Safari/macOS, GPU terintegrasi, gamepad fisik dan kendali sentuh saat bertanding belum diuji. Penilaian rasa kontrol dan keseimbangan pertandingan manusia memerlukan playtest. Uji rematch memantau jumlah aktor, geometri dan tekstur. Analisis heap penuh belum dilakukan. Kehilangan konteks grafis memerlukan muat ulang.

Vite memberi peringatan ukuran chunk Three.js dan Rapier dengan WASM tersemat. Aset dibundel lokal. Tidak ada deployment publik.
