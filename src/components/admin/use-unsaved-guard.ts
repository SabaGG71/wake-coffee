import { useEffect } from "react"

// Leaving a screen with unsaved changes asks first, whether by closing the tab
// or by a link inside the editor (those don't reload, so the browser itself
// wouldn't ask).
export function useUnsavedGuard(unsaved: boolean) {
  useEffect(() => {
    if (!unsaved) return
    const onLeave = (e: BeforeUnloadEvent) => e.preventDefault()
    const onClick = (e: MouseEvent) => {
      const link = e.target instanceof Element ? e.target.closest("a") : null
      if (!link?.href || link.target === "_blank" || link.origin !== location.origin) return
      if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey) return
      if (window.confirm("You have changes that aren’t saved. Leave anyway?")) return
      e.preventDefault()
      e.stopPropagation()
    }
    window.addEventListener("beforeunload", onLeave)
    window.addEventListener("click", onClick, true)
    return () => {
      window.removeEventListener("beforeunload", onLeave)
      window.removeEventListener("click", onClick, true)
    }
  }, [unsaved])
}
