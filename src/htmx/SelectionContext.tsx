
import { createContext, useContext } from 'react'

export interface SelectionContextValue {
  /** Current selected row ids (across all pages of this mount). */
  selectedIds: string[]
  /** Add ids (or toggle a single one). */
  selectAll: (ids: string[]) => void
  /** Remove ids. */
  deselectAll: (ids: string[]) => void
  /** Toggle one id. */
  toggle: (id: string) => void
  /** Drop the whole selection (e.g. after a successful post). */
  clearSelection: () => void
  /** Convenience predicate. */
  isSelected: (id: string) => boolean
}

const SelectionContext = createContext<SelectionContextValue | null>(null)

export const SelectionProvider = SelectionContext.Provider

export const useSelection = (): SelectionContextValue => {
  const ctx = useContext(SelectionContext)
  if (!ctx) {
    throw new Error('useSelection must be used inside <CombinedPageMount>')
  }
  return ctx
}
