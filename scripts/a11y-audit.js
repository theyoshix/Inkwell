// Accessibility audit: paste into the browser console (npm run dev, or the
// app's devtools) in each view, the inspector and each dialog. Lists
// unnamed controls, fields named only by a placeholder, clickable things Tab
// can't reach, and images without alt. Empty lists mean nothing was found.
// See docs/guides/ui-and-theming.md, "Screen readers and the keyboard".
(() => {
  const visible = (el) => { const r = el.getBoundingClientRect(); const cs = getComputedStyle(el); return r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && !el.closest('[aria-hidden="true"], [inert]') }
  const name = (el) => {
    const label = el.getAttribute('aria-label') || (el.getAttribute('aria-labelledby') || '').split(' ').map((id) => document.getElementById(id)?.textContent || '').join(' ')
    if (label.trim()) return label.trim()
    if (el.id) { const l = document.querySelector(`label[for="${el.id}"]`); if (l?.textContent.trim()) return l.textContent.trim() }
    const wrap = el.closest('label'); if (wrap && wrap !== el && wrap.textContent.trim()) return wrap.textContent.trim()
    if (el.getAttribute('title')) return el.getAttribute('title')
    if (el.tagName === 'INPUT' && el.placeholder) return '(placeholder) ' + el.placeholder
    const t = [...el.childNodes].map((n) => n.nodeType === 3 ? n.textContent : (n.getAttribute?.('aria-hidden') === 'true' ? '' : n.textContent)).join('').trim()
    return t || (el.querySelector('img[alt]')?.alt ?? '')
  }
  const desc = (el) => `${el.tagName.toLowerCase()}${el.className && typeof el.className === 'string' ? '.' + el.className.split(' ').filter(Boolean).slice(0, 2).join('.') : ''}${el.dataset.tip ? ` [tip: ${el.dataset.tip.slice(0, 40)}]` : ''}`
  const out = { unnamed: [], placeholderOnly: [], clickableNotFocusable: [], imgNoAlt: [] }
  for (const el of document.querySelectorAll('button, a[href], input, textarea, [role=button], [role=tab], [role=menuitem], [role=switch], [role=checkbox], [role=radio], [role=combobox], [role=slider], [contenteditable=true]')) {
    if (!visible(el)) continue
    const n = name(el)
    if (!n) out.unnamed.push(desc(el))
    else if (n.startsWith('(placeholder)')) out.placeholderOnly.push(desc(el) + ' ' + n)
  }
  // Clickable-looking things (pointer cursor) that the keyboard can't reach.
  for (const el of document.querySelectorAll('div, span, li, svg, img, i')) {
    if (!visible(el) || getComputedStyle(el).cursor !== 'pointer') continue
    if (el.closest('button, a, [tabindex], [role=button], [role=tab], [role=menuitem], [role=option], label, .react-flow__node')) continue
    if (el.parentElement && getComputedStyle(el.parentElement).cursor === 'pointer' && !el.parentElement.matches('body')) continue
    out.clickableNotFocusable.push(desc(el))
  }
  for (const img of document.querySelectorAll('img')) if (visible(img) && !img.hasAttribute('alt')) out.imgNoAlt.push(desc(img))
  for (const k of Object.keys(out)) out[k] = [...new Set(out[k])]
  return out
})()
