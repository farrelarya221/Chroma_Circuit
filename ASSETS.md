# Aset dan lisensi

| Lokasi | Pembuat dan asal | Perlakuan |
|---|---|---|
| public/mark.svg, src/style.css dan ikon dalam src/ui.ts | Karya asli untuk CHROMA CIRCUIT | Ikon, tipografi layar judul dan orbit dibuat dengan SVG dan CSS |
| src/art.ts, src/athlete.ts, src/render.ts, src/motion.ts, src/map.ts | Karya asli untuk CHROMA CIRCUIT | Model, taman, tangki, atlet manusia, pakaian, rambut, kerangka, material, animasi sendi, shader gel, kamera dan efek dibuat saat runtime |
| src/lobby.css, src/ui.ts | Tata letak diadaptasi dari gambar lobi yang diberikan pengguna | Avatar Nova, ilustrasi tiga senjata, logo dan ikon dibuat di proyek. Gambar referensi tidak disertakan dalam build |
| src/showcase.ts, src/coast.ts | Karya asli untuk CHROMA CIRCUIT | Simulasi pertarungan pembuka dan kamera, shader air dan kawanan burung |
| evidence/intro.webm | Rekaman CHROMA CIRCUIT dari build lokal | Layar judul, lobi dan kredit direkam dengan Playwright melalui tests/showcase.mjs |
| src/audio.ts | Karya asli untuk CHROMA CIRCUIT | Pola nada, envelope dan efek Web Audio tanpa sampel eksternal |
| evidence/*.jpg | Pengujian game ini | Tangkapan Playwright dari beberapa tahap implementasi |
| evidence/movement.webm | Rekaman CHROMA CIRCUIT dari build lokal | Canvas WebGL direkam dengan MediaRecorder di Chrome melalui tests/preview.mjs, tanpa HUD dan suara |
| @fontsource/barlow dan barlow-condensed | Barlow Project Authors, SIL OFL 1.1 | Berkas Latin 900 italic dan 700 dari paket Fontsource, tanpa modifikasi |
| @fontsource/space-grotesk | Space Grotesk Project Authors, SIL OFL 1.1 | Berkas Latin 600 dari paket Fontsource, tanpa modifikasi |
| three dan modul examples | Three.js Authors, MIT | Paket resmi npm, dibundel oleh Vite |
| @dimforge/rapier3d-compat | Dimforge, Apache 2.0 | Paket resmi npm dan WASM tersemat, dibundel oleh Vite |

Versi dan integritas paket tercatat di package-lock.json. Salinan lisensi distribusi ada di public/licenses dan dist/licenses. Tidak ada aset unduhan dari game referensi. Tidak ada lisensi publik baru yang ditetapkan untuk karya asli proyek.
Night Bloom · src/audio.ts · Komposisi instrumental orisinal untuk CHROMA CIRCUIT, disintesis langsung melalui Web Audio.
