import assert from 'node:assert/strict'
import { test } from 'node:test'
import { logoutAuthSession, restoreAuthSession } from './authLifecycle.js'

test('restores the user from the current-session response', async () => {
  let user = null
  let loading = true

  await restoreAuthSession(
    async () => ({ data: { user: { id: 'user-1', role: 'user' } } }),
    (value) => { user = value },
    () => { loading = false }
  )

  assert.deepEqual(user, { id: 'user-1', role: 'user' })
  assert.equal(loading, false)
})

test('clears user state when current-session restoration fails', async () => {
  let user = { id: 'expired-user' }
  let loading = true

  await restoreAuthSession(
    async () => { throw new Error('Unauthorized') },
    (value) => { user = value },
    () => { loading = false }
  )

  assert.equal(user, null)
  assert.equal(loading, false)
})

test('clears local auth state after successful server logout', async () => {
  let cleared = false

  await logoutAuthSession(async () => {}, () => { cleared = true })

  assert.equal(cleared, true)
})

test('clears local auth state and propagates logout failures', async () => {
  let cleared = false

  await assert.rejects(
    logoutAuthSession(async () => { throw new Error('Logout failed') }, () => { cleared = true }),
    /Logout failed/
  )

  assert.equal(cleared, true)
})