import { useCallback, useEffect, useState } from 'react'
import { request } from '../../lib/useWorkspace'

export interface ReleaseFile {
  kind: 'source' | 'windows'
  filename: string
  bytes: number
  sha256: string
}
interface Catalog { source: ReleaseFile | null; windows: ReleaseFile | null }
export function useRelease() {
  const [catalog, setCatalog] = useState<Catalog>({ source: null, windows: null })
  const [state, setState] = useState<'loading' | 'ready' | 'error'>('loading')
  const [version, setVersion] = useState(0)
  useEffect(() => {
    let active = true
    setState('loading')
    request<Catalog>('downloads').then(result => {
      if (!active) return
      setCatalog(result)
      setState('ready')
    }).catch(() => { if (active) setState('error') })
    return () => { active = false }
  }, [version])
  const retry = useCallback(() => setVersion(v => v + 1), [])
  return { ...catalog, state, retry }
}
export function sizeLabel(bytes: number) {
  return bytes < 1048576 ? `${Math.round(bytes / 1024)} KB` : `${(bytes / 1048576).toFixed(1)} MB`
}
