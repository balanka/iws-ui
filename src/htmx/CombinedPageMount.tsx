import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react'
import { useParams } from 'react-router-dom'
import { useDispatch, useSelector } from 'react-redux'
import { CHeaderToggler, CSpinner } from '@coreui/react-pro'
import { IoMdMenu } from 'react-icons/io'
import { CardShell } from './CardShell'
import { SelectionProvider } from './SelectionContext'
import {useTranslation} from "react-i18next";

interface CombinedPageMountProps {
  prefix: string
  title: string
  routeParams?: string[]
  loadingLabel?: string
  toolbar?: ReactNode
  children?: ReactNode
  headerStyle?: CSSProperties
  defaultCompany?: string
}

const CombinedPageMount = ({
                             prefix,
                             title,
                             routeParams = ['id'],
                             loadingLabel = 'Loading…',
                             toolbar,
                             children,
                             headerStyle,
                             defaultCompany = '1000',
                           }: CombinedPageMountProps) => {
  const { t } = useTranslation()
  const params = useParams<Record<string, string>>()
  const dispatch = useDispatch()
  const sidebarShow = useSelector((state: any) => state.sidebarShow)
  const [selectedIds, setSelectedIds] = useState<string[]>([])
  const selectedRef = useRef(selectedIds)
  useEffect(() => {
    selectedRef.current = selectedIds
  }, [selectedIds])

  const segments = routeParams.map((name) => params[name] ?? '').filter(Boolean)
  const baseSegment = routeParams.length > 1 ? routeParams[0] : 'id'
  const firstValue = params[baseSegment] ?? params.id ?? params.company ?? defaultCompany
  const url = `/html/${prefix}-combined/${segments.length > 1 ? segments.join('/') : firstValue}`

  const mountId = `${prefix}-combined-htmx-mount`
  const cardTitleId = `${prefix}-card-title`

  // ── Selection API ────────────────────────────────────────────────────────
  const selectAll = useCallback((ids: string[]) => {
    setSelectedIds((prev) => Array.from(new Set([...prev, ...ids])))
  }, [])

  const deselectAll = useCallback((ids: string[]) => {
    setSelectedIds((prev) => {
      const drop = new Set(ids)
      return prev.filter((id) => !drop.has(id))
    })
  }, [])

  const clearSelection = useCallback(() => setSelectedIds([]), [])

  const isSelected = useCallback(
    (id: string) => selectedRef.current.includes(id),
    []
  )

  const toggle = useCallback((id: string) => {
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    )
  }, [])

  // ── HTMX Initialization ──────────────────────────────────────────────────
  useEffect(() => {
    if (!window.htmx) return
    const root = document.getElementById(mountId)
    if (root) window.htmx.process(root)
  }, [url, mountId])

  // ── Bulletproof Sync & Direct Listeners ──────────────────────────────────
  useEffect(() => {
    const root = document.getElementById(mountId)
    if (!root) return

    const syncUI = () => {
      // 1. Sync Row Checkboxes
      root.querySelectorAll<HTMLInputElement>('input.row-select').forEach((cb) => {
        const id = cb.dataset.rowId ?? ''
        const isSelected = selectedIds.includes(id)
        cb.checked = isSelected
        const tr = cb.closest('tr')
        if (tr) tr.classList.toggle('row-selected', isSelected)
      })

      // 2. Sync Header Checkbox
      const allCb = root.querySelector<HTMLInputElement>('input.row-select-all')
      if (allCb) {
        const rowCbs = Array.from(root.querySelectorAll<HTMLInputElement>('input.row-select'))
        const selectedOnPage = rowCbs.filter((cb) => selectedIds.includes(cb.dataset.rowId ?? '')).length
        allCb.checked = rowCbs.length > 0 && selectedOnPage === rowCbs.length
        allCb.indeterminate = selectedOnPage > 0 && selectedOnPage < rowCbs.length
      }
    }

    syncUI()

    // 3. Direct Change Listeners
    const handleRowChange = (e: Event) => {
      const cb = e.target as HTMLInputElement
      const id = cb.dataset.rowId
      if (!id) return
      if (cb.checked) selectAll([id])
      else deselectAll([id])
    }

    const handleAllChange = (e: Event) => {
      const cb = e.target as HTMLInputElement
      const table = cb.closest('table')
      if (!table) return
      const currentIds = Array.from(table.querySelectorAll<HTMLInputElement>('input.row-select'))
        .map((input) => input.dataset.rowId)
        .filter(Boolean) as string[]

      if (cb.checked) selectAll(currentIds)
      else deselectAll(currentIds)
    }

    const attachListeners = () => {
      root.querySelectorAll('input.row-select').forEach((cb) => {
        cb.removeEventListener('change', handleRowChange)
        cb.addEventListener('change', handleRowChange)
      })
      const allCb = root.querySelector('input.row-select-all')
      if (allCb) {
        allCb.removeEventListener('change', handleAllChange)
        allCb.addEventListener('change', handleAllChange)
      }
    }

    attachListeners()

    // 4. Click Handlers (Header Padding & Row Body)
    const handleHeaderClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      const th = target.closest('th.th-select')

      if (th && !target.matches('input.row-select-all')) {
        const cb = th.querySelector('input.row-select-all') as HTMLInputElement
        if (cb) cb.click()
      }
    }

    const handleRowClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement
      // Explicitly ignore clicks on the sorting links
      if (target.closest('.daisy-table-sort')) return
      if (target.closest('a, button, input, select, textarea, label')) return

      const tr = target.closest('tr[data-row-id]')
      if (!tr) return
      const cb = tr.querySelector<HTMLInputElement>('input.row-select')
      if (cb) cb.click()
    }

    root.addEventListener('click', handleHeaderClick, false)
    root.addEventListener('click', handleRowClick, false)

    // 5. Re-attach on HTMX swaps
    const observer = new MutationObserver(() => {
      // Wrap in rAF so HTMX finishes its internal processing first
      requestAnimationFrame(() => {
        syncUI()
        attachListeners()
      })
    })
    observer.observe(root, { childList: true, subtree: true })

    return () => {
      observer.disconnect()
      root.removeEventListener('click', handleHeaderClick, false)
      root.removeEventListener('click', handleRowClick, false)
      root.querySelectorAll('input.row-select').forEach((cb) => cb.removeEventListener('change', handleRowChange))
      const allCb = root.querySelector('input.row-select-all')
      if (allCb) allCb.removeEventListener('change', handleAllChange)
    }
  }, [selectedIds, url, mountId, selectAll, deselectAll])

  const headerLeft = (
    <>
      <CHeaderToggler onClick={() => dispatch({ type: 'set', sidebarShow: !sidebarShow })}>
        <IoMdMenu size={20} />
      </CHeaderToggler>
      <strong id={cardTitleId}>{t(title, title)}</strong>
    </>
  )

  return (
    <SelectionProvider
      value={{ selectedIds, selectAll, deselectAll, toggle, clearSelection, isSelected }}
    >
      <CardShell headerStyle={headerStyle} headerLeft={headerLeft} headerRight={toolbar}>
        <div className="htmx-daisy">
          <style>{`
            #${mountId} .htmx-toolbar { display: none !important; }
          `}</style>

          {children}

          <div
            key={url}
            id={mountId}
            hx-get={url}
            hx-trigger="load, reload-language from:body"
            hx-swap="innerHTML"
            hx-target="this"
          >
            <div className="text-center py-5">
              <CSpinner color="primary" />
              <div className="mt-2 text-body-secondary">{loadingLabel}</div>
            </div>
          </div>
        </div>
      </CardShell>
    </SelectionProvider>
  )
}

export default CombinedPageMount
