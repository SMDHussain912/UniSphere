import { useEffect, useRef, useState } from 'react'
import { api } from './api'

function read(key) {
  try { return JSON.parse(sessionStorage.getItem(key)) } catch { return null }
}

// Keep unsent edits in this tab until the server acknowledges their revision.
export default function useActivity(user, key, initial, transfer) {
  const userId = user?._id || user?.id
  const cache = 'activity:' + (userId || 'guest') + ':' + key
  const [local] = useState(() => (userId && transfer && read(transfer)) || read(cache))
  const [value, display] = useState(local?.value ?? initial)
  const [status, report] = useState(user ? 'Opening…' : 'Draft in this tab')
  const [ready, enable] = useState(!user)
  const [conflict, choose] = useState(null)
  const queue = useRef({})

  useEffect(() => {
    if (!userId) return
    let active = true
    const q = queue.current
    api.post('/workspace/activity', { key, userId }).then(({ data }) => {
      if (!active) return
      q.revision = data.revision
      enable(true)
      if (transfer) {
        try { sessionStorage.removeItem(transfer) } catch { /* optional */ }
      }
      if (local && local.value !== data.value && data.revision !== local.revision) {
        choose(data)
        report('Two drafts found')
      } else if (local && local.value !== data.value) {
        q.edit(local.value)
      } else {
        display(data.revision ? data.value : initial)
        report(data.revision ? 'Synced' : 'Autosave on')
        try { sessionStorage.removeItem(cache) } catch { /* optional */ }
      }
    }).catch(e => { if (active) report(e.message + ' Reload to retry.') })
    return () => {
      active = false
      if (q.timer) { clearTimeout(q.timer); q.flush() }
    }
  }, [key, userId, initial, cache, local, transfer])

  useEffect(() => {
    const q = queue.current
    function persist() {
      try {
        sessionStorage.setItem(cache, JSON.stringify({ value: q.value, revision: q.revision || 0 }))
        return true
      } catch { return false }
    }
    q.flush = async () => {
      q.timer = null
      if (!userId || q.busy || q.revision === undefined || !q.dirty) return
      q.busy = true
      try {
        while (q.dirty) {
          const sent = q.value
          const { data } = await api.put('/workspace/activity', { key, value: sent, revision: q.revision, userId })
          q.revision = data.revision
          q.dirty = q.value !== sent
          if (q.dirty) persist()
          else {
            if (read(cache)?.value === sent) {
              try { sessionStorage.removeItem(cache) } catch { /* optional */ }
            }
            report('Synced')
          }
        }
      } catch (e) {
        report(e.status === 409 ? 'Conflict · reload to compare drafts' : 'Unsynced · edit or reload to retry')
      } finally { q.busy = false }
    }
    q.edit = next => {
      display(next)
      q.value = next
      q.dirty = true
      const saved = persist()
      report(userId ? 'Saving…' : saved ? 'Draft in this tab' : 'Storage unavailable')
      clearTimeout(q.timer)
      if (userId) q.timer = setTimeout(q.flush, 850)
    }
  }, [key, cache, userId])
  function resolve(useServer) {
    if (useServer) {
      display(conflict.value)
      try { sessionStorage.removeItem(cache) } catch { /* optional */ }
      report('Synced')
    } else queue.current.edit(value)
    choose(null)
  }
  function remember() {
    try { sessionStorage.setItem(transfer, JSON.stringify({value, revision:0})) }
    catch { report('Storage unavailable') }
  }
  return { value, edit: next => queue.current.edit(next), status, ready: ready && !conflict, remember, conflict, resolve }
}
