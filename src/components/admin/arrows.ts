import type { KeyboardEvent } from "react"

const WAYS: Record<string, -1 | 1 | undefined> = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }

// For a row of choices or tabs made of buttons: the arrows move between them, as
// they do between the browser's own radio buttons. Only the chosen one is a stop
// for the Tab key (tabIndex 0, the others -1).
export function moveWithArrows(event: KeyboardEvent<HTMLElement>) {
  const by = WAYS[event.key]
  const choices = [...event.currentTarget.querySelectorAll<HTMLElement>('[role="radio"], [role="tab"]')]
  const at = choices.indexOf(event.target as HTMLElement)
  if (!by || at < 0) return
  event.preventDefault()
  const next = choices[(at + by + choices.length) % choices.length]
  next.focus()
  next.click()
}
