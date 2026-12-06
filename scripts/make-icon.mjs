// 24x24 RGBA icon drawn on a 12x12 grid of 2x2 blocks ("GN").
import { writeFileSync } from 'node:fs'
import { deflateSync, crc32 } from 'node:zlib'

const G = ['.###.', '#...#', '#....', '#.###', '#...#', '#...#', '.###.']
const N = ['#...#', '##..#', '#.#.#', '#.#.#', '#..##', '#...#', '#...#']
const grid = Array.from({ length: 12 }, () => Array(12).fill(0))
for (let r = 0; r < 7; r++)
  for (let c = 0; c < 5; c++) {
    if (G[r][c] === '#') grid[r + 2][c] = 1
    if (N[r][c] === '#') grid[r + 2][c + 6] = 1
  }

const raw = Buffer.alloc(24 * (1 + 24 * 4))
for (let y = 0; y < 24; y++) {
  const row = y * (1 + 24 * 4)
  for (let x = 0; x < 24; x++) {
    const on = grid[y >> 1][x >> 1]
    raw.set(on ? [0xf4, 0xf4, 0xf4, 255] : [0, 0, 0, 0], row + 1 + x * 4)
  }
}
const chunk = (type, data) => {
  const len = Buffer.alloc(4); len.writeUInt32BE(data.length)
  const td = Buffer.concat([Buffer.from(type), data])
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(td))
  return Buffer.concat([len, td, crc])
}
const ihdr = Buffer.alloc(13)
ihdr.writeUInt32BE(24, 0); ihdr.writeUInt32BE(24, 4); ihdr[8] = 8; ihdr[9] = 6
const png = Buffer.concat([
  Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
  chunk('IHDR', ihdr), chunk('IDAT', deflateSync(raw)), chunk('IEND', Buffer.alloc(0)),
])
writeFileSync(process.argv[2] ?? 'public/icon.png', png)
