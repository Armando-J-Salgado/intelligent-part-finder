import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { site } from '../config/site'
import HomePage from './page'

describe('home page', () => {
  const markup = renderToStaticMarkup(<HomePage />)

  it('names the product in its only h1', () => {
    expect(markup.match(/<h1[\s>]/g)).toHaveLength(1)
    expect(markup).toContain(`<h1>${site.name}</h1>`)
  })

  it('shows the tagline in a paragraph', () => {
    expect(markup).toContain(`<p>${site.tagline}</p>`)
  })
})
