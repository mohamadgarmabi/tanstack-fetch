import { useState } from 'react'

type Kind = 'package' | 'skills' | 'mcp'
interface Props {
  packages?: string
  kind?: Kind
  skill?: string
  global?: boolean | string
}

export function InstallTabs({ packages = 'tanstack-fetch', kind = 'package', skill = 'mohamadgarmabi/tanstack-fetch --skill tanstack-fetch', global: globalFlag = false }: Props) {
  const options =
    kind === 'skills'
      ? (() => {
          const args = `${skill}${globalFlag !== false && globalFlag !== undefined ? ' -g' : ''}`
          return [
            { id: 'npm', label: 'npm', command: `npx skills add ${args}` },
            { id: 'pnpm', label: 'pnpm', command: `pnpm dlx skills add ${args}` },
            { id: 'yarn', label: 'yarn', command: `yarn dlx skills add ${args}` },
            { id: 'bun', label: 'bun', command: `bunx skills add ${args}` },
          ]
        })()
      : kind === 'mcp'
        ? [
            { id: 'npm', label: 'npm', command: 'npx -y tanstack-fetch-mcp' },
            { id: 'pnpm', label: 'pnpm', command: 'pnpm dlx tanstack-fetch-mcp' },
            { id: 'yarn', label: 'yarn', command: 'yarn dlx tanstack-fetch-mcp' },
            { id: 'bun', label: 'bun', command: 'bunx tanstack-fetch-mcp' },
          ]
        : [
            { id: 'npm', label: 'npm', command: `npm install ${packages.trim()}` },
            { id: 'pnpm', label: 'pnpm', command: `pnpm add ${packages.trim()}` },
            { id: 'yarn', label: 'yarn', command: `yarn add ${packages.trim()}` },
            { id: 'bun', label: 'bun', command: `bun add ${packages.trim()}` },
          ]
  const [activeId, setActiveId] = useState('npm')
  const [copied, setCopied] = useState(false)
  const active = options.find((o) => o.id === activeId) ?? options[0]

  return (
    <div className="install-tabs" role="group" aria-label={`${kind} install commands`}>
      <div className="install-tabs-bar" role="tablist">
        {options.map((item) => (
          <button
            key={item.id}
            type="button"
            role="tab"
            className={`install-tabs-tab${item.id === active.id ? ' is-active' : ''}`}
            aria-selected={item.id === active.id}
            onClick={() => {
              setActiveId(item.id)
              setCopied(false)
            }}
          >
            {item.label}
          </button>
        ))}
      </div>
      <button
        className="install-tabs-cmd"
        type="button"
        onClick={async () => {
          await navigator.clipboard.writeText(active.command)
          setCopied(true)
          window.setTimeout(() => setCopied(false), 1600)
        }}
      >
        <span className="install-tabs-prompt">$</span>
        <code>{active.command}</code>
        <span className="install-tabs-copy">{copied ? 'Copied' : 'Copy'}</span>
      </button>
    </div>
  )
}
