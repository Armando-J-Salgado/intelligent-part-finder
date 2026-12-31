# SEO

SEO (search engine optimization) is the work that helps a site appear in search results for the right queries. This
guide covers the public landing page of Kardo, the site's marketing page that search engines should index. The
application's home, where the user searches for parts, is a separate page with its own rules.

**Domain:** the domain does not exist yet. All URLs below use `https://example.com` as a placeholder. Replace it in
one place when the domain is chosen.

**Paths:** the landing is `/` and the application home, where anyone can search for parts without an account, is
`/buscar`. Result pages, such as `/buscar?q=…`, use `noindex`: there are endless combinations and most are of no use in a
search engine.

## Terms

- **Crawler:** the program a search engine uses to read pages. Google's is called Googlebot.
- **Indexing:** storing a page so that it can appear in results.
- **Canonical URL:** the single address of a page, declared in `<link rel="canonical">`, so duplicates do not compete.
- **Open Graph:** tags in the page head that control how a link looks when shared on WhatsApp, Facebook or other
  platforms: title, description and image.
- **Structured data:** facts about the page written in a machine-readable form. We use JSON-LD, a JSON block inside a
  `<script>` tag, with the vocabulary of schema.org.
- **robots.txt:** a file at the root of the domain that tells crawlers which paths they may fetch.
- **noindex:** an instruction, in the page's HTML or in an HTTP header, asking search engines not to index the page.
- **Sitemap:** a file listing the public URLs of the site, so crawlers find them.
- **Core Web Vitals:** three measurements of real user experience that Google uses in its ranking: loading, response
  and visual stability.
- **Search Console:** Google's free tool that shows which pages are indexed, errors, and the queries that bring visits.

## Landing page requirements

- One unique `<title>` and one unique `<meta name="description">`, different from every other page.
- Exactly one `<h1>` on the page.
- A canonical URL: `<link rel="canonical" href="https://example.com/">`.
- `<html lang="es-SV">`, so screen readers and browsers know the language.
- Open Graph image: `og:image` pointing to a 1200 × 630 px image, the size commonly recommended for link previews. The
  image shows the name and the tagline. It has alternative text.
- Open Graph tags: `og:title`, `og:description`, `og:url`, `og:site_name` (Kardo), `og:locale` (`es_SV`).
- The landing is indexable: no `noindex`.

## Titles and descriptions (proposal)

Search results show about 60 characters of the title and about 150 to 160 of the description. Counts were made with
a script; spaces and accents count as one character each.

| Field | Text | Characters |
| --- | --- | --- |
| Title | Kardo \| Repuestos compatibles para tu carro en El Salvador | 58 |
| Description | Buscá filtros y frenos para tu Toyota, Mazda, Nissan, Honda o Kia. Kardo te muestra la fuente de cada compatibilidad y enlaces a tiendas en línea. | 146 |

## Structured data

Use only these three types, on the landing page:

- `Organization`: the publisher, Kardo.
- `WebSite`: the site, its language and its publisher.
- `SoftwareApplication`: the web application, with name, URL and description.

**Do not add `Product` or `Offer`.** They describe items for sale with prices and stock. Kardo sells nothing, shows no
prices, and only links to online stores. Adding them would be false markup and can cause a penalty. Do not add ratings
either until the site has real, verifiable reviews.

Markup must describe what the user sees on the page. Do not mark up text that is hidden.

```json
{
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Organization",
      "@id": "https://example.com/#organization",
      "name": "Kardo",
      "url": "https://example.com/",
      "logo": "https://example.com/logo.png"
    },
    {
      "@type": "WebSite",
      "@id": "https://example.com/#website",
      "name": "Kardo",
      "url": "https://example.com/",
      "inLanguage": "es-SV",
      "publisher": { "@id": "https://example.com/#organization" }
    },
    {
      "@type": "SoftwareApplication",
      "name": "Kardo",
      "url": "https://example.com/",
      "applicationCategory": "UtilitiesApplication",
      "operatingSystem": "Web",
      "inLanguage": "es-SV",
      "description": "Buscá filtros y frenos compatibles con tu carro, con la fuente de cada dato."
    }
  ]
}
```

## robots.txt

The file lives at `https://example.com/robots.txt`. It allows the landing, blocks the API, and points to the sitemap.

```text
User-agent: *
Allow: /
Disallow: /api/

Sitemap: https://example.com/sitemap.xml
```

The API is blocked because search engines have no use for it, and crawling it only adds load. Adjust the path if the
gateway uses another prefix.

### Why private pages are not blocked in robots.txt

Private pages (account, saved parts, vehicles) must use `<meta name="robots" content="noindex">` or the header
`X-Robots-Tag: noindex`. They must **not** be listed in `robots.txt`.

The reason: a crawler reads `noindex` only after it fetches the page. If `robots.txt` blocks the page, the crawler never
sees the instruction. If another site links to that address, the address can still appear in results, without a
description, because the search engine knows it exists but has never read what it says.

## sitemap.xml

The sitemap lists public pages only. Private pages and search results are not listed here.

```xml
<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>https://example.com/</loc>
    <lastmod>2026-12-30</lastmod>
  </url>
  <url>
    <loc>https://example.com/buscar</loc>
    <lastmod>2026-12-30</lastmod>
  </url>
</urlset>
```

Add a `lastmod` date only when it reflects a real change. Public pages added later (for example, a help page) go in
the same file.

## Search intents (hypotheses)

These are hypotheses to test, not data. We have no search volume figures, and this guide does not invent any. After
launch, Search Console shows the real queries; those replace this list.

| Intent | Example searches (Salvadoran Spanish) | Page that should answer |
| --- | --- | --- |
| Find the right part (informational) | «cómo saber qué filtro de aceite necesita mi carro», «qué es el número OEM» | Landing and help pages |
| Buy a specific part (commercial) | «pastillas de freno Toyota El Salvador», «filtro de aceite Mazda 3 El Salvador» | Application home, with search |
| Parts for a model (commercial) | «repuestos Honda Civic El Salvador», «repuestos Kia Rio El Salvador» | Application home, with search |
| Find Kardo (navigational) | «kardo repuestos», «kardo piezas» | Landing |

Use the words people use. «Carro» and «repuesto» are the terms this guide assumes; confirm them with real queries.

## Core Web Vitals

| Measure | Good value | What it means |
| --- | --- | --- |
| LCP (Largest Contentful Paint) | under 2.5 s | Time until the largest block of content appears |
| INP (Interaction to Next Paint) | under 200 ms | Delay between a tap or click and the visible response |
| CLS (Cumulative Layout Shift) | under 0.1 | How much the layout jumps while loading |

Google measures these on real visits and uses the 75th percentile, so most visitors must meet the value. See the
[official thresholds](https://web.dev/articles/vitals). Ways to meet them in this project:

- Keep the landing light: one main image, sized in advance.
- Load the fonts with `next/font` (see `fonts.md`), so the text does not jump.
- Reserve the space for images and the search box before they load.

## Search Console

Search Console shows indexing status, crawl errors, the queries behind clicks, and the Core Web Vitals report. It needs
the domain, so it is set up after the domain is chosen and the site is live.

Steps when the domain exists:

1. Add a domain property and verify it with a DNS TXT record.
2. Submit `https://example.com/sitemap.xml`.
3. Check the indexing report for errors and for `noindex` pages that appear as excluded (this is expected for private
   pages).
4. Check the Core Web Vitals report after a few weeks of real traffic.

## Checklist

Verify each item before launch and after every change to the landing.

| Item | How to verify | When |
| --- | --- | --- |
| Unique title and description | View the page source and compare with other pages | Each page |
| Description of 160 characters or fewer | Count the characters | Each page |
| One `<h1>` | Browser developer tools, or an accessibility checker | Each page |
| Canonical URL matches the page | View the page source; `rel="canonical"` has no query string | Each page |
| `lang="es-SV"` | View the page source | All pages |
| Open Graph image is 1200 × 630 and renders | Paste the link into a link-preview tool | Landing |
| Structured data is valid | Schema Markup Validator (validator.schema.org) | Landing |
| No `Product` or `Offer` types | Read the JSON-LD | Landing |
| `robots.txt` allows `/`, blocks `/api/` | Open `/robots.txt` | Deploy |
| Private pages have `noindex` and are not blocked | View the page source or the response headers | Each private page |
| Sitemap lists only public pages | Open `/sitemap.xml` | Deploy |
| Core Web Vitals in the good range | PageSpeed Insights (pagespeed.web.dev), field data | After launch |
| Search Console verified and sitemap submitted | Search Console dashboard | After the domain exists |

The external tools receive only the address of the page being checked. No project data is sent to them.
