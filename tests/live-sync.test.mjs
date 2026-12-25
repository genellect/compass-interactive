import assert from 'node:assert/strict'
import test from 'node:test'
import {
  advanceLiveStateVersions,
  getRequestedLiveStateVersions,
} from '../src/lib/liveSnapshot.ts'
import {
  getHiddenLiveSyncDelay,
  getLiveSyncBackoffDelay,
  getLiveSyncJitter,
  getLiveSyncRouteOptions,
  normalizeLiveSyncPathname,
  STUDENT_LIVE_SYNC_INITIAL_JITTER_MS,
  STUDENT_LIVE_SYNC_INTERVAL_MS,
  STUDENT_LIVE_SYNC_JITTER_MS,
} from '../src/lib/liveSync.ts'
import {
  createOptimisticComment,
  mergeInitialCommentsWithPending,
  rollbackOptimisticComment,
  settleOptimisticComment,
} from '../src/lib/optimisticComments.ts'

test('live snapshots merge, back off and settle optimistic comments', async () => {
  const current = {
    caption: 1,
    comments: 5,
    display: 2,
    lecture: 8,
    likes: 3,
    metrics: 10,
    pdf: 6,
    polls: 4,
    state: 9,
    summaries: 7,
  }
  assert.deepEqual(getRequestedLiveStateVersions(current), current)
  assert.deepEqual(
    getRequestedLiveStateVersions(current, { forceComments: true }),
    {
      ...current,
      comments: null,
    },
  )
  assert.deepEqual(getRequestedLiveStateVersions(current, { forceAll: true }), {
    caption: null,
    comments: null,
    display: null,
    lecture: null,
    likes: null,
    metrics: null,
    pdf: null,
    polls: null,
    state: null,
    summaries: null,
  })

  const received = {
    caption: 2,
    comments: 8,
    display: null,
    lecture: 9,
    likes: 7,
    metrics: 11,
    pdf: 8,
    polls: 9,
    state: null,
    summaries: 8,
  }
  assert.deepEqual(
    advanceLiveStateVersions(current, {
      comments: { hasMore: true, hasOlder: false, items: [], mode: 'delta' },
      versions: received,
    }),
    { ...received, comments: current.comments },
    'A truncated delta keeps the old version so the next request drains the gap.',
  )
  assert.deepEqual(
    advanceLiveStateVersions(current, {
      comments: { hasMore: false, hasOlder: false, items: [], mode: 'delta' },
      versions: received,
    }),
    received,
  )

  assert.equal(getLiveSyncBackoffDelay({ failureCount: 0 }), 5_000)
  assert.equal(getLiveSyncBackoffDelay({ failureCount: 1 }), 10_000)
  assert.equal(getLiveSyncBackoffDelay({ failureCount: 2 }), 20_000)
  assert.equal(getLiveSyncBackoffDelay({ failureCount: 3 }), 30_000)
  assert.equal(getLiveSyncBackoffDelay({ failureCount: 99 }), 30_000)
  assert.equal(getLiveSyncJitter(-1), 0)
  assert.equal(getLiveSyncJitter(1), 1_000)
  assert.equal(getLiveSyncJitter(1, 5_000), 5_000)
  assert.equal(STUDENT_LIVE_SYNC_INTERVAL_MS, 5_000)
  assert.equal(STUDENT_LIVE_SYNC_INITIAL_JITTER_MS, 5_000)
  assert.equal(STUDENT_LIVE_SYNC_JITTER_MS, 0)
  assert.deepEqual(getLiveSyncRouteOptions('/lecture'), {
    foregroundIntervalMs: 5_000,
    initialJitterMs: 5_000,
    jitterMs: 0,
    runImmediately: true,
    visibilityJitterMs: 5_000,
  })
  assert.deepEqual(getLiveSyncRouteOptions('/display'), {
    foregroundIntervalMs: 5_000,
    initialJitterMs: 0,
    jitterMs: 0,
  })
  assert.equal(
    getHiddenLiveSyncDelay({ elapsedHiddenMs: 0, hiddenSyncCompleted: false }),
    30_000,
  )
  assert.equal(
    getHiddenLiveSyncDelay({
      elapsedHiddenMs: 30_000,
      hiddenSyncCompleted: true,
    }),
    null,
  )
  assert.equal(
    getHiddenLiveSyncDelay({
      elapsedHiddenMs: 60_000,
      hiddenSyncCompleted: false,
    }),
    null,
  )
  assert.equal(normalizeLiveSyncPathname('/display'), '/display')
  assert.equal(normalizeLiveSyncPathname('/display/'), '/display')
  assert.equal(normalizeLiveSyncPathname('/lecture///'), '/lecture')
  assert.equal(normalizeLiveSyncPathname('/'), '/')

  const optimistic = createOptimisticComment({
    body: '  queued question  ',
    createdAt: '2026-07-14T00:00:01.000Z',
    id: 'optimistic-test',
    lectureId: 'lecture-1',
    nickname: '質問係',
    participantId: 'participant-1',
  })
  assert.equal(optimistic.body, 'queued question')
  assert.equal(optimistic.nickname, '質問係')
  assert.equal(optimistic.isPending, true)
  assert.deepEqual(
    mergeInitialCommentsWithPending([optimistic], []),
    [optimistic],
    'An in-flight optimistic comment survives an initial snapshot refresh.',
  )
  const saved = { ...optimistic, id: 'saved-comment', isPending: undefined }
  assert.deepEqual(
    settleOptimisticComment([optimistic], optimistic.id, saved),
    [saved],
  )
  assert.deepEqual(rollbackOptimisticComment([optimistic], optimistic.id), [])
})
