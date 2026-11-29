import {
  Dispatch, SetStateAction, useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore,
} from 'react'
import {
  AllCommunityModule,
  ClientSideRowModelModule,
  ColDef,
  GridApi,
  GridOptions,
  IDetailCellRendererParams,
  ModuleRegistry, RowClassParams,
} from 'ag-grid-community'

import 'ag-grid-community/styles/ag-grid.css'
import 'ag-grid-community/styles/ag-theme-quartz.css'
// @ts-expect-error -- legacy, see TODO
import type { RowSelectedEvent, SelectionChangedEvent } from 'ag-grid-community/dist/types/src/events'
import {Add, COPY, Edit, EditRow, fetchListAndSynchRowData, Get} from './CrudController.ts'
import { MASTERFILE } from './Menu.tsx'
import iwsStore from '../utils/Store.tsx'
import { formEnum } from '../utils/FormEnum.tsx'
import {ILine, IFmodule, IModule, IWSTransaction} from '../Models.ts'
import { SaveProps, UseTransactionFormResult } from '../Props.ts'
import useForm from './useForm.ts'
import { TFunction } from 'i18next'
import { templateNames } from '../utils/XlsUtils.ts'

ModuleRegistry.registerModules([AllCommunityModule, ClientSideRowModelModule])

// ── Empty-line helpers ────────────────────────────────────────────────────
/** A value is "empty" if undefined, null, or '' */
const isEmpty = (v: unknown): boolean =>
  v === undefined || v === null || v === ''

/**
 * Finds the first line that is empty on at least one of the given fields.
 * Preferentially returns a row that's empty on *all* provided fields
 * (the "fresh blank line"), falling back to any row empty on one field.
 */
const isDeleted = (l: any): boolean =>
  l?.transid === BigInt(-2) || String(l?.transid) === '-2'

const findReusableEmptyLineIndex = <L,>(
  lines: L[] | undefined,
  fields: (keyof L)[]
): number => {
  if (!lines || lines.length === 0) return -1
  const allEmpty = lines.findIndex(
    (l) => !isDeleted(l) && fields.every((f) => isEmpty((l as any)?.[f]))
  )
  if (allEmpty !== -1) return allEmpty
  return lines.findIndex(
    (l) => !isDeleted(l) && fields.some((f) => isEmpty((l as any)?.[f]))
  )
}

const useTransactionForm = <
  T extends IWSTransaction<L>,
  L extends ILine>(
  current_: T,
  initialLine: L,
  currentLine: L,
  setCurrentLine: Dispatch<SetStateAction<L>>,
  rowData: T[],
  setRowData: Dispatch<SetStateAction<T[]>>,
  model: number
): [UseTransactionFormResult<T, ILine>] => {
  // ── 1. useForm + all state hooks (unconditional) ────────────────────────
  const [{ profile, selected, language, handleLanguageChange, modelid, module_ }] = useForm()
  const { token, company, currency } = profile

  const [, setDisable] = useState(true)
  const [current, setCurrent] = useState<T>(current_)
  const [rows, setRows] = useState<bigint[]>([])
  const [copyFromTransaction, setCopyFromTransaction] = useState<T[]>([])
  const [isFetching, setIsFetching] = useState(false)
  const [gridApi, setGridApi] = useState<GridApi>()

  const initRef = useRef(false)
  const handleKeyPressRef = useRef<(e: KeyboardEvent) => void>(() => {})

  const module_modelid = formEnum.MODULE
  const fmodule_modelid = formEnum.FMODULE
  const modifyUrl = selected
  // Guard against module_ being undefined on first render
  const ctx = module_?.ctx ? `${module_.ctx}/${modelid}/${company}` : ''
  const module_ctx = `${MASTERFILE.module}/${module_modelid}/${company}`
  const fmodule_ctx = `${MASTERFILE.fmodule}/${fmodule_modelid}/${company}`
  const zIndex = 99999
  const EXPORT_FILE_EXTENSION = 'xlsx'

  const currentRef = useRef<T>(current)
  useEffect(() => { currentRef.current = current }, [current])

  // ── 2. Reactive read of fmodule (replaces local state + subscription) ──
  const snapshot = useSyncExternalStore(
    iwsStore.subscribeSimple,
    iwsStore.getRawMap,
    iwsStore.getRawMap
  )

  const fmodule = useMemo<IFmodule[]>(() => {
    const inner = snapshot.get(fmodule_modelid)
    return inner ? (Array.from(inner.values()) as IFmodule[]) : []
  }, [snapshot, fmodule_modelid])

  // ── 3. Initial load ─────────────────────────────────────────────────────
  useEffect(() => {
    if (!token) return

    if (!initRef.current) {
      const cached = iwsStore.getRawMap().get(current_.modelid)
      if (cached && cached.size > 0) {
        setRowData(Array.from(cached.values()) as unknown as T[])
      }
      initRef.current = true
    }

    const snap = iwsStore.getRawMap()

    const tryFetch = <X,>(mId: number, url: string) => {
      const inner = snap.get(mId)
      if (!inner || inner.size === 0) {
        Get(url, token, mId, (() => {}) as Dispatch<SetStateAction<X[]>>)
      }
    }

    tryFetch<IFmodule>(fmodule_modelid, fmodule_ctx)
    tryFetch<IModule>(module_modelid, module_ctx)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [token, company, current_.modelid, fmodule_ctx, module_ctx, fmodule_modelid, module_modelid])

  /**
   * A line is "blank" if its key field is empty and it was never persisted.
   * Deleted lines (transid = -2) are excluded — they must reach the server.
   */
  const isBlankLine = (l: any): boolean => {
    if (String(l?.transid) === '-2') return false           // deleted — keep
    const blankArticle = isEmpty(l?.article)
    const blankAccount = isEmpty(l?.account) && isEmpty(l?.oaccount)
    return blankArticle && blankAccount
  }

  const stripBlankLines = <T extends { lines?: any[] }>(tx: T): T => {
    if (!Array.isArray(tx?.lines)) return tx
    const lines = tx.lines.filter((l) => !isBlankLine(l))
    return { ...tx, lines }
  }

  const buildPostCall = (
    ids: bigint[],
    current: IWSTransaction<ILine>,
    modifyUrl: string,
    token: string,
    setCurrent: Dispatch<SetStateAction<IWSTransaction<ILine>>>
  ) => {
    if (!current) return
    const idsToUse = ids?.length > 0 ? ids.join('*') : [current?.id]
    console.log('idsToUse', idsToUse)
    const url_ = `${modifyUrl}/post/${idsToUse}/${current?.modelid}/${current?.company}`
    console.log('url_', url_)
    fetchListAndSynchRowData<IWSTransaction<ILine>>(url_, token
      , setCurrent as Dispatch<SetStateAction<IWSTransaction<ILine>>>
      , setRowData as  Dispatch<SetStateAction<IWSTransaction<ILine>[]>>)
  }

  const callSubmitPost = (
    event: any,
    modifyUrl: string,
    token: string,
    current: IWSTransaction<ILine>,
    setCurrent: Dispatch<SetStateAction<IWSTransaction<ILine>>>,
    rows: bigint[]
  ) => {
    event.preventDefault()
    buildPostCall(rows, current, modifyUrl, token, setCurrent)
  }

  const submitPost = (event: any) =>
    callSubmitPost(event, module_?.ctx ?? modifyUrl, token, current,
      setCurrent as Dispatch<SetStateAction<IWSTransaction<ILine>>>, rows)

  const submitAdd = (event: any) => {
    event.preventDefault()
    const latest = currentRef.current
    const row = stripBlankLines({ ...latest, modelid: model, company })
    Add(modifyUrl, token, row, rowData, setRowData, setCurrent)
  }

  const syncRowData = (nextCurrent: T) => {
    setRowData((prev) => {
      const idx = prev.findIndex((r) => String(r.id) === String(nextCurrent.id))
      if (idx < 0) return prev
      const next = [...prev]
      next[idx] = nextCurrent
      return next
    })
  }
  /**
   * Add or reuse a line.
   *
   * - If the current transaction is a `Transaction` (has `article` lines):
   *   reuse the first line whose `article` is empty.
   * - If the current transaction is a `Financials` (has `account`/`oaccount` lines):
   *   reuse the first line whose `account` AND `oaccount` are both empty
   *   (the "blank line"), or, failing that, the first line empty on either.
   *
   * This guarantees at most one blank line per form.
   */
  const addLine = (line: L, setCurrentFn: Dispatch<SetStateAction<T>>) => {
    // console.log('addLine', line)
    // console.log('currentRef', currentRef.current)
    setCurrentFn((prevCurrent: T) => {
      if (!prevCurrent) return prevCurrent

      const dx: T = { ...prevCurrent }
      const existingLines: L[] = Object.prototype.hasOwnProperty.call(dx, 'lines')
        ? [...(dx.lines ?? [])]
        : []

      const isFinancialsLine = 'account' in (line as any) || 'oaccount' in (line as any)
      const emptyFields: (keyof L)[] = isFinancialsLine
        ? (['account', 'oaccount'] as (keyof L)[])
        : (['article', 'vatCode'] as (keyof L)[])

      const emptyIdx = findReusableEmptyLineIndex(existingLines, emptyFields)

      if (emptyIdx !== -1) {
        const merged: L = {
          ...existingLines[emptyIdx],
          ...line,
          company: existingLines[emptyIdx].company ?? company,
          modelid: existingLines[emptyIdx].modelid ?? prevCurrent.modelid,
        }
        existingLines[emptyIdx] = merged
        dx.lines = existingLines
        setCurrentLine({ ...merged })
        syncRowData(dx)
        console.log('currentRefX', currentRef.current)
        return dx
      }

      const newLine: L = {
        ...line,
        id: BigInt(-1),
        transid: prevCurrent?.id,
        company,
        modelid: prevCurrent.modelid,
      }

      if (Object.prototype.hasOwnProperty.call(dx, 'lines')) {
        dx.lines = [...(dx.lines ?? []), newLine]
      } else {
        dx['lines'] = [{ ...newLine }]
      }
      setCurrentLine({ ...newLine })
      syncRowData(dx)
      return dx
    })
  }

  const onNewLine = () => addLine(initialLine, setCurrent)
  const callSubmitEdit = async (
    event: any,
    modifyUrl: string,
    token: string,
    //current: T,
    setCurrent: Dispatch<SetStateAction<T>>,
    data: T[],
    submitAdd: (arg: any) => void
  ) => {
    event.preventDefault()
    const latest = currentRef.current
    const row = stripBlankLines({ ...latest})
    try {
      if (BigInt(row?.id ?? 0) > 0n) {
        const updated = await Edit(modifyUrl, token, row)
        if (!updated) return
        const index = data.findIndex(
          (obj: T) => String(obj?.id) === String(updated?.id)
        )
        if (index >= 0) {
          const newList = [...data]
          newList[index] = updated
          setRowData(newList)
        }
        setCurrent(updated)
      } else {
        submitAdd(event)
      }
    } catch (error) {
      console.error('Edit failed', error)
    }
  }

  const submitEdit = (event: any) =>
    callSubmitEdit(event, modifyUrl, token, setCurrent, rowData, submitAdd)

  const callSubmitCancel = async (
    event: any,
    _ctx: string,
    token: string,
    current: T,
    data: T[]
  ) => {
    event.preventDefault()
    const url_ = _ctx.replace('ltr', 'cancelnLtr')
    let updated: T
    if (BigInt(current.id ?? 0) > 0n) {
      updated = await Edit(url_, token, current)
    } else {
      updated = current
    }
    const index = data.findIndex(
      (obj: T) => String(obj?.id) === String(updated?.id)
    )
    if (index >= 0) {
      const newList = [...data]
      newList[index] = updated
      setRowData(newList)
    }
    return updated
  }

  const submitCancel = (event: any) =>
    callSubmitCancel(event, ctx || modifyUrl, token, current, rowData)

  const buildRemovedLine = (current: T, currentLine: L): T => {
    const dx: T = { ...current }
    if (!Object.prototype.hasOwnProperty.call(dx, 'lines')) dx['lines'] = []
    const idx = dx.lines.findIndex(
      (obj: ILine) => String(obj?.id) === String(currentLine?.id)
    )
    if (idx >= 0) dx.lines[idx] = { ...currentLine, transid: BigInt(-2) }
    return dx
  }

  const onDeleteLine = async (event: any) => {
    event.preventDefault()
    const dx = buildRemovedLine(current, currentLine)
    setCurrent(dx)
    gridApi?.applyTransaction({ remove: [currentLine] })

    let updated: T = dx
    if (BigInt(dx.id ?? 0) > 0n) {
      const fromServer = await Edit(modifyUrl, token, dx)
      if (fromServer) updated = fromServer
    }
    setCurrent(updated)
    syncRowData(updated)
  }

  const reload = () => {
    iwsStore.deleteByModelId(current.modelid)
    Get(ctx, token, current.modelid, setRowData)
  }

  const initAdd = () => {
    setDisable(false)
    const newLine = { ...initialLine, modelid: model, company }
    const currentN = { ...current_, modelid: model, lines: [newLine] }
    const newRow: T = { ...currentN, company, currency }
    setCurrentLine(newLine)
    EditRow(newRow, true, setCurrent)
  }

  const copyCall = async (id: bigint, event: any) => {
    setDisable(false)
    const eventx: string[] = event.toString().split(' ')
    const modelidFrom = parseInt(eventx[1])
    const url = `${modifyUrl}x/${id}/${modelidFrom}/${model}/${company}`
    const record = await COPY(url, token, rowData, setRowData, setCurrent)
    setCurrent(record)
  }

  const onSelectionChanged = (event: SelectionChangedEvent<T>) => {
    // Get the data array of all currently selected rows
    const selectedRows: T [] = event.api.getSelectedRows();

    // Extract all IDs (note conversion to string to handle bigint)
    const selectedIds = selectedRows.map(row => row.id as bigint);

    console.log('All selected IDs:', selectedIds);
    setRows(selectedIds)

    // If you still need to update current/currentLine, you can get the "last selected row" from the array
    if (selectedRows.length > 0) {
      // Note: The order of getSelectedRows() is not guaranteed to be the order of user clicks
      // If you need the "last selected row", you need to maintain it yourself (see below)
      const transaction: T = selectedRows[selectedRows.length - 1];
      //console.log('lastSelected:', transaction);
      const line = transaction?.lines?.length > 0 ? transaction.lines[0] : initialLine
      setCurrentLine(line as L)
      setCurrent(prev =>
        String(prev?.id) === String(transaction?.id) ? prev : transaction
      )
      // ... subsequent logic
    }
  };
  const handleKeyPress = (event: KeyboardEvent) => {
    switch (event.keyCode) {
      case 112: submitEdit(event); return
      case 113: onNewLine(); return
      case 114: reload(); return
      default: return
    }
  }

  useEffect(() => {
    handleKeyPressRef.current = handleKeyPress
  })

  useEffect(() => {
    const listener = (e: KeyboardEvent) => handleKeyPressRef.current(e)
    document.addEventListener('keydown', listener)
    return () => document.removeEventListener('keydown', listener)
  }, [])

  const sheetName = 'Sheet1'
  const exportFileName = useCallback(() => {
    const filenames_ = templateNames(current, fmodule)
    const filename1 = filenames_[0].split('.')[0]
    const filename2 = filenames_[1].split('.')[0]
    const names: [string, string] = [
      `${filename1}.${EXPORT_FILE_EXTENSION}`,
      `${filename2}.${EXPORT_FILE_EXTENSION}`,
    ]
    return names
  }, [current, fmodule])

  const saveProps: SaveProps<L> = {
    fileNames: exportFileName(),
    sheetName,
    data: current?.lines ?? [],
  }

  const gridOptions = (
    columnDefs: (t: TFunction<'transalation', undefined>, locale: string, currency: string) => ColDef[],
    locale: string,
    currency: string,
    lineColumnDefs: (t: TFunction<'transalation', undefined>, locale: string, currency: string) => ColDef[],
    t: TFunction<'transalation', undefined>
  ): GridOptions<T> => {
    return {
      rowStyle: { background: 'lightBlue' },
      getRowStyle: (params: RowClassParams<T>) => {
        if (params.node.rowIndex !== null && params.node.rowIndex % 2 === 0) {
          return { background: '#fff9e6' };
        }
        return undefined;
      },

      defaultColDef: {
        resizable: true,
        editable: false,
        flex: 1,
        filter: true,
      },
      rowHeight: 20,
      rowSelection: {
        mode: 'multiRow',
        checkboxes: true,
        copySelectedRows: true,
      },
      paginationPageSizeSelector: [5, 10, 20, 50],
      pagination: true,
      paginationPageSize: 10,
      detailRowAutoHeight: true,
      autoSizeStrategy: {
        type: 'fitGridWidth' as const,
      },
      columnDefs: columnDefs(t, locale, currency),
      detailCellRendererParams: {
        detailGridOptions: {
          getRowStyle: (params: RowClassParams<any>) => {
            if (params.node.rowIndex !== null && params.node.rowIndex % 2 === 0) {
              return { background: '#fff9e6' };
            }
            return undefined;
          },
          columnDefs: lineColumnDefs(t, locale, currency),
          defaultColDef: { flex: 1 },
        },
        getDetailRowData: (params: any) => {
          params.successCallback(params.data.lines);
        },
      } as IDetailCellRendererParams<T, L>,
    };
  };

  return [{
    language,
    fmodule,
    setFmodule: () => {},
    current,
    setCurrent,
    initAdd,
    reload,
    submitEdit,
    onSelectionChanged,
    onNewLine,
    copyFromTransaction,
    setCopyFromTransaction,
    onDeleteLine,
    submitCancel,
    submitPost,
    copyCall,
    setGridApi,
    templateName: templateNames,
    zIndex,
    handleLanguageChange,
    saveProps,
    modelid,
    isFetching,
    setIsFetching,
    gridOptions,
  }]
}

export default useTransactionForm
