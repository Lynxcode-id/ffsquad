const { createCanvas, GlobalFonts, loadImage } = require('@napi-rs/canvas')
const path = require('path')
const fs = require('fs')

const ASSETS_DIR = path.join(__dirname, 'assets')

const ASSETS = {
  font: path.join(ASSETS_DIR, 'fonts', 'TeutonNormal.otf'),
}

const LOBBY_COUNT = 7
const SLOT_COUNT = 4
const FONT_FAMILY = 'TeutonNormal'

function getLobbyPath(num) {
  return path.join(ASSETS_DIR, 'lobby', `${num}.jpg`)
}

/**
 * Tiap lobby (1-7) punya 4 bar nama (slot 1-4, urut dari kiri ke kanan).
 * Slot 2 selalu bar leader (ikon bendera + mic/speaker). Posisi tiap bar
 * dikalibrasi langsung dari pixel foto asli (736x414):
 *   a = garis atas bar,  b = garis bawah bar
 *   c = tepi kanan panel emas kiri (ikon centang / bendera)
 *   d = tepi kiri strip miring / badge rank di kanan
 * Teks dipusatkan tepat di tengah kotak c-d x a-b.
 */
const boxes = {
  1: [
    { a: 323.5, b: 346.5, c: 44, d: 140 },
    { a: 363.5, b: 387.5, c: 236, d: 332 },
    { a: 323.5, b: 346.5, c: 427, d: 539 },
    { a: 266.5, b: 290.5, c: 604, d: 701 },
  ],
  2: [
    { a: 297.5, b: 315.5, c: 135, d: 210 },
    { a: 328.5, b: 346.5, c: 282, d: 365 },
    { a: 297.5, b: 315.5, c: 429, d: 505 },
    { a: 253.5, b: 272.5, c: 566, d: 637 },
  ],
  3: [
    { a: 297.5, b: 315.5, c: 101, d: 181 },
    { a: 329.5, b: 350.5, c: 258, d: 346 },
    { a: 297.5, b: 316.5, c: 415, d: 495 },
    { a: 251.5, b: 270.5, c: 560, d: 640 },
  ],
  4: [
    { a: 285.5, b: 303.5, c: 111, d: 198 },
    { a: 317.5, b: 336.5, c: 264, d: 354 },
    { a: 285.5, b: 303.5, c: 416, d: 506 },
    { a: 240.5, b: 258.5, c: 557, d: 645 },
  ],
  5: [
    { a: 296.5, b: 316.5, c: 103, d: 194 },
    { a: 331.5, b: 350.5, c: 266, d: 358 },
    { a: 296.5, b: 316.5, c: 429, d: 522 },
    { a: 249.5, b: 268.5, c: 579, d: 672 },
  ],
  6: [
    { a: 293.5, b: 311.5, c: 120, d: 205 },
    { a: 325.5, b: 343.5, c: 270, d: 353 },
    { a: 293.5, b: 311.5, c: 419, d: 503 },
    { a: 250.5, b: 268.5, c: 557, d: 641 },
  ],
  7: [
    { a: 302.5, b: 322.5, c: 86, d: 180 },
    { a: 336.5, b: 357.5, c: 251, d: 348 },
    { a: 302.5, b: 322.5, c: 415, d: 512 },
    { a: 254.5, b: 274.5, c: 566, d: 660 },
  ],
}

const config = {
  canvas: { width: 736, height: 414 },
  scale: 2,
  username: {
    fontRatio: 0.6,
    minFontRatio: 0.5,
    maxChars: 20,
    paddingRatio: 0.3,
  },
  debug: false,
}

function loadFont() {
  if (!fs.existsSync(ASSETS.font)) {
    throw new Error(`Font tidak ditemukan: ${ASSETS.font}`)
  }
  GlobalFonts.registerFromPath(ASSETS.font, FONT_FAMILY)
}

function getBoxes(lobbyNum) {
  const list = boxes[lobbyNum]
  if (!list) throw new Error(`Kalibrasi lobby ${lobbyNum} tidak ditemukan`)
  return list
}

function parseNames(input) {
  let list = []
  if (Array.isArray(input)) list = input
  else if (typeof input === 'string') list = input.split('|')
  else if (input && typeof input === 'object') list = Object.values(input)

  return Array.from({ length: SLOT_COUNT }, (_, i) => {
    const clean = String(list[i] ?? '')
      .replace(/[\p{Extended_Pictographic}\u200d\ufe0f\u{1F3FB}-\u{1F3FF}]+/gu, '')
      .replace(/[\u0000-\u001f\u007f]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim()
    const chars = Array.from(clean || `Player ${i + 1}`)
    return chars.slice(0, config.username.maxChars).join('').trim()
  })
}

function setFont(ctx, size) {
  ctx.font = `${size}px ${FONT_FAMILY}`
}

function inkMetrics(ctx, size, text) {
  setFont(ctx, size)
  const m = ctx.measureText(text)
  const left = Number.isFinite(m.actualBoundingBoxLeft) ? m.actualBoundingBoxLeft : 0
  const right = Number.isFinite(m.actualBoundingBoxRight) ? m.actualBoundingBoxRight : m.width
  return { left, right, width: left + right }
}

/**
 * Font terbesar (tinggi bar x fontRatio) yang masih muat di zona nama.
 * Nama panjang mengecil pelan-pelan sampai minFontRatio, kalau masih
 * kepanjangan baru dipotong dengan "...".
 */
function fitText(ctx, rawName, zone, maxSize, cfg) {
  const minSize = maxSize * cfg.minFontRatio
  const zoneW = zone.d - zone.c - zone.h * cfg.paddingRatio * 2

  let name = rawName
  let size = maxSize

  while (size > minSize && inkMetrics(ctx, size, name).width > zoneW) size -= maxSize * 0.01

  if (inkMetrics(ctx, size, name).width > zoneW) {
    while (name.length > 1 && inkMetrics(ctx, size, name + '\u2026').width > zoneW) {
      name = name.slice(0, -1).trimEnd()
    }
    name = name + '\u2026'
  }

  return { name, size }
}

/**
 * Titik gambar supaya bentuk glyph (bukan kotak em) tepat di tengah bar:
 * horizontal pakai batas kiri-kanan tinta, vertikal pakai tinggi huruf "d"
 * terhadap baseline supaya semua nama sejajar di tengah bar.
 */
function getAnchor(ctx, name, size, zone) {
  const cx = (zone.c + zone.d) / 2
  const cy = (zone.a + zone.b) / 2

  const ink = inkMetrics(ctx, size, name)
  setFont(ctx, size)
  const asc = ctx.measureText('d').actualBoundingBoxAscent || size * 0.72

  return {
    x: cx + (ink.left - ink.right) / 2,
    y: cy + asc / 2,
    cx,
    cy,
    inkLeft: cx - ink.width / 2,
    inkRight: cx + ink.width / 2,
  }
}

function drawUsername(ctx, rawName, zone, maxSize, cfg) {
  const { name, size } = fitText(ctx, rawName, zone, maxSize, cfg)
  const pos = getAnchor(ctx, name, size, zone)

  ctx.save()
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  setFont(ctx, size)

  const grad = ctx.createLinearGradient(pos.inkLeft, pos.cy, pos.inkRight, pos.cy)
  grad.addColorStop(0.0, '#FFFDE7')
  grad.addColorStop(0.35, '#FFE57F')
  grad.addColorStop(0.7, '#FFB300')
  grad.addColorStop(1.0, '#FF8F00')

  ctx.shadowColor = 'rgba(0,0,0,0.7)'
  ctx.shadowBlur = size * 0.094
  ctx.shadowOffsetX = size * 0.03
  ctx.shadowOffsetY = size * 0.06
  ctx.fillStyle = grad
  ctx.fillText(name, pos.x, pos.y)
  ctx.restore()

  return { name, size, pos }
}

function drawDebugZone(ctx, zone, fit, k, index) {
  const w = zone.d - zone.c
  const h = zone.b - zone.a
  const { cx, cy } = fit.pos

  ctx.save()
  ctx.lineWidth = Math.max(1, k * 0.5)
  ctx.strokeStyle = 'rgba(255, 0, 0, 0.9)'
  ctx.strokeRect(zone.c, zone.a, w, h)

  ctx.strokeStyle = 'rgba(0, 255, 255, 0.9)'
  ctx.beginPath()
  ctx.moveTo(cx, zone.a - 3 * k)
  ctx.lineTo(cx, zone.b + 3 * k)
  ctx.moveTo(zone.c - 3 * k, cy)
  ctx.lineTo(zone.d + 3 * k, cy)
  ctx.stroke()

  setFont(ctx, 5 * k)
  ctx.fillStyle = 'rgba(255, 255, 0, 0.95)'
  ctx.textAlign = 'left'
  ctx.textBaseline = 'alphabetic'
  ctx.fillText(`#${index + 1} ${(fit.size / k).toFixed(1)}px`, zone.c, zone.a - 4 * k)
  ctx.restore()
}

function pickLobby(lobby) {
  const n = Number(lobby)
  if (lobby !== null && lobby !== undefined && lobby !== '' && Number.isFinite(n) && n >= 1) {
    return Math.max(1, Math.min(Math.floor(n), LOBBY_COUNT))
  }
  return Math.floor(Math.random() * LOBBY_COUNT) + 1
}

async function generateFFSquad({
  names = [],
  usernames = null,
  lobby = null,
  outputDir = './',
  scale = null,
  debug = false,
} = {}) {
  loadFont()

  const lobbyNum = pickLobby(lobby)
  const lobbyPath = getLobbyPath(lobbyNum)
  if (!fs.existsSync(lobbyPath)) {
    throw new Error(`Lobby ${lobbyNum} tidak ditemukan: ${lobbyPath}`)
  }

  const k = Math.max(1, Math.min(Number(scale) || config.scale, 4))
  const { width, height } = config.canvas
  const canvas = createCanvas(Math.round(width * k), Math.round(height * k))
  const ctx = canvas.getContext('2d')

  const lobbyImg = await loadImage(lobbyPath)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'
  ctx.drawImage(lobbyImg, 0, 0, canvas.width, canvas.height)

  const list = getBoxes(lobbyNum)
  const meanH = list.reduce((sum, b) => sum + (b.b - b.a), 0) / list.length
  const maxSize = meanH * config.username.fontRatio * k
  const finalNames = parseNames(usernames || names)

  const fits = list.map((raw, i) => {
    const zone = {
      a: raw.a * k,
      b: raw.b * k,
      c: raw.c * k,
      d: raw.d * k,
      h: (raw.b - raw.a) * k,
    }
    const fit = drawUsername(ctx, finalNames[i], zone, maxSize, config.username)
    if (debug || config.debug) drawDebugZone(ctx, zone, fit, k, i)
    return fit
  })

  const buffer = await canvas.encode('jpeg', 100)

  const outputFolder = path.join(outputDir, 'ffsquad')
  if (!fs.existsSync(outputFolder)) fs.mkdirSync(outputFolder, { recursive: true })

  const safeName = fits
    .map((f) => f.name)
    .join('_')
    .replace(/[\\/:*?"<>|\u2026\s]+/g, '_')
    .slice(0, 60)
  const stamp = `${Date.now().toString(36)}${Math.floor(Math.random() * 1296).toString(36)}`
  const outputPath = path.join(outputFolder, `${safeName}-${lobbyNum}-${stamp}.jpg`)
  fs.writeFileSync(outputPath, buffer)

  return {
    status: 'success',
    code: 200,
    names: fits.map((f) => f.name),
    fontSizes: fits.map((f) => Math.round((f.size / k) * 10) / 10),
    lobby: lobbyNum,
    width: canvas.width,
    height: canvas.height,
    result: outputPath,
  }
}

module.exports = generateFFSquad
module.exports.generateFFSquad = generateFFSquad
module.exports.config = config
module.exports.boxes = boxes
