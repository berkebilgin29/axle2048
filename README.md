# Axle 2048

**Rush Hour (Parking Jam) × 2048** mekaniklerini birleştiren, tek elle dikey (portrait) oynanan, %100 offline-first 3D bulmaca oyunu (Three.js + TypeScript + Vite + Capacitor).

**Canlı Demo:** https://axle2048-play.netlify.app

---

## Oyun Mantığı

- **5×5 Eksen Kilitli Tahta:** Tüm bloklar `1×2` dikdörtgendir ve yalnızca kendi ekseninde kayar:
  - **Sola / Sağa kaydırma (`←` / `→`):** Yalnızca yatay (`< >`) bloklar hareket eder; dikey bloklar sabit kalır.
  - **Yukarı / Aşağı kaydırma (`↑` / `↓`):** Yalnızca dikey (`^ v`) bloklar hareket eder; yatay bloklar sabit kalır.
- **Kafa Kafaya Birleşme (Trafik Eritme):** Aynı şeritteki iki eşit değerli blok çarpıştığında birleşerek tek bir `2×` bloğa dönüşür ve **2 hücrelik yol açar** (her blok tek hamlede en fazla 1 kez birleşir).
- **Hedef Çıkışı:** Bulmaca ve Günlük modlarda taçlı **altın dikey blok**, orta sütunun (`col 2`) önü tamamen açıldığında yukarı kaydırılarak üstteki ışıklı çıkış kapısından çıkar.
- **4 Oyun Modu:**
  - **Bölüm (40 Küratörlü Seviye · 8 Bölüm Dünyası):** Gerçek BFS çözücüyle doğrulanmış, tamamı birleşme gerektiren, 2→14 hamlelik zorluk eğrisi, 8 farklı bölüm teması ve 1–3★ ustalık sistemi.
  - **Günlük (Daily):** Her gün tarih tohumundan deterministik üretilen, BFS-doğrulanmış benzersiz bulmaca ve günlük seri takibi (yerel gece yarısında değişir).
  - **Sonsuz (Endless):** Adaptif yükselen üretim kademeleri ve akıllı şerit uyumu (lane affinity) ile oyuncular `16`, `32`, `64`, `128+` taşlarına tırmanabilir; Undo/Hint kapalıdır ve erken teslimiyet anti-farm kuralına tabidir.
  - **Alıştırma (Practice Endless):** Ödülsüz serbest deneme modu (Undo açık).
- **Oynanış Cilaları:**
  - İki aşamalı kayma → temas anı birleşme koreografisi (`35 ms` hit-stop, şok dalgası, kıvılcım, ses & titreşim tam çarpışmada).
  - 1 slotluk girdi kuyruğu (hızlı ardışık kaydırmalar yutulmaz).
  - Akıllı eksen-farkında sürükleme tepkisi (`getMovableBlockIds`).
  - Proaktif çıkmaz (dead-end) tespiti + anında `Undo` / bitiş ekranından geri alma.
  - Web Worker tabanlı 4 profilli BFS İpucu çözücüsü (`Rahat`, `Standart`, `Taktik`, `Usta`).

---

## Görseller & Sanat Yönü

- **Konsept & Ekran Görüntüleri:** [`docs/visuals/`](./docs/visuals/)
  - `concept-mockup.jpg` — İlk görsel konsept maketi
  - `play-500x844.png` — İskandinav Meşe canlı oyun ekranı
  - `home-390x844.png` — Yaşayan 3D ana menü
  - `theme-kyoto-390x844.png` — Kyoto Taş + Sırlı Taş teması
  - `theme-terracotta-390x844.png` — Terracotta Güneş + Fırçalı Porselen teması
- **8 Tahta Teması × 3 Taş Yüzeyi (`+0` draw call, sıfır P2W, otomatik bölüm teması destekli):** `Klasik Meşe`, `Yeşim Masa`, `Kırmızı Kutu`, `Ceviz & Pirinç`, `Ege Mermeri`, `Gece Mürdümü`, `Altın Kum`, `Büyük Obsidyen` × `Mat Seramik`, `Fırçalı Porselen`, `Sırlı Taş`.
- **Belgeler:** [`SPEC.md`](./SPEC.md) · [`BRIEF.md`](./BRIEF.md) · [`PROMPT.md`](./PROMPT.md) · [`docs/art-direction/phase2-4-art-spec.md`](./docs/art-direction/phase2-4-art-spec.md) · [`docs/architecture/phase2-4-architecture.md`](./docs/architecture/phase2-4-architecture.md) · [`docs/architecture/gate4-report.md`](./docs/architecture/gate4-report.md)

---

## Klasör Yapısı

```text
axle2048/
├── src/
│   ├── contracts/          # Saf TypeScript veri ve port sözleşmeleri
│   ├── game/
│   │   ├── rules/          # Saf TS kurallar motoru, 20 bölüm, günlük üretici, BFS çözücü
│   │   ├── ai/             # ES-module Web Worker çözücü & istemci
│   │   └── progression/    # ProfileStore v2 (göç, salt-okunur kilit, kozmetikler, ödüller)
│   ├── scene/              # Three.js r187 sahne, Board, prosedürel dokular (~31 draw call)
│   ├── audio/              # Offline prosedürel Web Audio sentezleyici
│   ├── ui/                 # Safe-area mobil HUD & haptics köprüsü
│   ├── style.css
│   └── main.ts
├── tests/                  # rules, ai, balance, progression, render budget (37 test)
├── docs/                   # Mimari, sanat yönü, Gate 4 raporu ve visuals/
├── qa/                     # Görsel QA kontrol listesi ve yakalamalar
├── capacitor.config.ts     # iOS/Android Capacitor 7 yapılandırması
├── vite.config.ts          # base: './', ES-module worker build
└── package.json
```

---

## Kurulum & Çalıştırma

```bash
npm install
npm run dev       # Geliştirme sunucusu
npm test          # 37 birim/AI/denge/bütçe testi
npm run build     # TypeScript + Vite üretim derlemesi (dist/)
npm run preview   # Derlenmiş sürümü önizle
```

### Kontroller
- **Mobil / Fare:** Tahta üzerinde herhangi bir yerden kaydır (`←`, `→`, `↑`, `↓`)
- **Klavye:** `Ok Tuşları` / `WASD` hareket · `Z` Geri Al · `H` İpucu · `R` Sıfırla · `M` Ses
