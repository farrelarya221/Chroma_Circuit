# CHROMA CIRCUIT

Game buatan **Muhammad Farrel Arya Anindya**.

Game arena 3D offline 4v4 untuk desktop. Kamu bermain sebagai Nova, atlet Flux bersama tiga rekan AI melawan empat atlet Ember. Semua aset dimuat dari server lokal.

[Rekaman intro dan lobi](evidence/intro.webm) · [Lihat rekaman gerakan](evidence/movement.webm) · [Lompatan](evidence/air.jpg) · [Kembali ke arena](evidence/reboot.jpg) · [Laporan pengujian](QA.md)

![Layar judul](evidence/title.jpg)

Di layar **Tekan tombol apa saja**, klik atau tekan satu tombol untuk masuk ke lobi. Pertarungan delapan bot di Spire Gardens berlanjut di latar tanpa mengubah XP atau rekor. Pengaturan **Kurangi gerakan** membekukan pertarungan pembuka.

Gunakan tombol panah dan Enter atau klik pilihanmu. **Senjata** membuka pilihan perlengkapan. Klik kartu Nova untuk rekor lokal dan **Kredit** untuk nama pembuat. Esc dari lobi kembali ke judul.

![Lobi](evidence/home.jpg)

## Mulai bermain

Di folder ini, jalankan `npm run preview` dan buka alamat yang ditampilkan, biasanya [127.0.0.1:4173](http://127.0.0.1:4173). Build lokal berada di `dist/`. Gunakan server HTTP untuk memuat modul JavaScript. Jika menyalin proyek ke mesin lain, pasang Node.js 24 lalu jalankan `npm ci` dan `npm run build` terlebih dahulu. Untuk mengubah kode, jalankan `npm run dev`.

Pilih **Latihan** untuk belajar di ruang 16 × 16 m dengan target diam. Arahkan ke lantai, semprot sambil maju, lalu tahan Shift saat menginjak gel hijau. Di menu jeda latihan kamu bisa mengulang panduan atau melewatinya. **Main** membuka pilihan arena, mode, senjata dan bot Casual, Standard atau Expert.

Langkah kaki mengikuti kecepatan atlet. Saat melompat, satu lutut naik sebelum kedua kaki bersiap untuk mendarat. Kamera mengikuti perubahan tinggi dan belokan dengan peredaman. Tahan klik kiri untuk menjaga posisi menembak di antara tembakan. Garis di tabung punggung menunjukkan sisa gel.

## Kontrol bawaan

| Kontrol | Fungsi |
|---|---|
| WASD, mouse | Bergerak dan membidik |
| Klik kiri, klik kanan | Tembak, fokus |
| Space | Lompat |
| Shift | Sprint tanpa batas stamina di lantai netral, Glide sambil mengisi ulang di gel tim |
| Q | Gel Pod, 35 gel, jeda 6 detik |
| E | Overdrive selama 6 detik ketika muatan penuh |
| F | Naik atau turun di lift R2 atau R3 milik tim |
| Tab | Tahan untuk membuka peta dan statistik |
| Esc | Jeda dan lepaskan mouse |
| R | Latihan saja, jalankan siklus reboot 4 detik |

Ubah tombol melalui Pengaturan → Atur tombol. Memilih tombol yang sudah dipakai menukar kedua fungsi. Jika browser menolak penguncian mouse, tahan tombol kanan lalu seret. Setelah berpindah tab, klik Lanjut untuk kembali.

Coba **Latihan** dan tahan D, lalu tekan Space sambil berbelok. Nova menoleh mengikuti arah lari dan menekuk kaki saat melompat. Tahan klik kanan saat bergerak menyamping untuk mengunci arah badan ke bidikan. Tekan R untuk mencoba animasi kembali ke arena. Dalam pertandingan, kamera mengikuti rekan yang masih aktif selama menunggu reboot. Aktifkan **Kurangi gerakan** untuk mengurangi ayunan kamera, perubahan sudut pandang saat berlari, efek partikel, dan transisi.

Menu mendukung Tab, Shift+Tab, Enter serta tombol arah saat fokus pada tombol. Esc kembali dari submenu. Saat bertanding, gamepad standar memakai stik kiri untuk gerak dan stik kanan untuk membidik. LT/RT untuk fokus dan tembak, A lompat, LB sprint atau Glide, RB Gel Pod, Y Overdrive, X lift, View peta, dan Start jeda. Gunakan keyboard atau mouse untuk menu. Pengujian gamepad memakai input simulasi.

## Lari dan pengisian gel

Tahan **Shift + tombol arah** saat tidak menembak atau membidik. Sprint di lantai netral mencapai 8,3 m/s tanpa menguras gel. Gel tim memberi Glide 9,6 m/s. Lepas Shift untuk menembak saat berdiri di gel tim. Gel lawan tetap memperlambat gerak.

Cari **tanda + ungu** di minimap. Setiap arena dan ruang Latihan memiliki empat stasiun di sudut area yang dapat dilalui. Injak lingkarannya untuk tambahan 90 gel per detik hingga penuh, tanpa menekan tombol. Pemain dan bot memakai aturan yang sama. Isi ulang pasif dan Glide tetap aktif.

## Pertandingan

- **Coverage Clash** berlangsung 180 detik setelah hitung mundur 3 detik. Area akhir menentukan pemenang. Sel netral tetap dihitung. Lantai atas, bawah dan ramp memiliki data masing-masing. Di hasil, gunakan Ganti lapisan untuk melihat lantai dasar.
- **Circuit Control** memberikan satu poin per detik penuh untuk setiap relay yang dikuasai. Capai 200 poin atau ungguli lawan saat waktu habis. Jika poin sama, luas cat menentukan hasil.
- Tutupi lebih dari 65% pad 4 × 4 m selama 2,5 detik. Kepemilikan hilang jika cakupan turun di bawah 50% selama 1,5 detik. R1 menambah regenerasi gel di radius 6 m pada lantai dan cat tim yang sama. Dekati pusat pad R2/R3 atau cincin di atasnya, lalu tekan F. Perjalanan 1,2 detik akan selesai meski relay berpindah tim.
- **Pulse Sprayer** (30 m) cocok untuk jalur cat yang rapat. **Arc Spitter** (22 m) melontarkan gel area dengan lintasan melengkung. **Prism Lance** (45 m) mengutamakan presisi dan jangkauan.
- Tabel hasil menampilkan area yang diubah, KO, assist (+), perebutan relay (R), dan kredit pribadi. Luas pribadi bersifat kumulatif. Untuk capture, pemain yang menyumbang sel tim terbanyak di pad mendapat kredit. Jarak memecah seri.
- **Tantangan harian** memakai seed tanggal lokal dan kombinasi mode, arena, dan senjata harian. Kartu Nova membuka rekor lokal, sepuluh ronde terakhir, XP dan ikat kepala Solar mulai level 2. Pengaturan, rekor, panduan dan tombol tersimpan di localStorage per origin.

![Pertandingan](evidence/field.jpg)

## Verifikasi dan distribusi

```powershell
npm run lint
npm run typecheck
npm test
npm run build
npm run test:e2e
```

Playwright memakai Chrome lokal. Variabel lingkungan `BROWSER_CHANNEL` menerima `msedge` atau `firefox`. Untuk Firefox, instal browser Playwright melalui `npx playwright install firefox`. Lihat [laporan QA](QA.md) untuk prosedur tambahan dan batas verifikasi.

Untuk hosting statis gunakan `npm ci`, `npm run build`, lalu layani isi `dist/` termasuk subfolder aset dan lisensi. Gunakan HTTPS untuk host publik, jangan cache HTML dalam jangka panjang. Game tidak memerlukan akun, backend, token, atau layanan eksternal. Tidak ada deployment publik.

## Dukungan dan batas

WebGL 2 diperlukan. Jika layar kompatibilitas muncul, aktifkan akselerasi grafis, perbarui driver atau browser, lalu coba lagi. Kehilangan konteks GPU memerlukan pemuatan ulang dan menghapus progres pertandingan berjalan. Jika frame turun, pilih grafis rendah. Preset ini menonaktifkan bayangan dinamis dan menyederhanakan model bot serta latar. Simulasi berjalan tetap 60 Hz dengan maksimum lima langkah per frame dan dapat melambat saat overload.

Fokus pengujian pada Windows desktop dengan keyboard dan mouse. Ponsel hanya mendukung navigasi menu. Kontrol sentuh pertempuran, navigasi menu lewat gamepad, multiplayer, replay dan arena Thermal Foundry belum disediakan. Tidak ada tracking. Lihat [aset](ASSETS.md) dan [perubahan](CHANGELOG.md).
