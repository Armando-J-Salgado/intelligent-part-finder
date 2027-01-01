import { site } from '../config/site'

export default function HomePage() {
  return (
    <main>
      <h1>{site.name}</h1>
      <p>{site.tagline}</p>
    </main>
  )
}
