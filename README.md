# ffsquad

Fake Free Fire **squad lobby** generator. Isi **4 nama player** sekaligus di
bar nama lobby squad (leader + 3 teman), dengan gaya kuning-emas seperti
in-game, **tepat di tengah tiap bar**, dan auto-fit kalau namanya panjang.

- 7 background lobby squad, tiap foto punya kalibrasi 4 bar sendiri (total 28 bar)
- Teks gradasi kuning-emas, ukuran font mengikuti tinggi bar
- Nama panjang mengecil otomatis dan tetap presisi di tengah
- ESM **dan** CJS (`import` maupun `require`), tipe TypeScript sudah dibundel
- Cocok untuk bot WhatsApp, bot Telegram, website/API, dan script biasa
- Output JPG 1472x828 (resolusi native 736x414 x `scale` 2)

Dibuat oleh: **Lynx Decode**
Repo: https://github.com/Lynxcode-id/ffsquad

Module satu keluarga dengan [ffgirl](https://github.com/Lynxcode-id/ffgirl)
(kartu lobby solo 1 nama).

## Daftar isi

- [Install](#install)
- [Pemakaian dasar](#pemakaian-dasar)
- [Urutan slot nama](#urutan-slot-nama)
- [Parameter](#parameter)
- [Hasil yang dikembalikan](#hasil-yang-dikembalikan)
- [Contoh plugin bot WhatsApp](#contoh-plugin-bot-whatsapp)
- [Contoh bot Telegram](#contoh-bot-telegram)
- [Contoh website / REST API](#contoh-website--rest-api)
- [Properti tambahan (config & boxes)](#properti-tambahan-config--boxes)
- [Cara kerja nama di bar](#cara-kerja-nama-di-bar)
- [Kalibrasi 7 template](#kalibrasi-7-template)
- [Troubleshooting](#troubleshooting)
- [Changelog](#changelog)
- [License](#license)

## Install

```bash
npm install ffsquad
```

Syarat: Node.js >= 18. Dependensi `@napi-rs/canvas` ikut terpasang otomatis
(tidak perlu install library sistem seperti Cairo).

## Pemakaian dasar

### CommonJS (`require`)

```javascript
const generateFFSquad = require('ffsquad')
// atau: const { generateFFSquad } = require('ffsquad')

;(async () => {
  const result = await generateFFSquad({
    names: ['lynx decode', 'dinda', 'arman', 'nov'],
    lobby: 2,        // 1-7, kosongin = random
    outputDir: './', // folder induk output
  })

  console.log(result)
})()
```

### ES Module (`import`)

```javascript
import generateFFSquad from 'ffsquad'
// atau: import { generateFFSquad } from 'ffsquad'

const result = await generateFFSquad({
  names: ['lynx decode', 'dinda', 'arman', 'nov'],
  lobby: 2,
})

console.log(result)
```

### Nama dalam satu string

Nama bisa juga dikirim sebagai satu string dipisah `|`, praktis untuk
perintah bot:

```javascript
await generateFFSquad({ names: 'lynx decode|dinda|arman|nov' })
```

### TypeScript

```typescript
import generateFFSquad, { type GenerateFFSquadResult } from 'ffsquad'

const res: GenerateFFSquadResult = await generateFFSquad({
  names: ['lynx decode', 'dinda', 'arman', 'nov'],
})
console.log(res.result)
```

## Urutan slot nama

Nama diisi **dari kiri ke kanan** sesuai posisi pemain di layar:

| Slot | Posisi | Keterangan |
|------|--------|------------|
| 1 | paling kiri | bar dengan ikon centang |
| 2 | kiri-tengah | **bar leader** (ikon bendera + mic/speaker di bawahnya) |
| 3 | kanan-tengah | bar dengan ikon centang |
| 4 | paling kanan | bar dengan ikon centang (posisinya paling atas) |

```javascript
generateFFSquad({ names: ['slot 1', 'slot 2 (leader)', 'slot 3', 'slot 4'] })
```

Kalau jumlah nama kurang dari 4, slot sisanya diisi `Player 1` sampai
`Player 4` otomatis. Kalau lebih dari 4, kelebihannya diabaikan.

## Parameter

| Parameter   | Tipe | Wajib | Default | Keterangan |
|-------------|------|-------|---------|------------|
| `names`     | string[] \| string \| object | Tidak | `Player 1..4` | 4 nama player kiri ke kanan. Array, string dipisah `\|`, atau object. Maks 20 karakter per nama |
| `usernames` | sama seperti `names` | Tidak | - | Alias dari `names` |
| `lobby`     | number | Tidak | random | Nomor lobby 1-7. Di luar rentang dipaksa ke 1 atau 7 |
| `outputDir` | string | Tidak | `./` | Folder induk. File disimpan di subfolder `ffsquad/` di dalamnya |
| `scale`     | number | Tidak | `2` | Pengali resolusi 1-4. Gambar dasar 736x414, jadi `2` menghasilkan 1472x828 |
| `debug`     | boolean | Tidak | `false` | Gambar kotak zona nama + garis tengah untuk kalibrasi posisi |

Catatan nama:

- Emoji otomatis dibuang (font game tidak punya emoji, kalau dibiarkan
  posisi teks bisa bergeser).
- Spasi berlebih dirapikan, karakter kontrol dibuang.
- Nama kosong diganti `Player <slot>`.

## Hasil yang dikembalikan

```javascript
{
  status: 'success',
  code: 200,
  names: ['lynx decode', 'dinda', 'arman', 'nov'], // nama final per slot
  fontSizes: [11, 11, 11, 11],                     // ukuran font per slot (skala 736x414)
  lobby: 2,                                        // nomor lobby yang dipakai
  width: 1472,
  height: 828,
  result: 'ffsquad/lynx_decode_dinda_arman_nov-2-mabc12xyz.jpg' // path file JPG
}
```

Lokasi file: `<outputDir>/ffsquad/<nama-nama>-<lobby>-<kode-unik>.jpg`. Kode unik
dipakai supaya dua pengguna dengan nama sama tidak saling menimpa file.
Karakter terlarang di nama file (`\ / : * ? " < > |`) otomatis diganti `_`.
Kalau terjadi error (lobby tidak ketemu, font hilang), fungsi melempar
`Error`, jadi bungkus dengan `try/catch`.

## Contoh plugin bot WhatsApp

Contoh di bawah untuk bot berbasis handler plugin (gaya ERINE-AI / Baileys
fork). Fungsi seperti `m.wait()`, `m.reply()`, `handler.limit`, dan
`handler.register` adalah bagian dari framework bot kamu, sesuaikan dengan
struktur botmu. Intinya: panggil `generateFFSquad`, baca file hasilnya jadi
buffer, kirim sebagai gambar, lalu hapus file sementara.

Format perintah: `.ffsquad nama1|nama2|nama3|nama4`. Angka lobby di akhir
bersifat opsional, contoh `.ffsquad a|b|c|d|3` untuk lobby 3.

### Plugin versi ESM (`import`)

Simpan misalnya sebagai `plugins/maker-ffsquad.js` (project dengan
`"type": "module"`).

```javascript
import { readFile, unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { generateFFSquad } from 'ffsquad'

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(
      `Contoh: ${usedPrefix + command} nama1|nama2|nama3|nama4\n` +
      `Lobby (opsional, 1-7): ${usedPrefix + command} a|b|c|d|3`
    )
  }

  const parts = text.split('|').map((v) => v.trim())
  const names = parts.slice(0, 4)
  const lobby = parts.length > 4 && /^\d+$/.test(parts[4]) ? Number(parts[4]) : undefined

  await m.wait()

  let file
  try {
    const res = await generateFFSquad({ names, lobby, outputDir: tmpdir() })
    file = res.result

    await conn.sendMessage(m.chat, {
      image: await readFile(file),
      mimetype: 'image/jpeg',
      caption: `👥 ${res.names.join(' | ')}\n🎮 Lobby ${res.lobby}`
    }, { quoted: m })
  } finally {
    if (file) await unlink(file).catch(() => {})
  }
}

handler.help = ['ffsquad <nama1|nama2|nama3|nama4>']
handler.tags = ['maker']
handler.command = /^(ffsquad)$/i
handler.limit = true
handler.register = true
handler.wait = true

export default handler
```

### Plugin versi CJS (`require`)

Untuk bot yang masih memakai CommonJS (tanpa `"type": "module"`).

```javascript
const { readFile, unlink } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { generateFFSquad } = require('ffsquad')

const handler = async (m, { conn, text, usedPrefix, command }) => {
  if (!text) {
    return m.reply(
      `Contoh: ${usedPrefix + command} nama1|nama2|nama3|nama4\n` +
      `Lobby (opsional, 1-7): ${usedPrefix + command} a|b|c|d|3`
    )
  }

  const parts = text.split('|').map((v) => v.trim())
  const names = parts.slice(0, 4)
  const lobby = parts.length > 4 && /^\d+$/.test(parts[4]) ? Number(parts[4]) : undefined

  await m.wait()

  let file
  try {
    const res = await generateFFSquad({ names, lobby, outputDir: tmpdir() })
    file = res.result

    await conn.sendMessage(m.chat, {
      image: await readFile(file),
      mimetype: 'image/jpeg',
      caption: `👥 ${res.names.join(' | ')}\n🎮 Lobby ${res.lobby}`
    }, { quoted: m })
  } finally {
    if (file) await unlink(file).catch(() => {})
  }
}

handler.help = ['ffsquad <nama1|nama2|nama3|nama4>']
handler.tags = ['maker']
handler.command = /^(ffsquad)$/i
handler.limit = true
handler.register = true
handler.wait = true

module.exports = handler
```

> Kalau project botmu ESM tapi plugin lain memakai `require`, pakai
> `import { createRequire } from 'node:module'` lalu
> `const require = createRequire(import.meta.url)`.

## Contoh bot Telegram

Memakai [grammY](https://grammy.dev) (`npm i grammy`). Perintah:
`/ffsquad nama1|nama2|nama3|nama4`.

### ESM

```javascript
import { Bot, InputFile } from 'grammy'
import { unlink } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { generateFFSquad } from 'ffsquad'

const bot = new Bot(process.env.BOT_TOKEN)

bot.command('ffsquad', async (ctx) => {
  const names = ctx.match.split('|').map((v) => v.trim()).slice(0, 4)
  const res = await generateFFSquad({ names, outputDir: tmpdir() })

  await ctx.replyWithPhoto(new InputFile(res.result), {
    caption: `👥 ${res.names.join(' | ')}\n🎮 Lobby ${res.lobby}`,
  })

  await unlink(res.result).catch(() => {})
})

bot.start()
```

### CJS

```javascript
const { Bot, InputFile } = require('grammy')
const { unlink } = require('node:fs/promises')
const { tmpdir } = require('node:os')
const { generateFFSquad } = require('ffsquad')

const bot = new Bot(process.env.BOT_TOKEN)

bot.command('ffsquad', async (ctx) => {
  const names = ctx.match.split('|').map((v) => v.trim()).slice(0, 4)
  const res = await generateFFSquad({ names, outputDir: tmpdir() })

  await ctx.replyWithPhoto(new InputFile(res.result), {
    caption: `👥 ${res.names.join(' | ')}\n🎮 Lobby ${res.lobby}`,
  })

  await unlink(res.result).catch(() => {})
})

bot.start()
```

## Contoh website / REST API

Endpoint Express yang mengembalikan gambar langsung (`npm i express`).
Karena nama dari user, selalu hapus file sementaranya.

### ESM

```javascript
import express from 'express'
import { tmpdir } from 'node:os'
import { unlink } from 'node:fs/promises'
import { generateFFSquad } from 'ffsquad'

const app = express()

// GET /ffsquad?n1=lynx&n2=dinda&n3=arman&n4=nov&lobby=3
app.get('/ffsquad', async (req, res) => {
  try {
    const out = await generateFFSquad({
      names: [req.query.n1, req.query.n2, req.query.n3, req.query.n4].map((v) => String(v || '')),
      lobby: req.query.lobby ? Number(req.query.lobby) : undefined,
      outputDir: tmpdir(),
    })

    res.type('image/jpeg')
    res.sendFile(out.result, () => unlink(out.result).catch(() => {}))
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message })
  }
})

app.listen(3000)
```

### CJS

```javascript
const express = require('express')
const { tmpdir } = require('node:os')
const { unlink } = require('node:fs/promises')
const { generateFFSquad } = require('ffsquad')

const app = express()

app.get('/ffsquad', async (req, res) => {
  try {
    const out = await generateFFSquad({
      names: [req.query.n1, req.query.n2, req.query.n3, req.query.n4].map((v) => String(v || '')),
      lobby: req.query.lobby ? Number(req.query.lobby) : undefined,
      outputDir: tmpdir(),
    })

    res.type('image/jpeg')
    res.sendFile(out.result, () => unlink(out.result).catch(() => {}))
  } catch (err) {
    res.status(500).json({ status: 'error', message: err.message })
  }
})

app.listen(3000)
```

## Properti tambahan (config & boxes)

Selain fungsi utama, package mengekspor dua objek untuk keperluan kalibrasi:

```javascript
import generateFFSquad, { config, boxes } from 'ffsquad'
// CJS: const { config, boxes } = require('ffsquad')

console.log(config.scale)  // 2
console.log(boxes[1][1])   // { a: 363.5, b: 387.5, c: 236, d: 332 } (lobby 1, slot 2)
```

`config`:

| Properti | Default | Keterangan |
|----------|---------|------------|
| `canvas.width` / `canvas.height` | 736 / 414 | Ukuran gambar dasar |
| `scale` | 2 | Pengali resolusi output |
| `username.fontRatio` | 0.6 | Ukuran font = tinggi bar x angka ini |
| `username.minFontRatio` | 0.5 | Font terkecil = ukuran maksimum x angka ini, setelah itu nama dipotong |
| `username.maxChars` | 20 | Batas panjang nama |
| `username.paddingRatio` | 0.3 | Jarak aman kiri/kanan = tinggi bar x angka ini |
| `debug` | false | Selalu gambar kotak debug kalau `true` |

Mengubah `config` berlaku global untuk semua pemanggilan berikutnya.

## Cara kerja nama di bar

- Ukuran font dihitung dari tinggi bar asli (rata-rata 4 bar di lobby itu x
  `fontRatio` 0.6), jadi proporsinya sama di semua lobby walaupun skala
  karakternya beda-beda.
- Teks dipusatkan tepat di tengah **zona nama**, yaitu ruang gelap di antara
  panel emas kiri (centang / bendera) dan strip miring / badge rank di
  kanan. Horizontal dihitung dari batas kiri-kanan bentuk huruf, vertikal
  dari tinggi huruf `d` terhadap baseline, jadi huruf pertama dan terakhir
  seimbang di kiri-kanan dan semua nama sejajar di tengah bar.
- Warna: gradasi horizontal krem `#FFFDE7` → kuning `#FFE57F` → emas
  `#FFB300` → oranye `#FF8F00` mengikuti lebar teks, tanpa outline, dengan
  shadow halus.
- Nama panjang mengecil sedikit demi sedikit sampai muat di zona (minimum
  50% dari ukuran normal). Kalau masih kepanjangan baru dipotong dan diberi
  `…`, jadi tidak pernah menabrak ikon centang atau badge.
- Render dilakukan di resolusi `scale` x 736x414 supaya teks kecil tetap
  tajam dan posisinya presisi sampai seperempat pixel.

## Kalibrasi 7 template

Posisi 4 bar nama **beda-beda di tiap foto** (tergantung pose, ukuran
karakter, dan crop), jadi setiap lobby punya 4 kotak di `boxes[lobby][slot]`
pada `index.cjs`:

| Field | Arti |
|-------|------|
| `a` | garis atas bar nama |
| `b` | garis bawah bar nama |
| `c` | tepi kanan panel emas kiri (ikon centang / bendera) |
| `d` | tepi kiri strip miring / badge rank di kanan |

Semua nilai dalam pixel foto asli 736x414. Menambah lobby baru:

1. Taruh gambar 736x414 di `assets/lobby/<nomor>.jpg`.
2. Tambahkan `boxes[nomor]` berisi 4 kotak (slot 1-4, kiri ke kanan) di
   `index.cjs` dan naikkan `LOBBY_COUNT`.
3. Jalankan dengan `debug: true`. Kotak merah = zona nama, garis cyan = titik
   tengah. Teks harus tepat di perpotongan garis cyan.
4. Geser nilai `a/b/c/d` sampai pas.

## Troubleshooting

| Masalah | Penyebab / solusi |
|---------|-------------------|
| `Cannot find module '@napi-rs/canvas'` | Dependensi belum terpasang. Jalankan `npm install` |
| `Lobby X tidak ditemukan` | File `assets/lobby/X.jpg` hilang. Pastikan folder `assets` ikut ter-deploy |
| `Font tidak ditemukan` | `assets/fonts/TeutonNormal.otf` hilang dari paket |
| Nama kepotong dengan `…` | Nama terlalu panjang untuk bar itu. Pendekkan nama |
| Posisi teks meleset di satu bar | Cek dengan `debug: true` lalu sesuaikan `boxes[lobby][slot]` |
| Emoji di nama tidak muncul | Disengaja, emoji dibuang karena font game tidak punya emoji |
| `ERR_REQUIRE_ESM` / `require is not defined` | Pakai contoh yang sesuai (ESM atau CJS) dengan `"type"` di `package.json` project kamu |
| File hasil menumpuk di server | Hapus file setelah dikirim (`unlink`), atau pakai `outputDir: os.tmpdir()` |
| File terlalu besar untuk dikirim | Pakai `scale: 1` (736x414) |

## Changelog

### 1.0.0
- Rilis pertama: 7 lobby squad, 4 nama per gambar (28 bar dikalibrasi satu per satu).
- Teks kuning-emas gradasi, presisi di tengah bar, auto-fit untuk nama panjang.
- ESM + CJS, tipe TypeScript, opsi `scale`, `debug`, `names` (array / string `|` / object).

## License

Apache-2.0 © Lynx Decode
