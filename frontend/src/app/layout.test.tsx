import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it } from 'vitest'
import { site } from '../config/site'
import RootLayout, { metadata } from './layout'

describe('root layout', () => {
  it('declares the language of the site', () => {
    const markup = renderToStaticMarkup(
      <RootLayout>
        <main />
      </RootLayout>,
    )

    expect(markup).toContain('<html lang="es-SV">')
    expect(markup).toContain('<main></main>')
  })

  it('takes the title and description from the site configuration', () => {
    expect(metadata).toEqual({ title: site.name, description: site.tagline })
  })
})
