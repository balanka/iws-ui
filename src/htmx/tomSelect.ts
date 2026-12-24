import TomSelect from 'tom-select'
import 'tom-select/dist/css/tom-select.default.min.css'

export function initTomSelect(root: ParentNode = document) {
  root.querySelectorAll<HTMLSelectElement>('select.compact-select').forEach((sel) => {
    if ((sel as any).tomselect) return

    const parent = sel.parentElement
    if (parent) parent.querySelectorAll(':scope > .ts-wrapper').forEach(w => w.remove())

    try {
      const ts = new TomSelect(sel, {
        maxOptions: null,
        maxItems: 1,
        create: false,
        plugins: ['dropdown_input'],
        dropdownParent: 'body',
        onChange() {
          sel.dispatchEvent(new Event('change', { bubbles: true }))
        },
      })
      sel.classList.add('tomselected')
      sel.style.setProperty('display', 'none', 'important')
      ts.wrapper?.addEventListener('change', () =>
        sel.dispatchEvent(new Event('change', { bubbles: true }))
      )
    } catch (e) {
      console.error('[initTomSelect] failed', sel.id, e)
    }
  })
}

document.body.addEventListener('htmx:afterSwap', () => initTomSelect(document))
document.body.addEventListener('htmx:load',      () => initTomSelect(document))
