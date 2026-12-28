// What "Edit on the page" adds to the page in its frame: the bar over a
// section, the strips on hidden ones, typing right in the page with a color
// bar, and the buttons on lists of photos.
//
// React draws the page itself from the rows (live-page.tsx). Everything added
// here comes off before the page is drawn again and goes back on after it, all
// in one go, so the two never handle each other's elements and nothing flickers.
import { ITEM_LABELS, isBlockKey, isLayoutPage, layoutOf } from "@/cms/layout"
import { defFor } from "@/cms/blocks"
import { canCopy } from "@/cms/draft"
import { PALETTE, colorValue, normalizeHex, paletteHex } from "@/cms/palette"
import { itemsOf, type Rows } from "@/cms/rows"
import { findSection } from "@/cms/sections"
import type { Row } from "@/cms/types"
import { fieldAt, parseMark } from "@/cms/visual"
import type { LiveFrame } from "@/components/admin/live-page"

export type SectionAct = "up" | "down" | "hide" | "show" | "copy" | "remove"

export type Editor = {
  rows: () => Rows
  setText: (key: string, path: string, text: string) => void
  setColor: (key: string, path: string, color: string | null) => void
  // Puts a section back as it was, like Escape does while typing.
  restore: (key: string, row: Row | undefined) => void
  // Opens the panel: a whole section, or one field of it.
  open: (key: string, path?: string) => void
  pickPhoto: (key: string, path: string) => void
  addPhoto: (key: string, list: string) => void
  removePhoto: (key: string, list: string, index: number) => void
  addSection: (after: string | null) => void
  section: (act: SectionAct, id: string) => void
  // Ctrl+Z and the like. True when it did something.
  shortcut: (event: KeyboardEvent) => boolean
}

const icon = (size: number, body: string) =>
  `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${body}</svg>`
const PLUS = '<path d="M12 5v14M5 12h14"/>'
const TRASH = '<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"/>'
const ICONS = {
  up: icon(15, '<path d="M12 19V5M5 12l7-7 7 7"/>'),
  down: icon(15, '<path d="M12 5v14M19 12l-7 7-7-7"/>'),
  add: icon(15, PLUS),
  show: icon(15, '<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>'),
  hide: icon(
    15,
    '<path d="M3 3l18 18M10.6 10.6a2 2 0 0 0 2.8 2.8M9.9 5.1A9.8 9.8 0 0 1 12 5c6.5 0 10 7 10 7a17.6 17.6 0 0 1-3.2 4.2M6.6 6.6C3.9 8.4 2 12 2 12s3.5 7 10 7a9.7 9.7 0 0 0 5.4-1.6"/>',
  ),
  copy: icon(15, '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>'),
  remove: icon(15, TRASH),
}

const escape = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;")

const FONT = "var(--font-work-sans), system-ui, sans-serif"
const CSS = `
[data-cms] { outline: 2px dashed transparent; outline-offset: 3px; }
[data-cms]:hover { outline-color: rgba(33,133,122,.75); cursor: text; }
[data-cms][data-cms-kind="image"]:hover, [data-cms][data-cms-kind="other"]:hover { cursor: pointer; }
[data-cms][data-cms-kind="image"]:hover { outline-offset: -4px; outline-style: solid; outline-width: 4px; }
[data-cms][contenteditable] { outline: 2px solid #21857a !important; background: rgba(227,246,244,.35); cursor: text; }
[data-cms-section].cms-hover { box-shadow: inset 0 0 0 1px rgba(33,133,122,.35); }
.cms-chip { position: fixed; z-index: 2147483646; display: none; align-items: center; gap: 2px; padding: 3px; border-radius: 10px;
  background: #0a6b60; box-shadow: 0 6px 20px -6px rgba(0,16,27,.35); font: 600 12px/1 ${FONT}; }
.cms-chip button { display: inline-flex; align-items: center; gap: 5px; height: 28px; padding: 0 8px; border: 0; border-radius: 7px;
  background: transparent; color: #fff; font: inherit; cursor: pointer; white-space: nowrap; }
.cms-chip button:hover:not(:disabled) { background: rgba(255,255,255,.16); }
.cms-chip button:disabled { opacity: .35; cursor: default; }
.cms-chip .cms-chip-edit { display: block; max-width: 240px; overflow: hidden; text-overflow: ellipsis; line-height: 28px; }
.cms-chip .cms-chip-show { background: #dbbb49; color: #00101b; }
.cms-chip .cms-chip-show:hover:not(:disabled) { background: #e7cb62; }
.cms-chip i { width: 1px; height: 16px; margin: 0 3px; background: rgba(255,255,255,.28); }
@media (max-width: 640px) { .cms-chip .cms-label { display: none; } .cms-chip .cms-chip-edit { max-width: 96px; } .cms-chip button { padding: 0 6px; } }
[data-layout-hidden] > :not(.cms-hidden-bar) { opacity: .5; transition: opacity .15s; }
[data-layout-hidden] > :not(.cms-hidden-bar):hover { opacity: .92; }
.cms-hidden-bar { display: flex; align-items: center; justify-content: center; flex-wrap: wrap; gap: 8px 12px; padding: 9px 16px;
  background: repeating-linear-gradient(-45deg, #f8f2df 0 10px, #f1e8cb 10px 20px); border-top: 2px dashed rgba(0,16,27,.3);
  font: 600 13px/1.3 ${FONT}; color: #00101b; text-align: center; }
.cms-hidden-bar button { display: inline-flex; align-items: center; gap: 6px; height: 30px; padding: 0 12px; border-radius: 999px;
  border: 2px solid #00101b; background: #fff; color: #00101b; font: inherit; cursor: pointer; box-shadow: 2px 2px 0 #00101b; }
.cms-hidden-bar button:hover { background: #e3f6f4; }
.cms-new { display: flex; justify-content: center; padding: 28px 20px; }
.cms-new button { display: inline-flex; align-items: center; gap: 8px; width: 100%; max-width: 80rem; min-height: 72px; justify-content: center;
  border: 2px dashed rgba(10,107,96,.5); border-radius: 16px; background: rgba(227,246,244,.45); color: #0a6b60; font: 600 15px/1.2 ${FONT};
  cursor: pointer; transition: background-color .12s, border-color .12s; }
.cms-new button:hover { background: rgba(227,246,244,.95); border-color: #0a6b60; }
.cms-add { display: flex; align-items: center; justify-content: center; gap: 8px; color: #0a6b60; cursor: pointer; font: 600 14px/1.2 ${FONT}; }
.cms-add-tile { width: 100%; height: 100%; min-height: 150px; border: 2px dashed rgba(10,107,96,.55); border-radius: 16px;
  background: rgba(227,246,244,.55); transition: background-color .12s, border-color .12s; }
.cms-add-tile:hover { background: rgba(227,246,244,.95); border-color: #0a6b60; }
.cms-add-holder { list-style: none; }
.cms-add-overlay { position: absolute; right: 10px; bottom: 10px; z-index: 5; padding: 8px 12px; border-radius: 999px;
  background: #fff; border: 2px solid #00101b; box-shadow: 3px 3px 0 #00101b; }
.cms-add-overlay:hover { background: #e3f6f4; }
.cms-remove { position: absolute; top: 8px; right: 8px; z-index: 6; display: none; width: 34px; height: 34px; align-items: center;
  justify-content: center; border-radius: 9px; background: #fff; color: #b42318; border: 1px solid rgba(0,16,27,.15);
  box-shadow: 0 2px 8px rgba(0,16,27,.2); cursor: pointer; }
.cms-remove:hover { background: #fef3f2; }
[data-cms-kind="image"]:hover > .cms-remove, .cms-remove:focus-visible { display: flex; }
.cms-colorbar { position: fixed; z-index: 2147483647; display: none; align-items: center; gap: 6px; padding: 6px 8px;
  background: #fff; border: 1px solid rgba(0,16,27,.15); border-radius: 12px; box-shadow: 0 10px 30px -10px rgba(0,16,27,.35);
  font: 600 12px/1 ${FONT}; color: #2c4954; }
.cms-colorbar > span:not(.cms-sep) { padding: 0 4px; }
.cms-swatch { width: 22px; height: 22px; padding: 0; border-radius: 999px; border: 2px solid rgba(0,16,27,.18); cursor: pointer; }
.cms-swatch:hover { transform: scale(1.12); }
.cms-swatch[data-color=""] { width: auto; height: 24px; padding: 0 8px; border-radius: 7px; background: #f0eee9; color: #2c4954; font: inherit; }
.cms-swatch.is-on { outline: 2px solid #21857a; outline-offset: 2px; }
.cms-custom { position: relative; width: 22px; height: 22px; border-radius: 999px; border: 2px solid rgba(0,16,27,.18); cursor: pointer;
  overflow: hidden; background: conic-gradient(#e5484d, #f5a524, #f2d13b, #6cbf6a, #2f6fd6, #8b5cf6, #e5484d); }
.cms-custom.is-on { outline: 2px solid #21857a; outline-offset: 2px; }
.cms-custom input { position: absolute; inset: 0; width: 100%; height: 100%; opacity: 0; cursor: pointer; border: 0; padding: 0; }
.cms-hex { width: 74px; height: 24px; padding: 0 6px; border-radius: 7px; border: 1px solid rgba(0,16,27,.18);
  font: 500 12px/1 ui-monospace, SFMono-Regular, Menlo, monospace; color: #00101b; background: #fff; }
.cms-hex:focus { outline: 2px solid rgba(33,133,122,.4); border-color: #21857a; }
.cms-sep { width: 1px; height: 18px; background: rgba(0,16,27,.12); margin: 0 2px; }
`
const ADDED = ".cms-hidden-bar, .cms-new, .cms-add, .cms-add-holder, .cms-remove"

// The site's header is 76px and stays at the top.
const UNDER_HEADER = 84

export type PageFrame = {
  // Draws the page again from the editor's rows.
  draw: () => void
  // Brings a section into view, only if needed or always.
  reveal: (id: string, always?: boolean) => void
  close: () => void
}

export function openFrame(win: Window, { page, show }: LiveFrame, editor: Editor): PageFrame {
  const doc = win.document
  const make = <K extends keyof HTMLElementTagNameMap>(tag: K, className: string, html = "") => {
    const element = doc.createElement(tag)
    element.className = className
    element.innerHTML = html
    return element
  }
  const all = (selector: string) => [...doc.querySelectorAll<HTMLElement>(selector)]
  const slotOf = (id: string) => all("[data-layout-item]").find((slot) => slot.dataset.layoutItem === id)
  const defOf = (key: string) => defFor(key, editor.rows()[key])
  const fieldOf = (mark: string) => {
    const { key, path } = parseMark(mark)
    const def = defOf(key)
    return { key, path, field: def ? fieldAt(def.fields, path) : null }
  }

  const style = make("style", "")
  style.textContent = CSS
  doc.head.append(style)
  const chip = make("div", "cms-chip")
  const bar = make(
    "div",
    "cms-colorbar",
    `<span>Color</span><button type="button" class="cms-swatch" data-color="">Default</button>` +
      PALETTE.map((c) => `<button type="button" class="cms-swatch" data-color="${c.key}" title="${c.label}" aria-label="${c.label}" style="background:${c.hex}"></button>`).join("") +
      `<span class="cms-sep"></span><label class="cms-custom" title="Any color"><input type="color" value="#e85d75" aria-label="Any color"></label>` +
      `<input class="cms-hex" placeholder="#hex" maxlength="9" aria-label="Color code">`,
  )
  doc.body.append(chip, bar)

  // ---- What's added to the page -------------------------------------------------

  const putOn = () => {
    for (const element of all("[data-cms]")) {
      const type = fieldOf(element.dataset.cms!).field?.type
      element.dataset.cmsKind = type === "text" || type === "rich" ? "text" : type === "image" ? "image" : "other"
    }
    for (const slot of all("[data-layout-item][data-layout-hidden]")) {
      slot.prepend(
        make(
          "div",
          "cms-hidden-bar",
          `${ICONS.hide}<span>Hidden from the site. Visitors don’t see this section.</span>` +
            `<button type="button" data-act="show" data-item="${escape(slot.dataset.layoutItem!)}">${ICONS.show}Show it</button>`,
        ),
      )
    }
    doc.querySelector("[data-layout-list]")?.append(make("div", "cms-new", `<button type="button" data-act="add" data-item="">${icon(18, PLUS)}Add a section</button>`))
    for (const container of all("[data-cms-list]")) {
      const { key, path, field } = fieldOf(container.dataset.cmsList!)
      if (field?.type !== "list" || !field.item.some((f) => f.type === "image")) continue
      const photos = [...container.querySelectorAll<HTMLElement>(`[data-cms^="${key}:${path}."][data-cms-kind="image"]`)]
      for (const photo of photos) {
        const remove = make("button", "cms-remove", icon(16, TRASH))
        remove.type = "button"
        remove.title = "Remove this photo"
        remove.setAttribute("aria-label", "Remove this photo")
        photo.append(remove)
      }
      if (field.max !== undefined && photos.length >= field.max) continue
      const overlay = container.dataset.cmsListStyle === "overlay"
      const add = make("button", overlay ? "cms-add cms-add-overlay" : "cms-add cms-add-tile", `${icon(18, PLUS)}<span>${overlay && photos.length ? "Add a second photo" : "Add a photo"}</span>`)
      add.type = "button"
      add.dataset.list = container.dataset.cmsList
      if (container.dataset.cmsTileRatio) add.style.aspectRatio = container.dataset.cmsTileRatio
      if (container.tagName === "UL") {
        const holder = make("li", "cms-add-holder")
        holder.append(add)
        container.append(holder)
      } else container.append(add)
    }
  }

  // How often a section had to be drawn from scratch.
  const versions: Record<string, number> = {}
  let typing: Typing | null = null

  const draw = () => {
    // What's being typed is on the page already. React gets it at the end.
    if (typing) return
    all(ADDED).forEach((element) => element.remove())
    show({ rows: editor.rows(), versions: { ...versions } })
    putOn()
    renderChip()
  }

  // ---- The bar over the section under the mouse -----------------------------------

  let over: HTMLElement | null = null

  const renderChip = () => {
    // Drawn again: the same section may be a new element, or gone.
    if (over && !over.isConnected) over = all("[data-cms-section]").find((s) => s.dataset.cmsSection === over!.dataset.cmsSection) ?? null
    all(".cms-hover").forEach((element) => element !== over && element.classList.remove("cms-hover"))
    if (!over) return void (chip.style.display = "none")
    over.classList.add("cms-hover")

    const rows = editor.rows()
    const key = over.dataset.cmsSection!
    const slot = over.closest<HTMLElement>("[data-layout-item]")
    const id = slot?.dataset.layoutItem ?? ""
    const items = itemsOf(rows, page)
    const index = slot?.dataset.layoutFixed ? -1 : items.findIndex((item) => item.id === id)
    const title = defOf(key)?.title ?? "this part"
    const name = ITEM_LABELS[id] ?? (id === key ? title : (findSection(id)?.title ?? title))
    const button = (act: string, label: string, title: string, extra = "") =>
      `<button type="button" data-act="${act}" data-item="${escape(id)}" title="${escape(title)}" ${label ? "" : `aria-label="${escape(title)}"`} ${extra}>` +
      `${ICONS[act as keyof typeof ICONS]}${label && `<span class="cms-label">${label}</span>`}</button>`

    chip.innerHTML =
      `<button type="button" class="cms-chip-edit" data-act="edit" data-item="${escape(key)}">Edit “${escape(title)}”</button>` +
      (index < 0
        ? ""
        : `<i></i>` +
          button("up", "", `Move “${name}” up`, index === 0 ? "disabled" : "") +
          button("down", "", `Move “${name}” down`, index === items.length - 1 ? "disabled" : "") +
          (items[index].hidden ? button("show", "Show", `Show “${name}” on the site`, 'class="cms-chip-show"') : button("hide", "Hide", `Hide “${name}” from the site`)) +
          (canCopy(id) ? button("copy", "", `Duplicate “${name}”`) : "") +
          (isBlockKey(id) ? button("remove", "", `Delete “${name}”`) : "")) +
      (index >= 0 || slot?.dataset.layoutFixed === "top" ? `<i></i>${button("add", "Add section", `Add a new section below “${name}”`)}` : "")
    chip.style.display = "flex"
    place()
  }

  const place = () => {
    if (over) {
      const r = over.getBoundingClientRect()
      chip.style.top = `${Math.max(UNDER_HEADER, r.top + 8)}px`
      chip.style.left = `${Math.max(8, r.left + 8)}px`
    }
    if (typing) {
      const r = typing.element.getBoundingClientRect()
      const above = r.top - bar.offsetHeight - 10
      bar.style.top = `${above < UNDER_HEADER ? r.bottom + 10 : above}px`
      bar.style.left = `${Math.min(Math.max(8, r.left), doc.documentElement.clientWidth - bar.offsetWidth - 8)}px`
    }
  }

  // ---- Typing on the page, and the color of a line ----------------------------------

  type Typing = { element: HTMLElement; key: string; path: string; start: string; before: Row | undefined; mixed: boolean }

  const type = (element: HTMLElement, key: string, path: string, x: number, y: number) => {
    if (typing?.element === element) return
    // Words in more than one color are several elements, and typing can join them.
    typing = { element, key, path, start: element.textContent ?? "", before: editor.rows()[key], mixed: element.childElementCount > 0 }
    element.setAttribute("contenteditable", "plaintext-only")
    element.focus()
    const caret = doc.caretRangeFromPoint?.(x, y)
    if (caret) {
      const selection = doc.getSelection()
      selection?.removeAllRanges()
      selection?.addRange(caret)
    }
    bar.style.display = "flex"
    markColor((typing.before?._colors as Record<string, string> | undefined)?.[path] ?? "")
    place()
  }

  const stopTyping = () => {
    if (!typing) return
    const { element, mixed } = typing
    typing = null
    bar.style.display = "none"
    element.removeAttribute("contenteditable")
    element.style.color = ""
    const slot = element.closest<HTMLElement>("[data-layout-item]")?.dataset.layoutItem
    if (mixed && slot) versions[slot] = (versions[slot] ?? 0) + 1
    draw()
  }

  const custom = bar.querySelector<HTMLLabelElement>(".cms-custom")!
  const picker = custom.querySelector("input")!
  const hex = bar.querySelector<HTMLInputElement>(".cms-hex")!

  const markColor = (color: string) => {
    const own = Boolean(color) && !paletteHex(color)
    bar.querySelectorAll<HTMLElement>(".cms-swatch").forEach((swatch) => swatch.classList.toggle("is-on", !own && swatch.dataset.color === color))
    custom.classList.toggle("is-on", own)
    custom.style.background = own ? color : ""
    if (own) picker.value = normalizeHex(color) ?? picker.value
  }
  const setColor = (color: string | null) => {
    if (!typing) return
    editor.setColor(typing.key, typing.path, color)
    typing.element.style.color = color ? (colorValue(color) ?? "") : ""
    markColor(color ?? "")
  }
  picker.addEventListener("input", () => setColor(picker.value.toLowerCase()))
  picker.addEventListener("change", () => typing?.element.focus())
  hex.addEventListener("keydown", (event) => {
    const color = event.key === "Enter" ? normalizeHex(hex.value) : null
    if (event.key === "Enter") event.preventDefault()
    if (!color) return
    setColor(color)
    hex.value = ""
    typing?.element.focus()
  })

  // ---- What people do on the page ----------------------------------------------------

  const events: { [K in keyof DocumentEventMap]?: (event: DocumentEventMap[K]) => void } = {
    mouseover: (event) => {
      const target = event.target as Element
      if (target.closest(".cms-chip, .cms-colorbar")) return
      const section = target.closest<HTMLElement>("[data-cms-section]")
      if (section === over) return
      over = section
      renderChip()
    },
    scroll: place,
    submit: (event) => event.preventDefault(),
    // A click on a color doesn't take the cursor out of the line.
    mousedown: (event) => {
      const target = event.target as Element
      if (target.closest(".cms-colorbar") && !target.closest("input, label")) event.preventDefault()
    },
    input: (event) => {
      // Browsers put in non-breaking spaces while typing, and the menu keeps its
      // dots on the line with them. The field gets plain ones.
      if (typing && event.target === typing.element) editor.setText(typing.key, typing.path, (typing.element.textContent ?? "").replace(/\u00a0/g, " "))
    },
    focusout: (event) => {
      const next = event.relatedTarget as Node | null
      const from = event.target as Node
      if (typing && (from === typing.element || bar.contains(from)) && next !== typing.element && !bar.contains(next)) stopTyping()
    },
    keydown: (event) => {
      if (typing && event.target === typing.element) {
        if (event.key === "Enter") {
          event.preventDefault()
          typing.element.blur()
        }
        if (event.key === "Escape") {
          const { element, key, start, before, mixed } = typing
          if (!mixed) element.textContent = start
          editor.restore(key, before)
          element.blur()
        }
      }
      if (editor.shortcut(event)) event.preventDefault()
    },
    click: (event) => {
      const target = event.target as Element
      const stop = () => {
        event.preventDefault()
        event.stopPropagation()
      }
      const button = target.closest<HTMLButtonElement>(".cms-chip button, .cms-hidden-bar button, .cms-new button")
      if (button || target.closest(".cms-chip, .cms-hidden-bar, .cms-new")) {
        stop()
        const { act, item = "" } = button?.dataset ?? {}
        if (!act || button!.disabled) return
        if (act === "edit") editor.open(item)
        else if (act === "add") editor.addSection(item || null)
        else editor.section(act as SectionAct, item)
        return
      }
      const swatch = target.closest<HTMLElement>(".cms-swatch")
      if (swatch) {
        stop()
        return setColor(swatch.dataset.color || null)
      }
      if (target.closest(".cms-colorbar")) return
      const add = target.closest<HTMLElement>(".cms-add")
      if (add) {
        stop()
        const { key, path } = parseMark(add.dataset.list!)
        return editor.addPhoto(key, path)
      }
      const element = target.closest<HTMLElement>("[data-cms]")
      if (target.closest(".cms-remove") && element) {
        stop()
        const { key, path } = parseMark(element.dataset.cms!)
        // "items.3.image": photo 3 of the list "items".
        const [, list, index] = /^(.*)\.(\d+)\.[^.]+$/.exec(path) ?? []
        if (list) editor.removePhoto(key, list, Number(index))
        return
      }
      // Links and buttons don't go anywhere while editing.
      if (target.closest("a, button") && !element?.isContentEditable) event.preventDefault()
      if (!element) {
        const section = target.closest<HTMLElement>("[data-cms-section]")
        if (section && !target.closest("summary, iframe")) editor.open(section.dataset.cmsSection!)
        return
      }
      const { key, path, field } = fieldOf(element.dataset.cms!)
      if (!field) return
      stop()
      if (field.type === "text") type(element, key, path, event.clientX, event.clientY)
      else if (field.type === "image") editor.pickPhoto(key, path)
      else editor.open(key, path)
    },
  }
  const listeners = Object.entries(events) as [string, (event: Event) => void][]
  listeners.forEach(([name, run]) => doc.addEventListener(name, run, true))

  return {
    draw,
    reveal: (id, always) => {
      const section = slotOf(id)?.querySelector(":scope > :not(.cms-hidden-bar)")
      if (!section) return
      const { top, bottom } = section.getBoundingClientRect()
      const seen = top < win.innerHeight - 120 && bottom > UNDER_HEADER + 120
      if (always ? Math.abs(top - 140) > 1 : !seen) win.scrollBy({ top: top - 140, behavior: "instant" })
    },
    close: () => {
      listeners.forEach(([name, run]) => doc.removeEventListener(name, run, true))
      typing = null
      all(ADDED).forEach((element) => element.remove())
      ;[style, chip, bar].forEach((element) => element.remove())
    },
  }
}

// The page a key belongs to, or null for what's on every page (the settings).
export function pageOfKey(rows: Rows, key: string) {
  const id = key.replace(/^layout\./, "")
  const page = isLayoutPage(id) ? id : defFor(key, rows[key])?.page
  return isLayoutPage(page) && !(key === "home.quote" && layoutOf(page).bottom === key) ? page : null
}
