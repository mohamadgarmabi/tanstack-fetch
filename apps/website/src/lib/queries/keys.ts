export const queryKeys = {
  npm: {
    all: ['npm'] as const,
    packages: () => [...queryKeys.npm.all, 'packages'] as const,
    package: (name: string) => [...queryKeys.npm.packages(), name] as const,
  },
  github: {
    all: ['github'] as const,
    repo: (owner: string, repo: string) => [...queryKeys.github.all, owner, repo] as const,
  },
  content: {
    all: ['content'] as const,
    page: (path: string) => [...queryKeys.content.all, path] as const,
  },
  live: {
    all: ['live'] as const,
    ws: (path: string) => [...queryKeys.live.all, 'ws', path] as const,
    sse: (path: string) => [...queryKeys.live.all, 'sse', path] as const,
    stream: (path: string) => [...queryKeys.live.all, 'stream', path] as const,
  },
} as const
