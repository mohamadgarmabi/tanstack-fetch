<script setup lang="ts">
import { computed } from 'vue'
import { withBase } from 'vitepress'
import { useNpmPackageStats } from '../composables/use-npm-stats'
import { MCP_DOCS_URL, MCP_NPM_URL } from './home.content'

const { pkg } = useNpmPackageStats('tanstack-fetch-mcp')

const format = (value: number) => value.toLocaleString('en-US')
const version = computed(() => pkg.value?.version ?? '0.1.3')
const downloads = computed(() => [
  { label: 'Downloads', value: pkg.value?.total ?? 0 },
  { label: '30 days', value: pkg.value?.monthly ?? 0 },
  { label: '7 days', value: pkg.value?.weekly ?? 0 },
])
</script>

<template>
  <section class="home-agents">
    <div class="home-section-head">
      <p class="home-eyebrow">For AI coding agents</p>
      <h2>Your agent writes the fetch calls.</h2>
      <p class="home-lead">
        <code>tanstack-fetch-mcp</code> is a Model Context Protocol server for coding agents. It
        exposes structured tools for docs search, entry points, examples, migration, changelog, and
        usage checks — so agents reach the right pattern the first time.
      </p>
    </div>

    <div class="home-agents-panel">
      <div class="home-agents-copy">
        <p class="home-agents-kicker">npm package · v{{ version }}</p>
        <h3><a :href="MCP_NPM_URL" target="_blank" rel="noopener">tanstack-fetch-mcp</a></h3>
        <p class="home-agents-text">
          Give Cursor, Claude Code, Codex, or any MCP client structured access to tanstack-fetch
          documentation and examples. The server runs over stdio and never executes user code.
        </p>

        <ul class="home-agents-stats">
          <li v-for="stat in downloads" :key="stat.label">
            <a :href="MCP_NPM_URL" target="_blank" rel="noopener">
              <strong>{{ format(stat.value) }}</strong>
              <span>{{ stat.label }}</span>
            </a>
          </li>
        </ul>

        <div class="home-actions home-actions-start">
          <a class="home-btn home-btn-primary" :href="withBase(MCP_DOCS_URL)">
            Setup guide
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
          </a>
          <a class="home-btn" :href="MCP_NPM_URL" target="_blank" rel="noopener">
            npm
            <svg viewBox="0 0 16 16" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4" /></svg>
          </a>
        </div>
      </div>

      <div class="home-agents-install">
        <p class="home-agents-kicker">Install &amp; run</p>
        <div class="home-agents-commands">
          <div class="home-agents-command">
            <span class="home-agents-prompt">$</span>
            <code>npm install tanstack-fetch-mcp</code>
          </div>
          <div class="home-agents-command">
            <span class="home-agents-prompt">$</span>
            <code>npx -y tanstack-fetch-mcp</code>
          </div>
        </div>
        <p class="home-agents-note">
          stdio transport · Node.js 18+ ·
          <a :href="withBase(MCP_DOCS_URL)">client config</a>
        </p>
      </div>
    </div>
  </section>
</template>
