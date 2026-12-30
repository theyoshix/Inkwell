import type { ReactNode } from 'react'
import { Icon, usePrefsStore } from '@/ui'

/**
 * A part of an entry's card that folds away under its heading. Whether it's
 * open is remembered for every card, so what's opened on one is open on the
 * next.
 */
export function DossierFold({ label, says, pref, children }: { label: string; says?: ReactNode; pref: 'cardDetails' | 'cardResearch'; children: ReactNode }) {
  const open = usePrefsStore((s) => s[pref])
  return (
    <section className="dossier-section dossier-fold" aria-label={label}>
      <h3>
        <button className="dossier-row dossier-fold-head" aria-expanded={open} onClick={() => usePrefsStore.getState().set({ [pref]: !open })}>
          <span>{label}</span>
          <span className="dossier-fold-says">{says}</span>
          <Icon name={open ? 'chevronUp' : 'chevronDown'} size={14} />
        </button>
      </h3>
      {open && <div className="dossier-fold-body">{children}</div>}
    </section>
  )
}
