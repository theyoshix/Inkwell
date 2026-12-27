import { useEffect, useState } from 'react'
import { loadImage } from '@/lib/images/images'
import type { LoadedPictures } from './drawPage'

/** Pictures (data URLs by id) made ready to draw. Each appears once it's loaded. */
export function usePictures(images: Record<string, string> | undefined): LoadedPictures {
  const [loaded, setLoaded] = useState<LoadedPictures>(() => new Map())
  useEffect(() => {
    let current = true
    const wanted = Object.entries(images ?? {}).filter(([id]) => !loaded.has(id))
    void Promise.all(wanted.map(async ([id, src]) => loadImage(src).then((img) => [id, img] as const, () => null))).then((all) => {
      const ready = all.filter((x) => x !== null)
      if (current && ready.length) setLoaded((known) => new Map([...known, ...ready]))
    })
    return () => {
      current = false
    }
  }, [images, loaded])
  return loaded
}
