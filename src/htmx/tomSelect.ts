import TomSelect from 'tom-select'
import 'tom-select/dist/css/tom-select.default.min.css'

export function initTomSelect(root: ParentNode = document) {
  root.querySelectorAll<HTMLSelectElement>('select.compact-select').forEach((sel) => {
    // Already wrapped — ensure the original stays hidden and skip.
    if ((sel as any).tomselect) {
      sel.classList.add('tomselected')
      sel.style.setProperty('display', 'none', 'important')
      return
    }

    // Remove any leftover .ts-wrapper sibling (from a previous incarnation).
    const parent = sel.parentElement
    if (parent) {
      parent.querySelectorAll(':scope > .ts-wrapper').forEach((w) => w.remove())
    }

    try {
      new TomSelect(sel, {
        maxOptions: null,
        maxItems: 1,
        create: false,
        plugins: ['dropdown_input'],
        dropdownParent: 'body',
      })
    } catch (e) {
      console.error('[initTomSelect] failed', sel.id, e)
    }

    sel.classList.add('tomselected')
    sel.style.setProperty('display', 'none', 'important')
  })
}
