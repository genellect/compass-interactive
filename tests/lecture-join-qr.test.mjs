import assert from 'node:assert/strict'
import test from 'node:test'
import QRCode from 'qrcode'
import jsQR from 'jsqr'
import {
  buildLectureJoinUrl,
  createLectureJoinQrSvg,
  normalizeStandardLectureCode,
} from '../src/qr/lectureJoinQr.ts'

test('join QR encodes the lecture URL', async () => {
  assert.equal(normalizeStandardLectureCode(' 285463 '), '285463')
  assert.equal(normalizeStandardLectureCode('JC1234'), null)
  assert.equal(normalizeStandardLectureCode('12345'), null)
  const joinUrl = buildLectureJoinUrl(
    '285463',
    'https://class.example.edu/admin?ignored=1',
  )
  assert.equal(joinUrl, 'https://class.example.edu/join?code=285463')
  assert.doesNotMatch(joinUrl, /token|secret|#|admin/i)
  const generated = await createLectureJoinQrSvg(
    '285463',
    'https://class.example.edu',
  )
  assert.equal(generated.joinUrl, joinUrl)
  assert.match(generated.svg, /^<svg/)

  // Decode a separately rasterized module matrix with an independent decoder.
  const matrix = QRCode.create(joinUrl, { errorCorrectionLevel: 'M' }).modules
  const quiet = 4
  const scale = 8
  const side = (matrix.size + quiet * 2) * scale
  const pixels = new Uint8ClampedArray(side * side * 4).fill(255)
  for (let row = 0; row < matrix.size; row += 1) {
    for (let column = 0; column < matrix.size; column += 1) {
      if (!matrix.get(row, column)) continue
      for (
        let y = (row + quiet) * scale;
        y < (row + quiet + 1) * scale;
        y += 1
      ) {
        for (
          let x = (column + quiet) * scale;
          x < (column + quiet + 1) * scale;
          x += 1
        ) {
          const offset = (y * side + x) * 4
          pixels[offset] = 16
          pixels[offset + 1] = 36
          pixels[offset + 2] = 62
        }
      }
    }
  }
  assert.equal(jsQR(pixels, side, side)?.data, joinUrl)
})
