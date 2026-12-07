import { isFetchError } from 'tanstack-fetch'
import { createFetch } from 'tanstack-fetch/sse'
import { useMemo, useRef, useState } from 'react'

type UploadResponse = { id: string; url: string; name: string; size: number }

const snippet = `await api.upload('/files', {
  file,
  fieldName: 'file',
  fields: { folder: 'avatars', public: true },
  onUploadProgress: ({ progress }) => setProgress(progress),
})`

export function UploadDemo() {
  const [file, setFile] = useState<File | null>(null)
  const [selected, setSelected] = useState('No file selected')
  const [progress, setProgress] = useState(0)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState('Pick a file and upload — real api.upload() + mock fetch')
  const [folder, setFolder] = useState('avatars')
  const folderRef = useRef(folder)
  folderRef.current = folder

  const api = useMemo(
    () =>
      createFetch({
        baseUrl: 'https://demo.tanstack-fetch.local',
        fetch: async (_input, init) => {
          await new Promise((resolve) => setTimeout(resolve, 900))
          let name = 'file'
          let size = 0
          const body = init?.body
          if (body instanceof FormData) {
            const entry = body.get('file')
            if (entry instanceof File) {
              name = entry.name
              size = entry.size
            } else if (entry && typeof entry === 'object' && 'size' in entry) {
              size = (entry as { size: number }).size
              name = 'blob'
            }
          }
          return new Response(
            JSON.stringify({ id: `up_${Date.now()}`, url: `https://cdn.demo.local/${folderRef.current}/${encodeURIComponent(name)}`, name, size }),
            { status: 201, headers: { 'content-type': 'application/json' } },
          )
        },
        plugins: [],
      }),
    [],
  )

  const upload = async () => {
    if (!file || busy) return
    setBusy(true)
    setProgress(0)
    setResult('Uploading…')
    const tick = window.setInterval(() => setProgress((p) => (p < 90 ? p + 8 : p)), 80)
    try {
      const uploaded = await api.upload<UploadResponse>('/files', { file, fieldName: 'file', fields: { folder, public: true } })
      setProgress(100)
      setResult(`upload ok · ${uploaded.url}`)
    } catch (error) {
      setProgress(0)
      setResult(isFetchError(error) ? `FetchError ${error.status}: ${error.message}` : 'Upload failed')
    } finally {
      window.clearInterval(tick)
      setBusy(false)
    }
  }

  const label = `${Math.min(100, Math.round(progress))}%`
  return (
    <section className="status-playground" aria-label="Live upload demo">
      <header className="status-playground-head">
        <div>
          <p className="status-playground-eyebrow">Live demo · Upload</p>
          <h2>api.upload + multipart fields</h2>
          <p className="status-playground-lead">
            Real <code>api.upload()</code> builds <code>FormData</code> and posts through <code>createFetch</code> from <code>tanstack-fetch/sse</code>. Add <code>onUploadProgress</code> in your app for XHR progress.
          </p>
        </div>
      </header>
      <div className="demo-upload-row">
        <input
          type="file"
          onChange={(e) => {
            const next = e.target.files?.[0] ?? null
            setFile(next)
            setSelected(next ? `${next.name} (${next.size} bytes)` : 'No file selected')
            setProgress(0)
            setResult(next ? 'Ready to upload' : 'Pick a file and upload — real api.upload()')
          }}
        />
        <label className="demo-field compact">
          <span>folder</span>
          <input value={folder} onChange={(e) => setFolder(e.target.value)} type="text" />
        </label>
        <button type="button" className="status-chip tone-ok" disabled={busy || !file} onClick={() => void upload()}>Upload</button>
      </div>
      <p className="status-result">{selected}</p>
      <div className="demo-progress" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
        <div className="demo-progress-bar" style={{ width: label }} />
        <span>{label}</span>
      </div>
      <p className="status-result">{result}</p>
      <pre className="status-code"><code>{snippet}</code></pre>
    </section>
  )
}
