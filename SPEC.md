# Axle 2048 — SPEC (Faz 2–4 Tamamlanmış Sürüm)

## 1. Konsept ve Modlar
**Axle 2048**, Rush Hour'ın eksen-kilitli blok trafiği ile 2048'in kaydır-birleştir mekaniğini **5×5** ahşap/seramik bir tahtada birleştiren portre-öncelikli, %100 offline mobil bulmaca oyunudur.

- **Tahta:** `5×5` ızgara (`row: 0..4`, `col: 0..4`), üst merkezde (`col = 2`) açık sıcak kehribar çıkış kapısı (`1.04 wu` açıklık, `0.07 wu` dikmeler, yön chevroni).
- **Bloklar:** Her blok `1×2` ve eksen-kilitlidir (`H` yatay, `V` dikey). Aynı eksende ve eşit değerde kafa kafaya çarpışan iki blok hamlede **bir kez** `value * 2` olarak birleşir ve 2 hücre açar.
- **4 Aktif Mod:**
  1. **Bölümler (`puzzle`):** 20 adet BFS ile doğrulanmış, birleşme zorunlu bölüm (`2–14` hamle, 4 bölüm grubu, `1–3★` ustalık).
  2. **Günlük (`daily`):** UTC `YYYY-MM-DD` anahtarıyla offline deterministik tohum, benzersiz ödül anahtarı ve günlük seri takibi.
  3. **Dereceli (`ranked`):** Seeded sonsuz mod, geri alma/ipucu kapalı, doğal kilitlenmede anti-farm ödül ve skor rekoru.
  4. **Alıştırma (`practice`):** Serbest deneme modu, undo açık, ilerleme/ödül yazmaz.

## 2. Görsel Yön, Temalar & Kozmetikler (Sıfır P2W)
- **3 Tahta Teması:** `nordic_oak`, `kyoto_slate`, `terracotta_sun` (`THEMES` sabitleri).
- **3 Taş Yüzeyi:** `matte_ceramic` (`0.82`), `brushed_porcelain` (`0.52`), `glazed_stone` (`0.30`).
- Tüm tema/yüzey değişimleri **+0 ekstra draw call** üretir; kural, çarpışma, zamanlama ve ödülleri değiştirmez.
- **Dinamik Kamera Çerçeveleme:** `computeBoardCameraPose()` gerçek HUD `getBoundingClientRect()` sınırlarını kullanarak `390×844` ve `360×780` dahil her portre ekranda 5 sütun, alt meşe çerçeve ve üst çıkış kapısını kırpmadan ve HUD ile çakışmadan güvenli alana sığdırır.

## 3. Game Feel & VFX (`reducedMotion` uyumlu)
- Dokunma mikro-çekiş (`<= 0.06 wu`, yalnızca izinli eksen, `120 ms` ease-out dönüş)
- Çarpışma squash & stretch (`0.94 / 1.03`, `140 ms`; kilitli hamlede `0.97 / 1.015`, `100 ms`)
- Birleşmede `35 ms` görsel hit-stop, `1 → 1.08 → 1` büyüme (`180 ms`)
- `InstancedMesh` altın birleşme kıvılcımları (`12` adet, havuz limiti `96`, yerçekimi `2.0 wu/s²`)
- `InstancedMesh` kayma tozu (`4` adet, havuz limiti `32`, max opaklık `0.22`)
- Tek havuzlanmış birleşme şok dalgası halkası (`0.12 → 0.65 wu`, `240 ms`)
- Seeded sönümlü kamera sarsıntısı (yalnızca birleşme, zirve `0.025 wu`, `180 ms`)
- Yaşayan 3D menü arka planı (`<= 2° / 12 s` salınım, `<= 0.025 wu / 3 s` süzülme)
- `reducedMotion` açıkken sarsıntı, hit-stop ve nabız yerine `100 ms` statik vurgu.

## 4. Performans, Ses, Haptics & Meta Shell
- **Bütçe:** `pixelRatio <= 2`, `shadowMap.enabled = false`, `drawCalls <= 80`, `triangles <= 150000`.
- **Pil/GPU Koruması:** `document.hidden` veya opak tam ekran sekme/modal (`Bölümler`, `Ödüller`, `Vitrin`, `Ayarlar`, özet) açıkken WebGL `render()` döngüsü durdurulur.
- **İpucu Worker:** `AIWorkerClient` ayrı ES-module Web Worker (`AI.worker.ts`) ile çalışır; `requestId`/`matchId`/`profile` doğrulaması ile eski yanıtları yok sayar.
- **Kayıt & Anti-Farm:** `ProfileStore` (`axle_2048_profile` v2), v1 göçü, `readOnlyLock` koruması, idempotent `claimChest()` ve `settleMatch()`.
- **Ses & Titreşim:** Offline prosedürel Web Audio (`AudioManager.ts`) + güvenli `@capacitor/haptics` sarmalayıcısı (`src/ui/haptics.ts`).
- **QA Sorgu Parametreleri:** `?screen=play`, `?level=<1..20>`, `?tab=<home|levels|rewards|shop>`, `?theme=<id>`, `?finish=<id>`, `?reducedMotion=1`.
- **Offline:** `vite.config.ts` içinde `base: './'`, sıfır harici CDN/font/URL.

## 5. Kontroller
- Dokunmatik / Fare: Kaydırma (`24px` eşik)
- Klavye: Ok tuşları / `WASD`, `Z` Undo, `R` Reset, `H` Hint, `M` Ses, `Esc` Modal kapat
