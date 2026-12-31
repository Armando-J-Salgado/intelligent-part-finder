-- Prepares ADR.md for the PDF: places the diagrams, keeps short sections on one page, lets Typst
-- size the table columns and drops the links that would not work outside the repository.

local function read(path)
  local file = assert(io.open(path, "r"))
  local content = file:read("a")
  file:close()
  return content
end

-- Page and size of each diagram, computed from the PNG dimensions by lib/architecture_pdf.py.
local layouts = pandoc.json.decode(read(os.getenv("DIAGRAM_LAYOUTS")), false)

local function typst_string(text)
  return '"' .. text:gsub("\\", "\\\\"):gsub('"', '\\"') .. '"'
end

local function typst_markup(inlines)
  local markup = pandoc.write(pandoc.Pandoc({ pandoc.Plain(inlines) }), "typst")
  return (markup:gsub("%s+$", ""))
end

local function lone_image(block)
  if block.t == "Para" and #block.content == 1 and block.content[1].t == "Image" then
    return block.content[1]
  end
end

local function raw(markup)
  return pandoc.RawBlock("typst", markup)
end

local function diagram_arguments(image, layout, caption)
  return string.format(
    "%s, width: %.2fpt, height: %.2fpt, alt: %s, caption: [%s]",
    typst_string(image.src),
    layout.width,
    layout.height,
    typst_string(pandoc.utils.stringify(image.caption)),
    typst_markup(caption)
  )
end

-- One section per heading; what comes before the first one is a section without heading.
local function split_sections(blocks)
  local sections = pandoc.List({ { blocks = pandoc.List() } })
  for _, block in ipairs(blocks) do
    if block.t == "Header" then
      sections:insert({ header = block, blocks = pandoc.List() })
    end
    sections[#sections].blocks:insert(block)
  end
  return sections
end

local function full_page_diagram(section)
  for index, block in ipairs(section.blocks) do
    local image = lone_image(block)
    if image and not assert(layouts[image.src], "no layout for " .. image.src).inline then
      return index, image, layouts[image.src]
    end
  end
end

local function has_image(section)
  return section.blocks:find_if(lone_image) ~= nil
end

local function is_decision_record(section)
  local first = section.header and section.blocks[2]
  return first
    and first.t == "Para"
    and first.content[1].t == "Strong"
    and pandoc.utils.stringify(first.content[1]) == "Status:"
end

-- A diagram that needs its own page takes its whole section with it, and the chapter introduction
-- before it when the layout says so.
local function place_diagrams(doc)
  local blocks, intro = pandoc.List(), pandoc.List()
  local sections = split_sections(doc.blocks)
  for number, section in ipairs(sections) do
    local following = sections[number + 1]
    local _, _, next_layout = full_page_diagram(following or { blocks = {} })
    local index, image, layout = full_page_diagram(section)
    local caption = section.header and section.header.content or {}

    if next_layout and next_layout.with_intro then
      intro = section.blocks
    elseif layout then
      local page = string.format(
        'paper: "%s", flipped: %s, column: %.2fpt',
        layout.paper,
        tostring(layout.flipped),
        layout.column
      )
      section.blocks:remove(index)
      blocks:insert(raw("#section-page(" .. page .. ", " .. diagram_arguments(image, layout, caption) .. ")["))
      blocks:extend(intro)
      blocks:extend(section.blocks)
      blocks:insert(raw("]"))
      intro = pandoc.List()
    else
      -- A decision record or a diagram in the text flow is not split from its heading.
      local keep_together = section.header and (is_decision_record(section) or has_image(section))
      if keep_together then
        blocks:insert(raw("#keep-together["))
      end
      for _, block in ipairs(section.blocks) do
        local inline = lone_image(block)
        if inline then
          block = raw("#diagram(" .. diagram_arguments(inline, layouts[inline.src], caption) .. ")")
        end
        blocks:insert(block)
      end
      if keep_together then
        blocks:insert(raw("]"))
      end
    end
  end
  doc.blocks = blocks
  return doc
end

-- Without fixed widths, Typst gives each column the space its content needs.
local function automatic_columns(table_block)
  local specs = table_block.colspecs
  for i = 1, #specs do
    specs[i] = { specs[i][1], nil }
  end
  table_block.colspecs = specs
  return table_block
end

local function drop_relative_link(link)
  if not link.target:match("^%a[%w+.-]*:") and not link.target:match("^#") then
    return link.content
  end
end

return {
  { Table = automatic_columns, Link = drop_relative_link },
  { Pandoc = place_diagrams },
}
