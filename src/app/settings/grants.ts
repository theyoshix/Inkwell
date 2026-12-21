import type { Grant } from '@/lib/platform/fileSystem'

const norm = (p: string) => p.replace(/[\\/]+/g, '/').replace(/\/$/, '').toLowerCase()

/** Whether forgetting `grant` would cut off the open project at `location` (it's the project, or holds it). */
export function grantInUse(grant: Grant, location: string | null): boolean {
  if (!location) return false
  const g = norm(grant.path)
  const here = norm(location)
  return here === g || (grant.folder && here.startsWith(`${g}/`))
}
