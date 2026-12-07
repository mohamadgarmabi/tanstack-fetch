import { createFetch, isFetchError } from 'tanstack-fetch'
import { createStatusInterceptor } from 'tanstack-fetch/plugins'
import { useMemo, useState } from 'react'

type User = { id: string; name: string }

const json = (body: unknown, status = 200) => new Response(JSON.stringify(body), { status, headers: { 'content-type': 'application/json' } })

const mockFetch: typeof fetch = async (input) => {
  await new Promise((resolve) => setTimeout(resolve, 280))
  if (String(input).includes('/users/missing')) return json({ code: 'NOT_FOUND', message: 'User missing' }, 404)
  return json([{ id: '1', name: 'Ada' }, { id: '2', name: 'Grace' }])
}

const snippet = `const api = createFetch({ baseUrl, fetch: mockFetch })

// same shape as TanStack Query queryFn
const users = await api.get<User[]>('/users', {})
`

export function LiveQueryDemo() {
  const [loading, setLoading] = useState(false)
  const [output, setOutput] = useState('Click Run — this calls createFetch against a mock API')
  const [users, setUsers] = useState<User[]>([])

  const api = useMemo(
    () =>
      createFetch({
        baseUrl: 'https://demo.tanstack-fetch.local',
        fetch: mockFetch,
        interceptors: [createStatusInterceptor({ 404: ({ error }) => setOutput(`onNotFound fired · ${error.message}`) })],
      }),
    [],
  )

  const runSuccess = async () => {
    setLoading(true)
    try {
      const result = await api.get<User[]>('/users', {})
      setUsers(result)
      setOutput(`queryFn-style success · ${result.length} users`)
    } catch (error) {
      setUsers([])
      setOutput(isFetchError(error) ? `FetchError ${error.status}` : 'Error')
    } finally {
      setLoading(false)
    }
  }

  const runNotFound = async () => {
    setLoading(true)
    setUsers([])
    try {
      await api.get('/users/missing')
      setOutput('unexpected success')
    } catch (error) {
      setOutput(isFetchError(error) ? `threw FetchError ${error.status} · ${error.code}` : 'Error')
    } finally {
      setLoading(false)
    }
  }

  return (
    <section className="live-query-demo" aria-label="Live queryFn demo">
      <header>
        <p className="status-playground-eyebrow">Live demo · queryFn shape</p>
        <h2>Returns data · throws on error</h2>
      </header>
      <div className="live-query-actions">
        <button type="button" className="status-chip tone-ok" disabled={loading} onClick={() => void runSuccess()}>Run GET /users</button>
        <button type="button" className="status-chip tone-client" disabled={loading} onClick={() => void runNotFound()}>Run GET 404</button>
      </div>
      <p className="status-result">{output}</p>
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
