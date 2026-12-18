# CHROMA CIRCUIT — Game Design Document (GDD)

**Versi:** 1.0 · 18 Desember 2026  
**Status:** spesifikasi siap implementasi, bukan game yang sudah dibangun  
**Judul kerja:** CHROMA CIRCUIT (cek ketersediaan nama sebelum publikasi)  
**Target:** game web 3D third-person, desktop-first, offline vs bot, bahasa Indonesia / English.

> Dokumen ini adalah sumber kebenaran untuk desain dan gameplay. Baca bersama `TECHNICAL_SPEC.md` dan `AGENTS.md`. Semua angka balancing adalah nilai awal yang boleh dituning berdasarkan playtest; perubahan semantik dicatat di changelog.

## 1. Referensi, batasan dan tujuan

Referensi yang diberikan: https://inkwave-six.vercel.app/ (INKWAVE — Turf Riot). Halaman berhasil dibuka, tetapi inspeksi gameplay langsung terhenti pada loading karena pesan `THREE.WebGLRenderer: Error creating WebGL context`. Deskripsi video publik menyebut shooter cat 3D di arena tepi laut, dua tim berebut pengecatan sebelum waktu selesai. Tip pada halaman loading mengindikasikan mekanik masuk ke cat untuk mengisi ulang. Tidak dapat mengonfirmasi kontrol, jumlah pemain, senjata, kamera, AI, fitur multiplayer, map detail, atau algoritme asli. Jangan menganggap hal-hal itu hasil reverse engineering.

**Sasaran:** pengalaman aksi 3D yang cepat, cat yang benar-benar mengubah arena, duel ringan, dan strategi teritorial; kualitas fluiditas dan polish setara ambisi game referensi, bukan salinan desain spesifiknya.

**Jangan** mengambil kode sumber/bundle, logo, merek, karakter, musik, UI, model, tekstur, layout arena, animasi, teks, atau level dari INKWAVE maupun Splatoon. Implementasikan secara independen. Aset harus dibuat sendiri atau berlisensi jelas. Mengganti nama atau warna saja bukan diferensiasi yang cukup. Tidak perlu meniru menu loading atau skema tim referensi.

## 2. Pitch & identitas

Di kota terapung yang ditumbuhi taman energi surya, kru robot pemeliharaan berlomba menyalurkan gel pigmen konduktif ke lantai fasilitas. Lapisan pigmen membentuk jaringan yang mengisi baterai dan mengaktifkan **Circuit Relays**. Dua kru berkompetisi untuk menguasai fasilitas sebelum siklus perawatan berakhir.

- Genre: arcade arena paint-action shooter 3D dengan objective control, bukan military shooter.
- Kamera default: third-person over-the-shoulder.
- Match: 4 lawan 4, satu manusia + tiga bot vs empat bot (offline). Tidak membutuhkan akun.
- Match standar 180 detik; tutorial bebas waktu.
- Core loop: cat permukaan → manfaatkan pigmen untuk mobilitas/isi ulang → bertarung untuk area strategis → aktifkan relay → rebut ulang area lawan → lihat hasil.
- Pilar: **Paint creates paths**, pergerakan responsif, arena vertikal terbaca, bot yang aktif merebut wilayah, hasil duel yang adil, efek pigmen memuaskan.
- Audiens: pemain kasual dan kompetitif; kekerasan kartun tanpa darah, karakter shutdown/reboot saat kalah.

### Diferensiasi yang diwajibkan

| Aspek | Keputusan orisinal |
|---|---|
| Dunia | Fasilitas hidroponik di atas awan, arsitektur modular, kaca, panel tenaga surya |
| Avatar | Drone humanoid pendek dengan visor segitiga, kaki magnetik, tangki prisma; tidak ada karakter atau spesies dari game lain |
| Cat | Gel konduktif dengan pola sirkuit halus, efek basah mengilap dan kilatan partikel |
| Mobilitas | **Glide**: masuk mode roda magnetik di gel tim sendiri, tanpa berubah menjadi hewan |
| Fitur khas | Relay strategis membuka akses transport tim dan memberikan buff isi ulang lokal yang sementara |
| Arena | Tiga jalur, hub bertingkat, lorong bypass yang dapat aktif, struktur simetri rotasi |
| UI | Industrial sports dashboard, panel ramping, bentuk trapesium, pencahayaan soft neon |
| Identitas tim | Flux (turquoise) dan Ember (amber), simbol garis rangkap vs titik; dapat diganti oleh opsi kontras |

## 3. Ruang lingkup peluncuran

### P0 — MVP wajib dan harus playable

- Arena Spire Gardens, jumlah tim 4v4 offline, bot dengan difficulty Casual/Standard.
- Mode **Coverage Clash**, 180 detik; kondisi menang berdasar persentase area yang masih dikontrol; tiga rotary relay pads (fitur transport terintegrasi di tahap P1).
- Satu senjata utama Pulse Sprayer; satu gadget Gel Pod; satu ability Overdrive.
- WASD + mouse, jump, spray, glide/recharge, damage, reboot/respawn, camera collision.
- Cat persisten sepanjang match, dapat ditimpa; scoring real dari permukaan, bukan persentase acak.
- Tutorial, menu, pengaturan, pause, match, minimap, hasil pertandingan, rematch.
- Visual 3D yang terbaca, animasi procedural, audio orisinal, dukungan resize, error state GPU.

### P1 — Versi 1.0 yang direkomendasikan

- Relay lengkap dengan buff lokal dan lift rute khusus.
- Tiga loadout total, tiga difficulty, arena kedua Reservoir Array, mode Circuit Control.
- Statistik match + riwayat lokal, preset kualitas, color assist, Bahasa Indonesia/English.
- Challenge offline harian berbasis seed tanggal lokal (tidak mengklaim leaderboard global).
- UI polesan, karakter detail, soundtrack original/berlisensi, minimap jelas.
- Rebinding keyboard/menu navigasi keyboard; support mouse sensitivity dan gamepad opsional.

### P2 — Ekspansi (bukan syarat rilis lokal)

- Touch UI/mobile landscape setelah profiling, gamepad lengkap, matchmaking online server authoritative.
- Replay pendek, arena ketiga Thermal Foundry, editor map sederhana berbasis format map tervalidasi.
- Kosmetik non-pay-to-win, seasonal events, private room dan spectator online.
- Tidak ada pembayaran, chat publik, akun, atau leaderboard online di P0/P1.

## 4. Rules: kondisi menang & match flow

1. Menu → Training / Quick Match → pilih map, loadout dan bot difficulty.
2. Match loading: tampilkan progres hanya dari tahap assets/physics yang benar-benar selesai; beri error yang dapat dipulihkan. 
3. Ready (3 s) dengan gerakan dan spray terkunci; camera dapat diarahkan. Timer match mulai setelah Ready.
4. Playing: setiap tim berusaha menutupi permukaan horizontal walkable sebanyak mungkin. Cat tim dapat menggantikan cat tim lain. 
5. Batas waktu 180 s, hentikan input, AI, proyektil, score changes dan timer pada tick terakhir; tidak ada cat pasca-match.
6. Transition hasil 1,8 s; top-down snapshot dan persentase area nyata, neutral ditampilkan.
7. Win / Loss / Draw: pemenang adalah tim dengan berat area lebih tinggi; jika persis sama, hasil seri. Kill tidak menentukan kemenangan dan bukan tiebreak.
8. Rematch reset seluruh state match (seed dapat dipertahankan untuk uji), atau kembali menu.

**Poin personal (bukan penentu menang):** +1 raw credit per 0,25 m² luas yang berubah dari netral atau lawan ke tim pemain (empat sel nominal 0,25 × 0,25 m; catat luas aktual dalam m²); +50 per shutdown lawan, +25 assist, +75 relay capture. Tidak dapat farming area milik sendiri. Credit pribadi dihitung hanya jika aktor pengubah area diketahui; jangan mencampurkan nilai credit dengan persentase coverage.

**Coverage Clash:** skor akhir = luas permukaan yang dikuasai / total permukaan scoring. Kedua tim dan neutral harus berjumlah 100% (toleransi pembulatan ±0,1%). Spawn, dinding, props non-walkable, void, relay surface non-score jika ditandai demikian, tangga/lift non-score: denominator tetap. Lantai tingkat atas yang dapat dicat dihitung terpisah, tidak tertimpa XZ layer di bawah.

**Circuit Control (P1):** tiga relay menyumbang 1 poin/detik kepada tim pemilik selama aktif. Menang jika salah satu mencapai 200 poin atau sesudah 180 s; seri poin → coverage; seri keduanya → Draw. Ownership relay butuh syarat kontrol pad sebagaimana bagian 8. Jaga occupancy timer, jangan mengalokasikan reward berulang saat merebut pad sendiri.

## 5. Kontrol & camera feel

| Input desktop | Aksi |
|---|---|
| W/A/S/D | Gerak relatif yaw kamera (normalisasi diagonal) |
| Mouse | Aim bebas; yaw kontinu, pitch dibatasi -55° s.d. +65° |
| Klik kiri / tahan | Semprot senjata utama sesuai fire rate |
| Klik kanan / tahan | Fokus aim, FOV turun, movement 75% |
| Space | Jump saat grounded (buffer 100ms dan coyote 80ms) |
| Shift / tahan | Glide jika grounded di cat sendiri; recharge otomatis |
| Q | Gel Pod bila cukup pigmen, cooldown siap |
| E | Overdrive bila gauge 100% |
| F | Pilih interaksi lift yang tersedia (P1; harus dekat relay/lift) |
| Tab / tahan | Scoreboard + full map overlay |
| Esc | Pause/release mouse capture; jangan menangkap ulang tanpa aksi user |
| R | Reboot di Training saja; tidak memberi advantage pada match |

Pointer lock hanya setelah klik Start/Resume. Bila ditolak, tampilkan opsi click-drag aim untuk mouse; menu selalu bisa dipakai. Jangan menembak karena klik pada menu. On blur/visibility hidden: clear input dan pause match offline. Input re-enable setelah explicit resume. Semua tombol punya label/hotkey yang konsisten.

**Camera:** perspektif FOV 72° horizontal referensi (implementasi gunakan vertical FOV yang dikonversi pada resize), aim FOV 58° horizontal; spring follow ~12 Hz, shoulder offset +0,65 m, eye/target ±1,45 m; jarak 4,2 m, aim 3,3 m. Sphere/shape cast dari target ke posisi camera, shorten saat tertabrak, smoothing keluar dari tembok, self-avatar fade dekat camera. Reticle center-ish, proyektil dari muzzle mengikuti aim world target dari center-camera ray; cek tembok dekat muzzle agar tidak menembus cover.

## 6. Parameter awal karakter

| Parameter | Nilai awal |
|---|---:|
| Max health (HP) | 100 |
| Max gel | 100 |
| Normal speed | 6,2 m/s |
| Strafe acceleration | 32 m/s² |
| Ground braking | 38 m/s² |
| Glide speed (own gel only) | 9,6 m/s |
| Move on enemy gel | 3,8 m/s |
| Enemy gel attrition | 5 HP/detik setelah 0,8 s, tidak menurunkan HP < 25 |
| Jump vertical velocity | 7,2 m/s |
| Gravity | 21 m/s² |
| Capsule | radius 0,36 m; tinggi total 1,65 m |
| Air control | 45% dari acceleration |
| Own gel recharge during glide | 35 gel/detik |
| Passive recharge (not firing, no glide) | 8 gel/detik setelah 1 s |
| Health recovery | 15 HP/detik setelah 3 s tanpa damage, hanya di gel sendiri dan tidak firing |
| Reboot respawn | 4 s |
| Spawn protection | max 2 s, berakhir saat fire/gadget/ability |
| Overdrive duration | 6 s |

**Glide:** hold Shift saat di gel sendiri dan grounded → motor turun menjadi roda/rangka sliding, akselerasi cepat, no firing/gadget/ability selama glide, recharge dan luminance gel. Keluar dari gel tim → keluar glide secara langsung (Shift ditahan tetap dapat glide lagi ketika valid). Jump otomatis keluar glide; setelah mendarat syarat kembali dicek. Tidak bisa melewati dinding, lift tertutup, atau void. Gel dan HP clamp 0–max. Penalty gel lawan tidak diterapkan pada spawn aman. Enemy gel attrition bukan mekanik serangan mematikan sendiri. Healing dihentikan sementara saat menerima damage.

**Shutdown:** jika HP ≤0, tampilkan puff pigmen dan partikel elektronik; pemain spectate bot ally atau drone camera selama reboot. Drop paint splash kecil 0,8 m radius milik attacker (tidak terjadi saat jatuh/void), award sekali. Tidak ada gore/kekerasan realistis. Jatuh void menyebabkan shutdown tanpa attacker kecuali terdorong dalam sistem damage yang kelak ditambah.

## 7. Weapons & abilities

Karakter/kelas bisa berganti loadout sebelum match; main weapon, gadget, ability satu masing-masing. Semua data configurable, no pay-to-win.

| Senjata | Damage hit | Fire rate | Cost gel | Projectile speed | Brush radius | Effective range |
|---|---:|---:|---:|---:|---:|---:|
| Pulse Sprayer (P0) | 20 | 7/s | 3,2/hit shot | 36 m/s | 0,7 m | 18 m |
| Arc Spitter (P1, area) | 35 | 2,5/s | 9/shot | 21 m/s, gravity 10 m/s² | 1,5 m | 14 m |
| Prism Lance (P1, precision) | 34 | 2/s | 8/shot | 58 m/s | 0,5 m | 27 m |

- Pulse: slight cone spread 1,8° (ADS 0,9°), hip-fire friendly. Projectile radius 0,10 m; Pulse gravity rendah 3 m/s². Lance spread 0,35°, gravity 0. Range adalah batas jarak perjalanan proyektil; jika kadaluarsa di udara, hapus tanpa paint.
- Arc: projektil berat, memberi direct hit 35, splash enemy ≤12 dalam 1,5 m (direct target tidak terkena splash kedua). Akses ruang sempit dan cover.
- Friendly fire off, proyektil lewat ally (jangan merugikan ally). Direct hit menghentikan projektil, paint mark hanya jika permukaan paintable juga terkena; jangan mewarnai permukaan di balik dinding.
- Tidak boleh fire bila gel kurang; cue visual/audio dry. Cost sekali per shot berhasil spawn; cadence berbasis tick bukan frame rate.
- **Gel Pod (Q):** cost 35, cooldown 6 s, lob 12 m/s, gravity 18 m/s², fuse 1,15 s atau world impact jika sudah armed 0,15 s. Radius paint 2,4 m jika blast menyentuh permukaan reachable; damage max 45, linear falloff radial, line-of-sight dari blast origin. Direct character hit hanya memicu ledakan setelah armed; tidak ada double damage.
- **Overdrive (E):** charge +1,2 per m² area baru/repaint lawan yang dimiliki pemain (termasuk bagian sel), +20 per shutdown, +10 assist, max 100. Saat aktif: reload gel segera +25 (clamp max), 25% fire-rate bonus dan 20% pengurangan cost selama 6 s. Tidak mengisi charge selama aktif. Konsumsi gauge sekali pada activation; cooldown sampai durasi selesai. VFX ring prism dan HUD timer. Manfaat identik untuk bot/player.
- Semua modifier berbasis simulasi tetap; tidak menambah power melalui refresh browser.

## 8. Sistem khas: Circuit Relays (P1)

Tiga pad pada area map yang sudah ditandai. Setiap pad berukuran 4 x 4 m, kumpulan sel paintable horizontal; pad dihitung sebagai coverage biasa. Relay awal neutral. Tidak perlu menekan tombol untuk merebut: jika >65% sel pad milik Flux atau Ember secara terus-menerus 2,5 s, relay menjadi milik tim tersebut. Jika kandidat berubah atau coverage turun di bawah/tepat 65%, reset capture counter. Timer tidak maju saat pause. Ownership tetap aktif sambil coverage pemilik ≥50%; jika <50% selama 1,5 s, relay neutral. Ownership bisa langsung berpindah jika kandidat baru memenuhi 2,5 s. State machine jelas: Neutral → Contesting → Owned → Neutral atau Owned lawan. Tampilkan capture progress, ikon tim dan tekstur pad; jangan mengubah penampilan hanya berdasarkan warna.

**Reward (Coverage Clash & Circuit Control):**
- Relay Pusat R1: bonus regen +10 gel/detik untuk pemilik yang grounded di own gel dalam radius 6 m horizontal dan pada plane/layer yang sama. Maks +10 walau overlap. Efek hilang jika neutral atau direbut.
- R2/R3: aktifkan lift/transport modular terdekat, secara simetris. Ally menekan F dalam radius 1,2 m dari pad akses; server/simulasi cek ownership, line-of-sight, grounded. Lift mengantar pemain dari ground ke balcony atau sebaliknya selama 1,2 s pada jalur aman, cooldown 4 s per aktor; weapon disabled selama perjalanan. Jika ownership berubah saat perjalanan, selesaikan perjalanan untuk mencegah clip; akses baru ditolak. Transport bukan spawn teleport dan bukan area scoring.
- Relay tidak langsung menambah skor Coverage Clash; membantu kontrol rute. Circuit Control memberi poin seperti §4.
- Anti-snowball: dua ramp reguler ke balcony selalu terbuka; tidak ada jalur wajib yang terkunci relay. Bot lawan bisa counter dengan cat dari jalur normal, ada cover, kedua spawn punya akses sama.
- P0: pad dapat dicat dan disajikan sebagai area landmark, jangan menampilkan tombol interaksi sebelum fitur P1 terimplementasi.

## 9. Level design — arena orisinal

### Map A: Spire Gardens (P0)

Arena taman hidroponik terapung dengan siluet dua kubah observatorium, kanal energi, rak tanaman modular, balkon servis, dan hub reaktor. Ruang playable 72 × 48 m; koordinat ground X -36..36, Z -24..24, Y=0, utara Z negatif. Rotational symmetry 180° sekitar (0,0); Flux spawn di barat dan Ember di timur. Tidak menyalin boardwalk/harbor dari referensi.

- **Spawn base** kiri x -36..-29 dan kanan x 29..36; 4 spawn points (z -5,-2,2,5) x ±33; safety barriers/cover tanpa menutup exit; base non-score, enemy masuk spawn diblokir untuk aktor (proyektil dihentikan barrier).
- **Main gate / central lane**, |z| ≤6: hub terbuka dengan 4 panel cover offset simetri, lebar passage minimum 2,5 m. R1 di (0,0) ground dengan pad 4×4.
- **North route**, z -20..-10: jalur konservatori, planter sebagai hard cover; R2 di (-3,-14).
- **South route**, z 10..20: jalur servis simetri; R3 di (3,14).
- **Balcony**: permukaan 14×7 m berpusat (0,-10) pada Y=3,4, dan (0,10) pada Y=3,4. Roof/colliders tidak menghalangi semua spray. Jalan bawah tetap terpisah oleh paint surface IDs.
- **Ramp**: dua jalur naik reguler ke masing-masing balkon, lebar 3,2 m, kemiringan ≤26°, panjang horizontal ≥7 m untuk rise 3,4 m. Geometri P0 rapat tanpa gap; akses lift P1 di dekat R2/R3.
- **Border**: dinding transparan/railing solid yang jelas, 4 void strips di corner non-score, fall threshold y<-5. Spawns terlindungi dari tembakan jauh.
- Cover heights 1,1–2,8 m; tanaman visual tidak menutupi reticle; sediakan path lebar capsule + margin. Hindari koridor buntu panjang dan sniper sightline dari base ke base.
- Target waktu spawn → center 6–9 s normal speed dengan rute langsung, spawn safe exit ≤2,5 s. Waktu kedua tim berbeda ≤0,7 s.

```text
               UTARA (-Z)
+--------------------------------------------------+
| glass bays    NORTH / R2     upper balcony       |
|      cover [ ] ----- [pad] ----- [ ] cover       |
|                                                 |
| FLUX      >>>    HUB / R1 (+)     <<<     EMBER  |
| BASE             cover gaps                BASE  |
|                                                 |
|      cover [ ] ----- [pad] ----- [ ] cover       |
| upper balcony SOUTH / R3     glass bays         |
+--------------------------------------------------+
              SELATAN (+Z)
```

Diagram zoning, bukan blueprint mesh final; build dari koordinat, pastikan navgraph simetris dan semua permukaan punya collision yang sesuai. Pada playtest pertama buat greybox; pakai art pass setelah collision, cat, nav, dan scoring benar. Model map menggunakan data deklaratif, bukan hard-code per mode.

### Map B: Reservoir Array (P1)

Pusat daur ulang gel pada bendungan awan. Bentuk arena 64×64 m, rotasi simetri. Circular hub ground, dua jembatan diagonal melintas, ring walkway ±18 m dari pusat, dua water tanks menjadi blocker bulat. Elevated bridges pada y=3 m; ada ramp landai dan cover. Relay tengah dan dua relay di sisi berlawanan. Tangki/non-walkable bukan scoring. Air reservoir non-walkable, railing terlihat. Jangan memakai bentuk, props, atau warna map A sebagai reskin saja.

### Map C: Thermal Foundry (P2)

Pabrik pemanas gel di pegunungan: jalur conveyor yang memberi velocity kecil (prediktif), platform modular tanpa perubahan denominator scoring. Fitur pabrik bukan bagian P0/P1.

## 10. AI bot (pengalaman singleplayer utama)

AI membaca state permainan melalui interface yang sama, menggunakan tindakan yang sama dengan user; tidak telepor, menembak menembus walls, refill gratis, atau mengetahui pemain di balik halangan. 
- FSM: Spawn → SeekObjective → PaintPath → Engage → Reposition / Retreat → Recharge → Respawn. 
- Utility weights dari coverage lokal, pad relay, jarak, HP/gel, teammate density, line-of-sight; bukan random wandering.
- 3 role dinamis: Painter (fokus netral/lawan), Hunter (intercept, mengecat saat bergerak), Anchor (jaga jalur/relay). Assign tiap tim satu dari tiap role + flexible. Jika manusia pergi ke suatu sektor, ally memilih sektor lain bila aman.
- Waypoint/A* berdasarkan map walkable layers + ramp edges. Target area dari sampel grid lokal. Perlu state stuck detector: speed <0,4 m/s sepanjang 1,5 s walau input aktif → replanning; gunakan detour; jangan langsung teleport.
- Difficulty Casual: perception setiap 0,30 s, reaction 0,55–0,85 s, spread tambahan 5°, firefight kurang agresif. Standard: 0,20 s, 0,25–0,45 s, 2,5°. Expert (P1): 0,15 s, 0,16–0,30 s, 1,3°. Tidak mengubah HP/damage/gel. Perception latency hanya EA; seeded random untuk replay/test.
- Bot harus menyemprot permukaan, bukan terus menembak karakter. At gel <20 atau HP <35, cari area tim aman dan glide/refill. Prioritas heal saat tidak ditembak. 
- Hindari target semua bot berkerumun di satu relay; reservasi waypoint, separation steering, target cooldown.

## 11. Art direction, UI, audio

### Visual language

Studio sci-fi sports + taman tropis futuristis; bentuk clean geometric dengan chamfer, panel garis dan soft material roughness. Neutral arena: warm ivory (#E6E1D3), graphite (#202933), weathered teal-gray (#447477), foliage sage. Team Flux #10CFC0 (bright turquoise), Ember #F9A62B (amber); gunakan outline navy untuk kontras. Cat basah memiliki bulatan organik, streak kecil dan pola aliran, bukan decal berulang seragam. Score layer harus terbaca; buat efek pola bagi buta warna (Flux garis sejajar, Ember dots, neutral plain).

- Custom logo berbentuk dua lintasan sirkuit, bukan splat wordmark. Font bebas lisensi (mis. Space Grotesk / system fallback), logokan tulisan sendiri.
- Hero avatar: visor triangular, face icon LED, 2 short legs + thruster casing, hose ke sprayer, tangki belakang. Warna utama armor warm ivory/graphite; pita tim, symbol tim. Variasikan kepala/shell tanpa mengubah hitbox.
- Model procedural Three.js saat development; P1 ekspor glTF/GLB custom di Blender atau bikin sendiri melalui asset generator. Material reuse, atlas, LOD. Aset image generation boleh untuk poster/concept texture asalkan desain orisinal dan sumber didokumentasikan.
- Cahaya hemispheric + directional shadow terbatas, soft fog, sky gradient, ambient particles ringan. Pastikan lawan terlihat dari cover dan cat tidak terlalu luminous.
- Animations: idle bob, walk/run swing, spray recoil ringan, slide wheels retract, airborne stretch, hit flash 80ms, shutdown puff dan respawn assemble. Animasi hanya visual, hitbox mengikuti simulasi.

### UI screen map

| Layar | Konten dan fungsi |
|---|---|
| Boot | inisialisasi GPU/physics/assets, error state + Retry / Help bila gagal |
| Home | Logo kecil, hero arena/avatar 3D, Quick Match, Training, Loadout, Settings, How to Play |
| Match setup | mode, map, difficulty, loadout, tombol Start; mode yang belum selesai tidak ditampilkan |
| Training | tutorial berurutan move → aim → spray → glide → gadget → objective; Skip/Back |
| Match HUD | Timer + bar Flux/Ember/neutral atas, peta mini kanan atas, tiga relay icon (P1), crosshair, HP/gel di bawah kiri, gadget/ability di bawah kanan, objective concise |
| Pause | Resume, Settings, Restart match (konfirmasi hilang progres), Quit to menu |
| Result | arena top-down snapshot atau minimap real, area %, outcome, statistik pribadi dan tim, Rematch / Home |
| Settings | Master/Music/SFX, sensitivity, invert Y, FOV, graphics Low/Med/High, reduced motion, patterns high contrast, language, rebind input (P1) |

HUD jangan menutupi area target; margin 16–24 px, responsive 16:9 dan 4:3, text minimum 15px pada viewport 1280. Gunakan semantic DOM untuk menu, keyboard focus ring dan readable contrast. Pause/scoreboard tidak memproses input fire. Tab leaderboard bukan leaderboard online. Hanya tampilkan button yang sudah bekerja. Bahasa UI: semua strings dari dictionary i18n; P0 Indonesian default dengan fallback English, P1 keduanya lengkap.

### Game feel

- Impact paint burst, short trail, droplet sparks, decal lasting until repaint.
- Hit confirmation untuk pelaku; warning low gel/low health tidak berkedip berlebihan.
- Spring camera dan subtle shake maksimal 0,08 m/0,6°; disable pada reduced-motion.
- Shutdown: audio pop elektronik, dissolve chunk, vignette singkat; respawn countdown.
- Relay: circuit line glow dan rising chime; kemenangan: celebratory confetti ringan, tidak menghalangi statistik.
- Audio menggunakan original synth loop/effect atau lisensi sesuai; unlock WebAudio dengan user gesture, jangan autoplay sebelum persetujuan interaksi. SFX di-mix agar timer/warning terdengar. Master 70%, Music 35%, SFX 70%.

## 12. Onboarding dan progression

Tutorial sandbox kecil (16×16 m) dengan target dummy, tanpa bot lawan aktif; cat reset button, checkpoint instruksi hilang setelah didemokan, skip dipertahankan lokal. 
P1 XP kosmetik lokal: match finish 30 XP + 10 win bonus + 0–40 objective XP, tidak mengubah efek senjata. Level increment 100 XP; kosmetik berupa shell/antenna/pattern. Stats local only (wins, matches, painted area, shutdown, relay capture, last 10 result summaries). Tidak mencantumkan skill rank online. Jika localStorage unavailable, game tetap playable dan beri status "progres tidak tersimpan".

## 13. Acceptance ringkas / definisi pengalaman berhasil

- Dari home, user bisa masuk match nyata dan menyelesaikannya tanpa keyboard membuka browser shortcuts yang mengganggu.
- Mengarahkan, menembak cat, menimpa lawan, menghindar, glide recharge dan shutdown/reboot semua benar secara gameplay; AI melakukan hal sama.
- Skor coverage berubah dari data paint dan hasil selesai match merefleksikan grid; neutral tidak dianggap milik tim.
- Semua rute map dapat dilalui, karakter tidak melalui solid obstacle, kamera tidak tembus, tidak ada soft-lock.
- Arena, avatar, logo, HUD, istilah, sound, dan mekanik relay berbeda jelas dari referensi. 
- Aspek yang belum diterapkan ditulis dalam README/changelog; tidak dilabeli selesai.
- Uji detail, technical architecture, performance, dan deployment: `TECHNICAL_SPEC.md`.

## 14. Referensi kajian (bukan aset untuk disalin)

Diakses 18 Desember 2026:
- Referensi utama yang diberikan: https://inkwave-six.vercel.app/
- Deskripsi gameplay publik (sumber sekunder): https://claudevideo.org/videos/splatoon-style-ink-shooter-on-a-seaside-boardwalk-map
- Catatan creator/prompt tidak dipublikasikan: https://skilloop.dev/showcase/playable-splatoon-style-game-036304

Referensi tersebut mendukung premis genre dan cat, bukan spesifikasi parameter/map dalam dokumen ini. Semua nama fitur, nilai, map, kontrol, dan roadmap CHROMA CIRCUIT merupakan rancangan baru yang perlu diuji.
