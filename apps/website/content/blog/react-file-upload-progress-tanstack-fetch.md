---
title: 'React File Upload Progress with TanStack Query and TypeScript'
titleTemplate: false
description: 'Build a cancellable React file upload with TanStack Query, typed responses, multipart fields and real upload progress using tanstack-fetch.'
date: 2026-12-12
category: Tutorials
tags: ['React', 'TanStack Query', 'File Upload', 'TypeScript']
keyword: 'react file upload progress tanstack query'
---

# React File Upload Progress with TanStack Query and TypeScript

A file upload is not just another mutation. Users need to know whether a large file is still moving, whether they can cancel it, and what happens when the network drops halfway through. The browser's Fetch API does not expose a broadly supported upload-progress event, so a normal `fetch()` request cannot drive a reliable percentage indicator.

This guide builds a React upload flow with **TanStack Query** and **tanstack-fetch**: a typed HTTP client that integrates with Query's promise contract. The project is independent and is not an official TanStack package.

We will cover multipart data, progress, cancellation, cache invalidation, and the reliability decisions that matter in production.

## 1. Choose the entry point that supports upload

The slim `tanstack-fetch` entry intentionally does not expose `upload()` or progress callbacks. Use the full entry:

```bash
npm install tanstack-fetch @tanstack/react-query
```

```ts
import { createFetch } from 'tanstack-fetch/sse'

export const api = createFetch({
  baseUrl: 'https://api.example.com',
})
```

The `/sse` entry includes the full HTTP client and its upload method. The name reflects its additional streaming capability; it is not a separate package.

For a normal query or mutation, the client returns the parsed response body and throws a typed `FetchError` for unsuccessful HTTP responses. That is the shape TanStack Query expects from a `queryFn` or `mutationFn`.

See [Getting started](/guide/getting-started) for the slim and full entry-point distinction, and [Configuration](/guide/configuration) for authentication and interceptors.

## 2. Send a file as multipart FormData

The upload method accepts a `file`, optional extra `fields`, and a `fieldName`. It creates the multipart body for you.

```ts
type UploadedAsset = {
  id: string
  name: string
  url: string
}

const asset = await api.upload<UploadedAsset>('/assets', {
  file,
  fieldName: 'file',
  fields: {
    folder: 'avatars',
    visibility: 'private',
  },
})
```

The default field name is `file`. Extra fields support strings, numbers, booleans, Blobs, and arrays of those values. Use `files` when the endpoint expects multiple files under the same field name.

You can also provide an existing `FormData` instance through `body`, or use `createFormData` from the package when you need to build one separately.

**Do not set the multipart `Content-Type` header yourself.** The browser must add the boundary parameter. The full upload transport deliberately avoids forwarding an inherited `content-type` header for a FormData body so the browser can generate the correct value.

## 3. Show real upload progress in React

Pass `onUploadProgress` to receive transfer events. Each event contains `loaded`, an optional `total`, and an optional `progress` value between zero and one.

When an upload-progress callback is supplied in a browser, the full entry uses XMLHttpRequest for that request because Fetch does not provide upload progress events. Without a progress callback, the normal Fetch transport remains in use.

Here is a complete mutation component:

```tsx
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRef, useState } from 'react'
import { api } from './api'

type UploadedAsset = {
  id: string
  name: string
  url: string
}

type Progress = {
  loaded: number
  total?: number
  progress?: number
}

export function AssetUploader() {
  const queryClient = useQueryClient()
  const controllerRef = useRef<AbortController | null>(null)
  const [progress, setProgress] = useState<Progress | null>(null)

  const uploadMutation = useMutation({
    mutationFn: ({
      file,
      signal,
    }: {
      file: File
      signal: AbortSignal
    }) =>
      api.upload<UploadedAsset>('/assets', {
        file,
        fields: { folder: 'avatars' },
        signal,
        onUploadProgress: setProgress,
      }),
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['assets'] })
    },
    onSettled: () => {
      controllerRef.current = null
    },
  })

  const startUpload = (file: File) => {
    const controller = new AbortController()
    controllerRef.current = controller
    setProgress({ loaded: 0 })
    uploadMutation.mutate({ file, signal: controller.signal })
  }

  const cancelUpload = () => {
    controllerRef.current?.abort()
  }

  const percentage =
    progress?.progress === undefined
      ? null
      : Math.round(progress.progress * 100)

  return (
    <section>
      <input
        type="file"
        disabled={uploadMutation.isPending}
        onChange={(event) => {
          const file = event.currentTarget.files?.[0]
          if (file) startUpload(file)
        }}
      />

      {uploadMutation.isPending && (
        <>
          {percentage === null ? (
            <p>
              Uploaded {progress?.loaded ?? 0} bytes. Total size is not
              available yet.
            </p>
          ) : (
            <progress value={percentage} max={100}>
              {percentage}%
            </progress>
          )}
          <button type="button" onClick={cancelUpload}>
            Cancel upload
          </button>
        </>
      )}

      {uploadMutation.isSuccess && (
        <p>Uploaded {uploadMutation.data.name}</p>
      )}

      {uploadMutation.isError && (
        <p role="alert">{uploadMutation.error.message}</p>
      )}
    </section>
  )
}
```

A progress event does not always have a computable total. Do not divide by zero or display a guessed percentage. Show bytes transferred until the browser provides a total.

The component passes an `AbortSignal` to the request. Calling `abort()` stops the underlying request; cancellation is not a successful upload and should not trigger the success UI.

## 4. Keep upload state separate from cached server data

TanStack Query mutations are a natural home for the upload lifecycle:

- The mutation owns pending, success, and error state.
- Local component state owns the rapidly changing transfer percentage.
- The query cache owns the server's asset list and is invalidated after a successful upload.

Avoid putting every progress event into the query cache. Progress is transient client-side transfer state, not server state. Updating a large list cache dozens of times per second adds work without improving data correctness.

For a queue of uploads, model each file as a separate mutation or maintain an explicit queue with per-file controllers and progress. Do not reuse one controller for several concurrent uploads.

## 5. Reliability: retries, cancellation, and duplicate files

Uploads are usually `POST` requests, and retrying a POST can create duplicate resources if the server accepted the first request but the response was lost.

Before enabling automatic retries for uploads, agree on an idempotency strategy with the API:

1. Generate a stable idempotency key for one logical upload attempt.
2. Send it as a request header.
3. Have the server persist the key and return the original result for a duplicate.
4. Keep the same key when retrying that logical operation; generate a new one for a genuinely new upload.

A browser abort also does not prove that the server stored nothing. The server may have received the complete body just before the client cancelled or lost its connection. If partial uploads create temporary objects, the backend needs an expiry or cleanup policy.

For very large files, consider a resumable protocol or direct-to-object-storage multipart upload rather than restarting one large HTTP request. Progress reporting alone does not make an upload resumable.

## 6. Security checks belong on the server

Client-side checks improve the experience but are not a security boundary. Validate all of the following on the server:

- File size and allowed content types.
- Actual file signatures, not only the filename extension or browser-provided MIME type.
- User authorization for the destination folder and visibility.
- Generated storage names instead of trusting user-controlled filenames.
- Malware scanning or content processing where the threat model requires it.
- Rate limits, quotas, and cleanup of abandoned uploads.

Do not put long-lived storage credentials in browser code. If the browser uploads directly to object storage, issue short-lived, narrowly scoped signed URLs from your backend.

## 7. When this approach is and is not a fit

| Scenario | Approach |
| --- | --- |
| Typical profile image or document | `api.upload()` with progress |
| Need cancellation | Pass an `AbortSignal` |
| Need typed response and Query cache updates | Use a Query mutation |
| Multi-gigabyte or resumable transfer | Use a resumable/object-storage protocol |
| Background upload that survives navigation | Persist a server-side upload session; component state is not enough |

The full client gives a convenient typed multipart API and browser progress events without changing the normal Query mutation model. It does not replace backend validation, resumable upload protocols, or idempotency design.

## Related guides

- [Getting started](/guide/getting-started)
- [Configuration and authentication](/guide/configuration)
- [TanStack Query error handling](/blog/tanstack-query-error-handling-fetch)
- [React and Axios comparison](/blog/react-axios-tanstack-fetch)

