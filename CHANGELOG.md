# 1.0.0-rc.3 · 18 Desember 2026

- Layar judul dan lobi memakai simulasi delapan bot di Spire Gardens. Kamera bergerak mengikuti duel dan naik di atas jembatan. Pertandingan demo tidak menambah XP, skor pertandingan pemain atau riwayat. Opsi Kurangi gerakan menghentikan demo.
- Menu menampilkan kartu Nova, senjata aktif dan tombol Kredit. Nama Muhammad Farrel Arya Anindya tercantum di judul, lobi dan panel Kredit.
- Menyesuaikan langkah terhadap jarak yang ditempuh, ayunan tubuh saat sprint dan belok, posisi kaki sepanjang lompatan, serta kompresi lutut dan kamera saat mendarat. Posisi menembak bertahan selama pelatuk ditekan. Reaksi senjata dan kamera bergantung pada jenis senjata serta waktu tembakan.
- Menambah indikator gel di punggung, detail sepatu dan jaket, rambut, kilatan laras, tanda tepi ramp, peti, tanaman, burung dan riak air. Mempertahankan hitbox, jangkauan, laju tembakan dan aturan skor.
- Bukti visual baru tersedia di [rekaman intro](evidence/intro.webm) dan [rekaman permainan](evidence/movement.webm).

# 1.0.0-rc.2 · 18 Desember 2026

- Mengganti karakter pemain, rekan, lawan dan target Latihan dengan atlet manusia bergaya kartun. Kostum Solar level 2 kini berupa ikat kepala. Progres lama tetap berlaku.
- Menambahkan kerangka dengan sendi lutut dan siku, penyesuaian posisi telapak, dua titik pegangan senjata, ayunan rambut dan pose Glide. Saat reboot, atlet muncul kembali sebagai hologram utuh. Kamera mengikuti perubahan kecepatan dan arah dengan pegas yang melemah saat membidik.
- Menambahkan pembuka dengan indikator tahap pemuatan, kamera panoramik, logo CHROMA CIRCUIT, pintasan pemilihan senjata dan informasi level di lobi.
- Menambahkan sprint tanpa stamina dengan Shift di tanah netral serta empat stasiun gel otomatis di setiap arena. Pulse, Arc dan Prism kini mempunyai jangkauan 30, 22 dan 45 m dengan kecepatan 43, 26 dan 68 m/s.
- Memisahkan aliran angka acak tiap bot, menyesuaikan urutan penilaian relay dari kedua markas dan membagi rute di sekitar tangki. Rute A* yang sama panjang di Reservoir dipilih berdasarkan posisi awal dan arah menuju pusat.

# 1.0.0-rc.1 · 18 Desember 2026

- Menambahkan interpolasi visual posisi robot dan proyektil di antara langkah simulasi 60 Hz. Kamera mengikuti ketinggian, jarak setelah penghalang dan zoom dengan pegas teredam. Input arah mouse tetap diterapkan pada frame terbaru. Jarak kamera biasa berubah dari 4,2 ke 4,55 m. Jarak fokus tetap 3,3 m.
- Menaikkan akselerasi normal menjadi 41 m/s² dan pengereman menjadi 46 m/s². Pembalikan arah memakai 62 m/s² dan kendali udara 17 m/s². Kecepatan maksimum lari dan Glide tetap 6,2 dan 9,6 m/s.
- Menganimasikan arah lari, langkah, lengan, sepatu, kemiringan saat belok, gerak melayang, pendaratan, dorongan senjata dan perakitan setelah reboot. Menambahkan suara gerak, musik hasil, confetti kemenangan, efek kilap, jejak gel, indikator lift, batas pad dan penanda lawan yang terlihat dalam 12 m.
- Memperbaiki bidikan dari dekat pagar, menipiskan tampilan rekan yang melintas di depan kamera, mengurangi jumlah objek pembentuk bayangan bot pada Medium dan memperbaiki pergantian pola tim.
- Memperbarui A* untuk membedakan tingkat dek dan memasukkan waktu tempuh lift milik tim. Bot berbagi tujuan, memperkirakan titik tembak dan menghindar. Perbaikan pada tepi sel cat mencegah bot terdiam saat menuju tempat isi ulang.
- Mempertahankan fokus keyboard ketika mengganti opsi, menambahkan navigasi tombol arah dan dukungan gamepad standar saat pertempuran. Tombol R di Latihan kini memperlihatkan urutan reboot lengkap.

# 0.9.0 · 18 Desember 2026

- M0. Proyek baru dari tiga dokumen di folder kosong. Menyiapkan Node 24, npm, TypeScript strict, Three.js, Rapier, Vite, Playwright, ESLint dan Vitest.
- M1. Menambahkan Spire Gardens, kamera bahu dengan sphere cast, gerak kapsul, Pulse, cat persisten berbobot, minimap, Glide dan isi ulang.
- M2. Menambahkan simulasi 4v4, bot A*, assist, Gel Pod, Overdrive, reboot, timer, hasil dan rematch.
- M3. Membuat robot, taman terapung, ikon, musik sintetis, kontrol, tutorial dan menu. Memperbaiki tim target latihan.
- M4. Menguji 10 rematch, resize, input tanpa pointer lock, penyimpanan rusak dan jalur WebGL gagal. Memperbaiki penutupan audio dan lubang sudut arena.
- M5. Menambahkan pad, lift dan bonus R1, Circuit Control, Arc Spitter, Prism Lance, Expert dan Reservoir Array. Memindahkan pad sisi ke (−7, −15) dan (7, 15) agar 256 sel masing-masing tidak bertumpuk dengan ramp. Membuat ramp padat dan membatasi sisi masuk graf navigasi setelah pengujian bot.
- M6. Menambahkan tantangan harian, rekor, XP, antena kosmetik, pengaturan tombol serta UI Indonesia/Inggris. Mengurangi detail grafis rendah, membatasi render menu ke 30 Hz, memisahkan bundle fisika dan grafis, memperbaiki kredit relay serta sambungan cat dek Reservoir yang sebidang.

## Keputusan implementasi

- Kapsul tidak saling menghalangi pergerakan. Proyektil tetap menguji kapsul lawan. Barrier spawn menyaring tim. Bot berbagi aturan damage, amunisi, tabrakan, perintah dan cooldown pemain.
- Grid 0,25 m memakai masker berdasarkan pusat sel untuk tepi objek. Luas ramp sesuai bidang miring. Satu permukaan memuat satu tekstur. Sel kotor ditulis bersama, maksimum 20 unggahan per detik per permukaan saat pertandingan.
- Reservoir memakai dua jembatan diagonal yang bertemu di satu dek tengah. Zona melingkar ditandai cincin dan jalur luar mengitari tangki. Lift berupa transport magnetik dengan jalur tetap.
- Aset dibuat prosedural di Three.js. Distribusi lokal ini tidak memiliki tag Git atau rilis publik. Matriks lengkap dan batas implementasi dijelaskan di QA.md.
