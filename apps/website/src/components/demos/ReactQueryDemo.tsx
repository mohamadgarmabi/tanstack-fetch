import { createFetch, isFetchError } from 'tanstack-fetch'
import { useState } from 'react'

type User = { id: string; name: string }
type QueryState = 'idle' | 'pending' | 'success' | 'error'

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const mockFetch: typeof fetch = async (input, init) => {
  await new Promise((resolve) => setTimeout(resolve, 320))
  const url = String(input)
  const method = (init?.method ?? 'GET').toUpperCase()
  if (method === 'POST' && url.includes('/users')) {
    const body = JSON.parse(String(init?.body ?? '{}')) as { name?: string }
    return json({ id: String(Date.now()), name: body.name ?? 'Anon' }, 201)
  }
  if (url.includes('/boom')) return json({ code: 'SERVER', message: 'Upstream failed' }, 503)
  return json([{ id: '1', name: 'Ada' }, { id: '2', name: 'Grace' }])
}

const api = createFetch({ baseUrl: 'https://demo.tanstack-fetch.local', fetch: mockFetch, maxRetries: 0 })

const snippet = `const api = createFetch({ baseUrl })

// React Query
useQuery({
  queryKey: ['users'],
  queryFn: ({ signal }) => api.get<User[]>('/users', { signal }),
})

useMutation({
  mutationFn: (body) => api.post<User>('/users', { body }),
})`

export function ReactQueryDemo() {
  const [users, setUsers] = useState<User[]>([])
  const [state, setState] = useState<QueryState>('idle')
  const [queryError, setQueryError] = useState('')
  const [pending, setPending] = useState(false)
  const [note, setNote] = useState('')
  const [name, setName] = useState('Lin')

  const runQuery = async (path = '/users') => {
    setState('pending')
    setQueryError('')
    try {
      setUsers(await api.get<User[]>(path, {}))
      setState('success')
    } catch (error) {
      setUsers([])
      setState('error')
      setQueryError(isFetchError(error) ? `${error.status} · ${error.code} · ${error.message}` : 'Unknown error')
    }
  }

  const runMutation = async () => {
    setPending(true)
    setNote('')
    try {
      const created = await api.post<User>('/users', { body: { name } })
      setUsers((list) => [...list, created])
      setState('success')
      setNote(`useMutation success · invalidated list (+ ${created.name})`)
    } catch (error) {
      setNote(isFetchError(error) ? `mutation error ${error.status}` : 'mutation error')
    } finally {
      setPending(false)
    }
  }

  const label =
    state === 'pending' ? 'isPending…' : state === 'error' ? `isError · ${queryError}` : state === 'success' ? `isSuccess · ${users.length} rows` : 'idle — click useQuery'

  return (
    <section className="status-playground" aria-label="Live React Query demo">
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">Live demo · React / TanStack Query</p>
          <h2>useQuery + useMutation shape</h2>
          <p className="status-playground-lead">
            Real <code>createFetch</code> calls — same <code>queryFn</code> / <code>mutationFn</code> contract your React app uses.
          </p>
        </div>
      </header>
      <div className="live-query-actions">
        <button type="button" className="status-chip tone-ok" onClick={() => void runQuery('/users')}>useQuery GET /users</button>
        <button type="button" className="status-chip tone-server" onClick={() => void runQuery('/boom')}>useQuery → 503</button>
        <button type="button" className="status-chip tone-client" disabled={pending} onClick={() => void runMutation()}>useMutation POST</button>
      </div>
      <label className="demo-field">
        <span>name</span>
        <input value={name} onChange={(e) => setName(e.target.value)} type="text" />
      </label>
      <p className="status-result">{label}</p>
      {note && <p className="status-result demo-note">{note}</p>}
      {users.length > 0 && (
        <ul className="live-query-users">
          {users.map((user) => (
            <li key={user.id}>{user.name}</li>
          ))}
        </ul>
      )}
      <pre className="status-code"><code>{snippet}</code></pre>
    </section>
  )
}
