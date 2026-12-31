// Layout of ADR.pdf. Pandoc fills the variables between dollar signs.
#let graphite = rgb("#1F2427")
#let steel = rgb("#56616A")
#let amber = rgb("#F5A623") // lines and details only, never text
#let hairline = steel.lighten(60%)
#let published = datetime(year: $year$, month: $month$, day: $day$)

#set document(title: [$title$], date: published)
#set text(font: "Libertinus Serif", size: 10.5pt, fill: graphite, lang: "en")
#set page(
  paper: "a4",
  margin: (x: $body-margin-x$, y: 22mm),
  header: {
    set text(8.5pt, fill: steel)
    [$title$ #h(1fr) $status$]
    v(-5pt)
    line(length: 100%, stroke: 0.75pt + amber)
  },
  footer: context align(center, text(9pt, fill: steel, counter(page).display("1 / 1", both: true))),
)
#set par(justify: false)

#set heading(numbering: "1.1")
#show heading: set block(above: 1.5em, below: 0.9em)
#show heading.where(level: 1): set text(17pt)
#show heading.where(level: 2): set text(13.5pt)
#show heading.where(level: 3): set text(11.5pt)

// Tables may continue on the next page, repeating the header, but a row is never split.
#show figure.where(kind: table): set block(breakable: true)
#set table.cell(breakable: false)
#set table(
  inset: (x: 5pt, y: 5pt),
  stroke: (_, y) => (bottom: if y == 0 { 1pt + graphite } else { 0.5pt + hairline }),
)
#show table: set text(9.5pt, hyphenate: false)
#show table.cell: set align(left)
#show table.cell.where(y: 0): set text(weight: "bold")

#set figure(gap: 10pt)
#show figure.caption: set text(9.5pt, fill: steel)

// Moves a section to the next page rather than splitting it, unless it is taller than a page.
#let keep-together(body) = block(above: 20pt, width: 100%, layout(size => block(
  breakable: measure(block(width: size.width, body)).height > size.height,
  width: 100%,
  body,
)))

#let diagram(path, width: 0pt, height: 0pt, alt: none, caption: none) = figure(
  image(path, width: width, alt: alt),
  caption: caption,
  kind: image,
  supplement: [Figure],
)

// A page for a section and its diagram: the text above it in an A4 column, or beside it in a column
// of the given width. The diagram only shrinks if the text turned out taller than estimated, so the
// section never spills onto another page.
#let section-page(paper: "a4", flipped: false, column: 0pt, path, width: 0pt, height: 0pt, alt: none, caption: none, body) = page(
  paper: paper,
  flipped: flipped,
  margin: (x: $figure-margin-x$, y: $figure-margin-y$),
  {
    let area = layout(size => {
      let scale = calc.min(1, (size.height - $caption-room$) / height, size.width / width)
      align(center, diagram(path, width: width * scale, alt: alt, caption: caption))
    })
    if column > 0pt {
      grid(columns: (column, 1fr), rows: 100%, column-gutter: $column-gap$, body, area)
    } else {
      block(width: $text-width$, body)
      block(height: 1fr, width: 100%, area)
    }
  },
)

// Cover
#page(header: none, footer: none, {
  v(60mm)
  text(30pt, weight: "bold")[$title$]
  v(2mm)
  line(length: 45mm, stroke: 3pt + amber)
  v(6mm)
  text(15pt, fill: steel)[$status$]
  linebreak()
  text(12pt, fill: steel, published.display("[day padding:none] [month repr:long] [year]"))
})

// Table of contents, on one page
#page(margin: (x: $body-margin-x$, y: 16mm), {
  set text(9.5pt)
  show heading: set block(below: 9pt)
  show outline.entry: set block(above: 4.3pt)
  show outline.entry.where(level: 1): set block(above: 8pt)
  show outline.entry.where(level: 1): set text(weight: "bold")
  outline(title: [Contents], depth: 2, indent: auto)
})

$body$
