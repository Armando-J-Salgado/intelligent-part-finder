import type { NextConfig } from 'next'

// Set here, and not in a script, so it applies to `next dev` and `next build` on every operating system.
process.env.NEXT_TELEMETRY_DISABLED = '1'

const nextConfig: NextConfig = {
  output: 'standalone',
  // This folder installs and builds alone: Next must not look for a project root above it.
  outputFileTracingRoot: import.meta.dirname,
  turbopack: { root: import.meta.dirname },
  // `next dev` would otherwise write its own AGENTS.md here, and upgrade advice inside it.
  agentRules: false,
  experimental: { agentUpgrade: false },
}

export default nextConfig
