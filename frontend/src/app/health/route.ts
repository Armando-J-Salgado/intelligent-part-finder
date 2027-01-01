// Without this, Next may answer with a response prepared at build time, which says nothing about the running server.
export const dynamic = 'force-dynamic'

export function GET() {
  return Response.json({ status: 'ok', service: 'frontend' })
}
