import { useQuery } from '@tanstack/react-query'
import snapshotJson from '../../../data/github-repo.json'
import { queryKeys } from './keys'
import { useMounted } from './use-mounted'

type RepoSnapshot = {
  repo: string
  stars: number | null
  updatedAt: string | null
}

type RepoResponse = {
  stargazers_count?: number
}

/** Last committed snapshot, shown in the prerendered HTML until the browser has live data. */
const snapshot = snapshotJson as RepoSnapshot

const fetchRepo = async (owner: string, repo: string): Promise<RepoSnapshot> => {
  const response = await fetch(`https://api.github.com/repos/${owner}/${repo}`, {
    headers: { Accept: 'application/vnd.github+json' },
  })
  if (!response.ok) throw new Error(`GitHub API ${response.status}`)
  const data = (await response.json()) as RepoResponse
  return {
    repo: `${owner}/${repo}`,
    stars: data.stargazers_count ?? null,
    updatedAt: new Date().toISOString(),
  }
}

/** Runs in the browser only, when a component that shows the star count mounts. */
export function useGithubStars(owner = 'mohamadgarmabi', repo = 'tanstack-fetch') {
  const name = `${owner}/${repo}`
  const { data } = useQuery({
    queryKey: queryKeys.github.repo(owner, repo),
    queryFn: () => fetchRepo(owner, repo),
    placeholderData: name === snapshot.repo ? snapshot : undefined,
  })
  // placeholderData is dropped on error (e.g. GitHub's 403 rate limit): keep the snapshot.
  const fallback = name === snapshot.repo ? snapshot.stars : null
  // Same text as the prerendered HTML until hydration is done.
  const mounted = useMounted()
  return { stars: (mounted ? data?.stars : null) ?? fallback, repo: name }
}
