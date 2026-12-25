import assert from 'node:assert/strict'
import test from 'node:test'
import {
  createBoundDisplayToken,
  getDisplayTokenClaims,
  getDisplayTerminalTokenClaims,
} from '../supabase/functions/_shared/displayToken.ts'

test('display tokens are bound, signed and time-limited', async () => {
  const secret = 'phase66-test-secret-with-at-least-32-bytes'
  const lectureId = '76600000-0000-4000-8000-000000000001'
  const otherLectureId = '76600000-0000-4000-8000-000000000002'
  const expiresAt = Math.floor(Date.now() / 1000) + 60
  const displaySessionId = '76600000-0000-4000-8000-000000000003'

  const displayToken = await createBoundDisplayToken(
    lectureId,
    Math.floor(Date.now() / 1000),
    expiresAt,
    displaySessionId,
    secret,
  )
  const displayClaims = await getDisplayTokenClaims(displayToken, secret)
  assert.equal(displayClaims?.lectureSessionId, lectureId)
  assert.equal(displayClaims?.scope, 'compass-display')
  assert.equal(displayClaims?.aud, 'operator-live-snapshot')
  assert.equal(displayClaims?.exp, expiresAt)
  assert.equal(displayClaims?.jti, displaySessionId)
  assert.equal(
    await getDisplayTokenClaims(
      displayToken,
      'different-phase66-secret-with-at-least-32-bytes',
    ),
    null,
  )

  const realDateNow = Date.now
  const terminalBaseMs = realDateNow()
  Date.now = () => terminalBaseMs
  const terminalToken = await createBoundDisplayToken(
    lectureId,
    Math.floor(terminalBaseMs / 1000),
    Math.floor(terminalBaseMs / 1000) + 60,
    '76600000-0000-4000-8000-000000000004',
    secret,
  )
  Date.now = () => terminalBaseMs + 120_000
  assert.equal(await getDisplayTokenClaims(terminalToken, secret), null)
  assert.equal(
    (await getDisplayTerminalTokenClaims(terminalToken, secret))
      ?.lectureSessionId,
    lectureId,
  )
  Date.now = () => terminalBaseMs + 31 * 24 * 60 * 60 * 1000
  assert.equal(await getDisplayTerminalTokenClaims(terminalToken, secret), null)
  Date.now = realDateNow

  assert.equal(
    await getDisplayTokenClaims(`${displayToken.slice(0, -1)}x`, secret),
    null,
  )
  await assert.rejects(
    createBoundDisplayToken(
      otherLectureId,
      Math.floor(Date.now() / 1000),
      Math.floor(Date.now() / 1000) + 96 * 60,
      '76600000-0000-4000-8000-000000000005',
      secret,
    ),
    /Invalid display session claims/,
  )
})
