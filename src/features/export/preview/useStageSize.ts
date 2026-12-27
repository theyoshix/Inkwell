import { useLayoutEffect, useState, type RefObject } from 'react'

/** The room there is for the pages, in pixels, kept up to date as the window changes. */
export function useStageSize(stage: RefObject<HTMLElement | null>) {
  const [size, setSize] = useState({ width: 0, height: 0 })
  useLayoutEffect(() => {
    const el = stage.current
    if (!el) return
    const watch = new ResizeObserver(() => setSize({ width: el.clientWidth, height: el.clientHeight }))
    watch.observe(el)
    return () => watch.disconnect()
  }, [stage])
  return size
}
