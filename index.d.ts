/** Daftar 4 nama (slot 1-4, kiri ke kanan), atau string dipisah "|", atau object bernilai nama. */
export type FFSquadNames = string[] | string | Record<string, string>

export interface GenerateFFSquadOptions {
  /**
   * Nama 4 player, urut dari kiri ke kanan (slot 2 = bar leader dengan ikon bendera).
   * Bisa array, string dipisah "|" (contoh: "a|b|c|d"), atau object.
   * Slot yang kosong diisi "Player 1".."Player 4". Maks 20 karakter per nama.
   */
  names?: FFSquadNames
  /** Alias dari `names`. */
  usernames?: FFSquadNames
  /** Nomor lobby 1-7. Kosongin = dipilih random. */
  lobby?: number | null
  /** Folder induk output. File disimpan di subfolder "ffsquad/". Default: "./" */
  outputDir?: string
  /** Pengali resolusi output 1-4 (736x414 x scale). Default: 2 */
  scale?: number
  /** Gambar kotak zona nama + garis tengah buat kalibrasi posisi. Default: false */
  debug?: boolean
}

export interface GenerateFFSquadResult {
  status: 'success'
  code: 200
  /** Nama final tiap slot (bisa terpotong kalau kepanjangan) */
  names: string[]
  /** Ukuran font (px, skala 736x414) yang dipakai tiap slot */
  fontSizes: number[]
  lobby: number
  /** Ukuran gambar output dalam pixel */
  width: number
  height: number
  /** Path file JPG hasil */
  result: string
}

export interface FFSquadBox {
  /** Garis atas bar nama */
  a: number
  /** Garis bawah bar nama */
  b: number
  /** Tepi kanan panel emas kiri (ikon centang / bendera) */
  c: number
  /** Tepi kiri strip miring / badge rank kanan */
  d: number
}

export interface FFSquadConfig {
  canvas: { width: number; height: number }
  scale: number
  username: {
    /** Ukuran font = tinggi bar x fontRatio */
    fontRatio: number
    /** Font terkecil = ukuran maks x minFontRatio sebelum nama dipotong */
    minFontRatio: number
    maxChars: number
    /** Jarak aman kiri/kanan = tinggi bar x paddingRatio */
    paddingRatio: number
  }
  debug: boolean
}

declare function generateFFSquad(
  options?: GenerateFFSquadOptions
): Promise<GenerateFFSquadResult>

declare namespace generateFFSquad {
  export { generateFFSquad }
  export const config: FFSquadConfig
  export const boxes: Record<number, FFSquadBox[]>
}

export { generateFFSquad }
export const config: FFSquadConfig
export const boxes: Record<number, FFSquadBox[]>
export default generateFFSquad
