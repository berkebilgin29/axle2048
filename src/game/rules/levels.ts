import type { LevelDef, Orientation } from '../../contracts/index.ts';
import { EXIT_COL } from './engine.ts';

export interface CuratedLevel extends LevelDef {
  title: string;
  chapter: 1 | 2 | 3 | 4 | 5 | 6 | 7 | 8;
  minMoves: number;
  parMoves: number;
}

type Placement = readonly [orientation: Orientation, row: number, col: number, value: number];

function level(
  id: number,
  title: string,
  subtitle: string,
  chapter: CuratedLevel['chapter'],
  minMoves: number,
  placements: readonly Placement[],
): CuratedLevel {
  return {
    id, name: title, title, subtitle, chapter, minMoves, parMoves: minMoves,
    seed: 1000 + id,
    exitCol: EXIT_COL,
    // The first placement is the golden target in every curated board.
    blocks: placements.map(([orientation, row, col, value], index) => ({
      orientation, row, col, value, ...(index === 0 ? { isTarget: true } : {}),
    })),
  };
}

/** 40 BFS-verified, merge-mandatory curated levels across 8 chapters in non-decreasing difficulty. */
export const LEVELS: readonly CuratedLevel[] = [
  level(1, "İlk Birleşme", "Üstteki 2’leri sağa kaydırıp birleştir, sonra altın bloğu çıkar", 1, 2, [
    ['V', 3, 2, 32], ['V', 0, 0, 4], ['H', 1, 1, 2], ['H', 1, 3, 2],
  ]),
  level(6, "İkiz Taç", "Çıkışı açmak için iki altın bloğu yukarıda birleştir", 1, 2, [
    ['V', 3, 2, 16], ['V', 0, 2, 16],
  ]),
  level(2, "Altın Sentez", "Üst satırı temizlerken altın çifti birleştir", 1, 3, [
    ['V', 3, 2, 16], ['V', 1, 2, 16], ['H', 0, 0, 2], ['H', 0, 2, 2], ['V', 0, 4, 8], ['V', 2, 4, 8], ['H', 2, 0, 4], ['H', 4, 0, 2], ['H', 4, 3, 2],
  ]),
  level(7, "Alt Kavşak", "Üstü açmadan önce altta manevra alanı yarat", 1, 3, [
    ['V', 2, 2, 16], ['H', 0, 2, 4], ['V', 1, 4, 2], ['V', 1, 0, 8], ['H', 0, 0, 4], ['H', 1, 2, 2],
  ]),
  level(21, "Dar Geçit", "Önce üstteki çifti birleştir, sonra yolu aç", 1, 3, [
    ['V', 3, 2, 2], ['V', 0, 1, 8], ['V', 1, 3, 2], ['V', 2, 0, 2], ['V', 3, 3, 8], ['V', 1, 4, 4], ['V', 1, 2, 2], ['V', 0, 0, 2], ['V', 3, 4, 2], ['H', 0, 2, 8],
  ]),
  level(8, "Altın Kapı", "Hedefi birleştirmeden önce yan trafiği kaydır", 2, 4, [
    ['V', 3, 2, 4], ['V', 0, 2, 4], ['H', 2, 2, 4], ['V', 1, 4, 8], ['V', 2, 0, 2],
  ]),
  level(9, "Sol Omuz", "Çıkış açılmadan önce sol şeritte yer aç", 2, 4, [
    ['V', 3, 2, 8], ['H', 2, 0, 4], ['H', 3, 3, 4], ['V', 3, 0, 2], ['H', 1, 1, 16], ['V', 0, 0, 2], ['V', 1, 4, 8],
  ]),
  level(22, "Sakin Akış", "Yan şeridi kaydırarak merkez hattı aç", 2, 4, [
    ['V', 3, 2, 8], ['H', 1, 3, 8], ['H', 0, 3, 16], ['H', 1, 0, 8], ['V', 2, 4, 8], ['H', 2, 1, 16], ['V', 0, 2, 8], ['V', 2, 0, 16], ['V', 2, 3, 8], ['H', 4, 3, 4],
  ]),
  level(3, "Çapraz Kilit", "Merkezi açmadan önce dikey blokları kaydır", 2, 5, [
    ['V', 3, 2, 32], ['H', 4, 3, 4], ['V', 1, 4, 2], ['H', 1, 1, 2], ['V', 3, 0, 8], ['H', 2, 0, 8], ['V', 0, 0, 4], ['V', 2, 3, 2], ['V', 3, 1, 4], ['H', 0, 1, 2], ['V', 0, 3, 2],
  ]),
  level(10, "İkili Geçit", "Orta satırı aç, sonra karşı tarafı temizle", 2, 5, [
    ['V', 2, 2, 4], ['V', 0, 0, 2], ['V', 3, 0, 2], ['V', 3, 4, 2], ['V', 0, 3, 2], ['H', 2, 0, 4], ['H', 2, 3, 4], ['H', 0, 1, 16], ['H', 1, 1, 16], ['V', 0, 4, 2],
  ]),
  level(23, "Çifte Hamle", "İki ekseni sırayla kaydırıp boşluk yarat", 3, 5, [
    ['V', 2, 2, 2], ['V', 3, 3, 2], ['V', 0, 1, 8], ['H', 2, 0, 8], ['V', 0, 4, 4], ['H', 1, 2, 2], ['H', 2, 3, 8], ['H', 0, 2, 4],
  ]),
  level(24, "Köşe Kilidi", "Köşedeki sıkışıklığı birleşmeyle çöz", 3, 5, [
    ['V', 3, 2, 16], ['H', 4, 3, 2], ['V', 2, 3, 16], ['V', 0, 3, 16], ['H', 2, 0, 16], ['V', 1, 2, 16], ['V', 2, 4, 16], ['V', 0, 0, 16], ['H', 0, 1, 16],
  ]),
  level(11, "Çift Makas", "İki yatay birleşme tahtanın farklı yerlerini açar", 3, 6, [
    ['V', 3, 2, 16], ['H', 2, 1, 8], ['H', 1, 1, 4], ['H', 4, 0, 8], ['V', 0, 0, 8], ['H', 3, 0, 8], ['H', 2, 3, 8], ['V', 0, 4, 2], ['H', 4, 3, 8],
  ]),
  level(12, "Taç Aktarımı", "Hedef ilerlemeden önce kendi eşi ile birleşmeli", 3, 6, [
    ['V', 3, 2, 16], ['V', 1, 2, 16], ['V', 3, 4, 8], ['H', 4, 0, 2], ['V', 0, 4, 2], ['V', 3, 3, 16], ['V', 0, 0, 8], ['V', 1, 3, 4], ['H', 2, 0, 8], ['H', 0, 1, 4], ['H', 3, 0, 4],
  ]),
  level(25, "Denge Hattı", "Üst ve alt satırları dengeli boşalt", 3, 6, [
    ['V', 3, 2, 2], ['V', 1, 4, 16], ['H', 0, 1, 16], ['H', 3, 0, 16], ['H', 1, 2, 16], ['H', 2, 1, 2], ['V', 0, 0, 16], ['H', 0, 3, 16], ['H', 4, 3, 2],
  ]),
  level(26, "Sıkı Düzen", "Orta sütunu açmak için yan birleşmeyi hazırla", 4, 6, [
    ['V', 3, 2, 8], ['H', 4, 3, 16], ['H', 0, 2, 2], ['V', 1, 0, 8], ['H', 2, 2, 8], ['V', 0, 4, 2], ['H', 1, 2, 16], ['H', 0, 0, 2], ['V', 2, 1, 8], ['H', 4, 0, 16],
  ]),
  level(4, "Zincir Tepkime", "Merkezden geçmeden önce yan ekseni serbest bırak", 4, 7, [
    ['V', 3, 2, 32], ['H', 0, 0, 2], ['H', 0, 2, 2], ['V', 0, 4, 4], ['V', 1, 0, 8], ['H', 1, 1, 4], ['V', 2, 4, 4], ['H', 2, 1, 4], ['H', 4, 3, 2], ['H', 4, 0, 2],
  ]),
  level(13, "Dört Şerit", "Hedefi ve üç yatay birleşmeyi sıraya koy", 4, 7, [
    ['V', 3, 2, 16], ['H', 0, 1, 2], ['H', 4, 0, 8], ['V', 0, 0, 16], ['H', 4, 3, 8], ['H', 2, 0, 4], ['V', 0, 4, 16], ['V', 0, 3, 8], ['H', 3, 3, 4], ['V', 1, 2, 16], ['H', 3, 0, 4], ['H', 2, 3, 4],
  ]),
  level(27, "Çapraz Akış", "Yatay trafiği eritip dikey koridoru aç", 4, 7, [
    ['V', 3, 2, 8], ['H', 2, 1, 4], ['V', 1, 0, 2], ['V', 3, 0, 2], ['H', 0, 2, 2], ['V', 0, 1, 2], ['V', 3, 1, 2], ['V', 1, 3, 2], ['V', 0, 4, 8], ['H', 4, 3, 8],
  ]),
  level(28, "Kıvrım Yolu", "Önce geri çekil, sonra birleşmeyle ilerle", 4, 7, [
    ['V', 3, 2, 16], ['H', 3, 3, 8], ['H', 0, 0, 16], ['V', 2, 0, 2], ['H', 2, 1, 8], ['V', 1, 4, 2], ['H', 4, 0, 16], ['H', 4, 3, 8], ['H', 1, 2, 8], ['H', 0, 2, 16],
  ]),
  level(14, "Uçtan Uca", "Orta trafiği kaydırmak için iki dış satırı kullan", 5, 8, [
    ['V', 3, 2, 32], ['H', 1, 2, 4], ['V', 1, 4, 8], ['V', 1, 0, 4], ['H', 4, 3, 8], ['H', 2, 1, 4], ['H', 0, 3, 8], ['H', 3, 3, 8], ['H', 4, 0, 8], ['H', 0, 0, 8],
  ]),
  level(15, "Kaymalı Kavşak", "Bir yatay ve bir dikey darboğazı sırayla aç", 5, 8, [
    ['V', 3, 2, 4], ['V', 1, 0, 8], ['H', 2, 1, 8], ['H', 1, 1, 4], ['V', 2, 4, 16], ['H', 4, 0, 8], ['V', 0, 4, 16], ['V', 1, 3, 2], ['H', 0, 2, 8], ['H', 0, 0, 8], ['H', 4, 3, 4],
  ]),
  level(29, "Derin Kavşak", "Üst bloğu kaydırıp alt birleşmeye yer aç", 5, 8, [
    ['V', 3, 2, 4], ['H', 4, 3, 8], ['H', 0, 2, 8], ['H', 1, 1, 4], ['V', 0, 0, 4], ['V', 2, 4, 4], ['H', 1, 3, 4], ['H', 2, 2, 4], ['V', 2, 0, 4], ['V', 2, 1, 4], ['H', 4, 0, 4],
  ]),
  level(30, "Düğüm Noktası", "Merkezdeki düğümü iki aşamada çöz", 5, 8, [
    ['V', 3, 2, 2], ['V', 1, 0, 8], ['H', 3, 0, 8], ['H', 1, 1, 8], ['H', 0, 2, 4], ['H', 4, 3, 8], ['V', 1, 4, 4], ['V', 2, 3, 2], ['H', 0, 0, 4], ['H', 2, 1, 8],
  ]),
  level(5, "Büyük Aks", "İki ekseni de merkez kavşaktan uyumla geçir", 5, 9, [
    ['V', 3, 2, 32], ['H', 0, 0, 2], ['H', 0, 2, 2], ['V', 0, 4, 4], ['V', 1, 0, 8], ['H', 1, 1, 4], ['V', 2, 4, 4], ['H', 2, 1, 4], ['H', 4, 3, 2], ['V', 3, 0, 2],
  ]),
  level(16, "Üst Baskı", "Tahtayı geçmeden önce sol üst köşeyi rahatlat", 6, 9, [
    ['V', 3, 2, 16], ['V', 2, 4, 8], ['V', 1, 3, 8], ['H', 0, 1, 4], ['H', 2, 1, 16], ['H', 1, 1, 2], ['H', 0, 3, 4], ['H', 4, 0, 8], ['V', 2, 0, 4], ['V', 3, 3, 2], ['V', 0, 0, 4],
  ]),
  level(31, "Çift Kilit", "İki ayrı şeritte eş zamanlı alan aç", 6, 9, [
    ['V', 3, 2, 8], ['V', 0, 3, 16], ['H', 4, 0, 4], ['V', 0, 0, 2], ['H', 1, 1, 16], ['V', 2, 3, 16], ['H', 2, 1, 4], ['V', 2, 0, 2], ['V', 1, 4, 8], ['V', 3, 4, 16],
  ]),
  level(32, "Sessiz Köprü", "Yatay köprüyü kaldırıp dikey yolu birleştir", 6, 9, [
    ['V', 3, 2, 8], ['H', 4, 0, 2], ['H', 1, 2, 2], ['H', 2, 2, 2], ['V', 0, 4, 2], ['H', 4, 3, 2], ['V', 0, 1, 2], ['V', 2, 4, 2], ['V', 2, 0, 2], ['V', 0, 0, 8],
  ]),
  level(17, "Kör Köşe", "Yukarıda boşluk açıp sonra geri çekil", 6, 10, [
    ['V', 3, 2, 32], ['V', 3, 3, 2], ['V', 0, 4, 8], ['V', 1, 3, 2], ['H', 0, 0, 8], ['V', 1, 0, 8], ['V', 2, 4, 4], ['H', 0, 2, 8], ['H', 2, 1, 4], ['H', 4, 0, 4],
  ]),
  level(33, "Ters Rampa", "Trafiği aşağı toplayıp üstte yer aç", 6, 10, [
    ['V', 3, 2, 2], ['V', 1, 3, 16], ['V', 0, 4, 4], ['H', 0, 2, 4], ['H', 2, 1, 4], ['H', 4, 3, 4], ['H', 4, 0, 4], ['H', 0, 0, 4], ['V', 2, 4, 16], ['V', 1, 0, 2],
  ]),
  level(34, "Gölge Şerit", "Kenar sütunları kullanarak ortayı boşalt", 7, 10, [
    ['V', 3, 2, 4], ['H', 0, 2, 4], ['H', 2, 2, 2], ['H', 1, 1, 2], ['V', 0, 0, 4], ['H', 4, 3, 4], ['V', 2, 0, 2], ['V', 2, 4, 2], ['H', 1, 3, 2], ['V', 2, 1, 16], ['H', 4, 0, 4],
  ]),
  level(35, "Kilit Taşı", "Doğru bloğu önce birleştirerek zinciri başlat", 7, 10, [
    ['V', 3, 2, 16], ['V', 0, 0, 8], ['H', 1, 2, 2], ['H', 2, 2, 16], ['V', 3, 1, 2], ['V', 1, 4, 16], ['H', 0, 1, 2], ['H', 4, 3, 2], ['V', 1, 1, 2], ['V', 3, 0, 2], ['H', 0, 3, 2],
  ]),
  level(36, "Dar Labirent", "Her kaydırma sonraki birleşmeyi hazırlamalı", 7, 11, [
    ['V', 3, 2, 4], ['H', 4, 0, 2], ['V', 0, 0, 4], ['V', 1, 2, 4], ['H', 0, 2, 4], ['V', 0, 4, 4], ['V', 2, 4, 8], ['H', 4, 3, 2], ['V', 2, 3, 4], ['H', 2, 0, 8], ['V', 0, 1, 4],
  ]),
  level(37, "İnce Denge", "Yan sütunları sırayla açıp merkezi rahatlat", 7, 11, [
    ['V', 3, 2, 16], ['V', 1, 2, 16], ['V', 0, 1, 2], ['V', 1, 3, 16], ['H', 4, 0, 4], ['V', 0, 0, 8], ['H', 2, 0, 16], ['V', 3, 3, 16], ['V', 0, 4, 8], ['V', 2, 4, 2], ['H', 0, 2, 4],
  ]),
  level(18, "Uzun Kavis", "Orta satırdaki birleşme iki yana da yol açar", 7, 12, [
    ['V', 3, 2, 16], ['V', 3, 1, 2], ['H', 2, 3, 8], ['V', 3, 0, 16], ['V', 0, 4, 4], ['V', 1, 0, 2], ['H', 0, 0, 4], ['H', 4, 3, 4], ['H', 2, 1, 8], ['V', 0, 3, 4],
  ]),
  level(19, "İkiz Aks", "Uzun geçişten önce bitişik dikey şeritleri aç", 8, 13, [
    ['V', 3, 2, 4], ['V', 0, 1, 8], ['V', 3, 4, 8], ['H', 0, 3, 2], ['V', 1, 4, 4], ['V', 2, 1, 8], ['H', 2, 2, 2], ['H', 4, 0, 2], ['V', 2, 0, 16], ['V', 0, 0, 16], ['V', 3, 3, 2],
  ]),
  level(38, "Usta Geçidi", "Üç aşamalı manevrayla çıkış koridorunu kur", 8, 13, [
    ['V', 3, 2, 16], ['H', 0, 2, 16], ['H', 2, 2, 4], ['V', 2, 4, 16], ['V', 3, 3, 4], ['V', 2, 0, 16], ['V', 0, 1, 16], ['V', 0, 4, 2], ['H', 4, 0, 4], ['V', 2, 1, 16], ['V', 0, 0, 16],
  ]),
  level(39, "Son Düğüm", "Karmaşık trafiği iki büyük birleşmeyle erit", 8, 13, [
    ['V', 3, 2, 8], ['H', 2, 1, 8], ['V', 0, 0, 4], ['V', 1, 3, 8], ['H', 4, 0, 4], ['V', 1, 4, 8], ['V', 0, 1, 8], ['V', 3, 4, 4], ['V', 3, 3, 8], ['H', 0, 3, 8], ['V', 2, 0, 4],
  ]),
  level(20, "Büyük Kavşak", "Üst çifte yer aç ve kayan açıklığı takip et", 8, 14, [
    ['V', 3, 2, 16], ['V', 2, 0, 16], ['H', 0, 2, 2], ['V', 1, 1, 4], ['V', 2, 4, 16], ['V', 0, 4, 8], ['H', 4, 0, 8], ['H', 2, 2, 8], ['H', 0, 0, 2], ['V', 3, 3, 2],
  ]),
  level(40, "Tahtanın Zirvesi", "Tüm eksenleri kusursuz sırayla hizala ve çık", 8, 14, [
    ['V', 3, 2, 2], ['H', 4, 0, 2], ['V', 1, 4, 4], ['H', 2, 2, 2], ['H', 0, 3, 2], ['V', 2, 0, 2], ['V', 3, 3, 2], ['H', 0, 1, 2], ['V', 0, 0, 2], ['V', 1, 1, 2], ['V', 3, 4, 8],
  ]),
];

export const PUZZLE_LEVELS = LEVELS;
