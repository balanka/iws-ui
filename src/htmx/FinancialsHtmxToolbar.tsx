import { useCallback, useRef } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { CFormSelect, CTooltip } from '@coreui/react-pro'
import IconButton from '@mui/material/IconButton'
import KeyboardDoubleArrowUpIcon from '@mui/icons-material/KeyboardDoubleArrowUp'
import KeyboardDoubleArrowDownIcon from '@mui/icons-material/KeyboardDoubleArrowDown'
import ListIcon from '@mui/icons-material/List'
import AddBoxIcon from '@mui/icons-material/AddBox'
import SaveIcon from '@mui/icons-material/Save'
import CancelIcon from '@mui/icons-material/Cancel'
import FilterListIcon from '@mui/icons-material/FilterList'
import ExitToAppIcon from '@mui/icons-material/ExitToApp'
import AddCircleOutlineIcon from '@mui/icons-material/AddCircleOutline'
import RemoveCircleOutlineIcon from '@mui/icons-material/RemoveCircleOutline'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import DoneAllIcon from '@mui/icons-material/DoneAll'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import ArrowCircleDownIcon from '@mui/icons-material/ArrowCircleDown'
import ArrowCircleUpIcon from '@mui/icons-material/ArrowCircleUp'
import LocalPrintshopSharpIcon from '@mui/icons-material/LocalPrintshopSharp'

import { languages } from '../form/common/languages'
import { IFinancials } from '../Models.ts'
import { parseExcelToFinancials } from '../utils/FileImport'
import { useSelection } from './SelectionContext'

export interface FinancialsHtmxToolbarProps {
  /** Route prefix, e.g. "financials". */
  prefix: string
  /** Form element id inside the fragment, e.g. "financials-form". */
  formId: string
  /** Model id (used by the Create button). */
  modelid: number
  /** Company code. */
  company: string
  /** Optional: props for the Excel import (company, currency, masterfiles,
   *  onImportComplete). If omitted, the import button is disabled. */
  fileInputProps?: {
    company: string
    currency: string
    masterfiles: any[]
    onImportComplete?: (rows: IFinancials[]) => void
  }
}

const ToolbarButton = ({ tooltip, onClick, icon, disabled }: any) => (
  <CTooltip content={tooltip} placement="top">
    <IconButton
      size="small"
      sx={{ height: 24, width: 24 }}
      onClick={onClick}
      disabled={disabled}
    >
      {icon}
    </IconButton>
  </CTooltip>
)

export const FinancialsHtmxToolbar = ({
                                        prefix,
                                        formId,
                                        modelid,
                                        company,
                                        fileInputProps,
                                      }: FinancialsHtmxToolbarProps) => {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
  const fileInputRef = useRef<HTMLInputElement>(null)
  const { selectedIds, clearSelection } = useSelection()

  // ── HTMX helpers ───────────────────────────────────────────────────
  const ajax = (
    method: string,
    targetUrl: string,
    target: string,
    swap = 'outerHTML'
  ) => {
    window.htmx?.ajax(method, targetUrl, { target, swap })
  }


  const handleLanguageChange = (lang: string) => {
    // 1. Update React's UI instantly
    i18n.changeLanguage(lang)

    // 2. Set the cookie so the Scala backend uses the correct language dictionary
    document.cookie = `locale=${lang}; path=/; max-age=31536000; SameSite=Lax`

    // 3. Tell HTMX to reload the fragment
    const htmx = (window as any).htmx
    if (htmx) {
      htmx.trigger(document.body, 'reload-language')
    }
  }
  const clickFragmentButton = (id: string) => {
    const el = document.getElementById(id)
    if (el) (el as HTMLElement).click()
  }

  const formEl = () => document.getElementById(formId) as HTMLFormElement | null

  /** Read a hidden field value from the fragment form. */
  const readHidden = (name: string): string => {
    const f = formEl()
    if (!f) return ''
    const el = f.querySelector(`input[name="${name}"]`) as HTMLInputElement | null
    return el?.value ?? ''
  }

  // ── Actions ────────────────────────────────────────────────────────

  /** Add a new blank financials record. Requires a `new-form` endpoint
   *  (like /html/financials/new-form/:modelid/:company). */
  const onCreate = () => {
    ajax(
      'GET',
      `/html/${prefix}/new-form/${modelid}/${company}`,
      `#${formId}`
    )
  }

  /** Save the current form (PUT to /html/financials). */
  const onSave = () => {
    formEl()?.requestSubmit()
  }

  /** Cancel the current edit. Click the fragment's cancel button if it exists,
   *  otherwise fall back to a PUT to /html/financials/cancel. */
  const onCancel = () => {
    const btn = document.getElementById('cancel-btn')
    if (btn) {
      btn.click()
      return
    }
    const id = readHidden('id')
    ajax(
      'PUT',
      `/html/${prefix}/cancel/${id}/${modelid}/${company}`,
      `#${formId}`
    )
  }

  /** Post the current record. */
  const onPost = async () => {
    const idsPart = selectedIds.length > 0 ? selectedIds.join('*') : 'all'
    await ajax('PUT', `/html/${prefix}/post/${idsPart}/${modelid}/${company}`, `#${formId}`)
    clearSelection()
  }


  /** Post all rows (currently same endpoint as Post — wire to your
   *  batch endpoint once it exists). */
  const onPostAll = onPost   // "Post all" now means "Post selected or all unposted"

  /** Add a line to the active subgrid. Uses the global helper exposed by
   *  htmx-page-scripts.js. */
  const onAddLine = () => {
    ;(window as any).iwsAddLineToActiveGrid?.()
  }

  /** Remove the selected line from the active subgrid. */
  const onRemoveLine = () => {
    ;(window as any).iwsRemoveLineFromActiveGrid?.()
  }

  /** Print template 1 / 2. Uses the same global helper as the fragment. */
  const onPrint = (templateId: number) => {
    ;(window as any).iwsPrintForm?.(prefix, templateId)
  }

  /** Reload the whole combined fragment. */
  const onReload = () => {
    const mount = document.getElementById(`${prefix}-combined-htmx-mount-v2`)
    if (!mount) return
    const url =
      mount.getAttribute('hx-get') ?? `/html/${prefix}-combined/${company}`
    ajax('GET', url, `#${prefix}-combined-htmx-mount-v2`, 'innerHTML')
  }

  /** Export — call a global helper if you have one, or do nothing. */
  const onExport = () => {
    if (selectedIds.length === 0) {
      console.warn('No rows selected')
      return
    }
    window.open(
      `/html/${prefix}/export?ids=${selectedIds.join(',')}&modelid=${modelid}&company=${company}`,
      '_blank'
    )
  }

  // ── Excel import ───────────────────────────────────────────────────
  const onImport = useCallback(
    (e: React.ChangeEvent<HTMLInputElement>) => {
      const file = e.target.files?.[0]
      if (!file || !fileInputProps) return
      parseExcelToFinancials(file, fileInputProps)
        .then((result) => fileInputProps.onImportComplete?.(result))
        .catch((err) => console.error('Import failed:', err))
      e.target.value = ''
    },
    [fileInputProps]
  )
//style={{ , "box-sizing": 'border-box'}}
 // style={{display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap',  width: '100%'}}>

  // ── Render ─────────────────────────────────────────────────────────
  return (
    <div style={{display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap'}}>
      {/* Language selector */}
      <CFormSelect
        style={{ height: 25, width: 100, fontSize: 10 }}
        value={i18n.language}
        onChange={(e) => handleLanguageChange(e.target.value)}
      >
        {languages.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </CFormSelect>
      {/* count pill */}
      <span
        title="Selected rows"
        style={{
          fontSize: 11, fontWeight: 600, color: '#1976d2',
          background: '#e3f2fd', borderRadius: 9,
          padding: '1px 7px', minWidth: 18, textAlign: 'center',
          display: selectedIds.length > 0 ? 'inline-block' : 'none',
        }}>
         {selectedIds.length}
       </span>

      {/* Subgrid actions */}
      <ToolbarButton
        tooltip={t('toolTip.transaction.removeLine')}
        onClick={onRemoveLine}
        icon={<RemoveCircleOutlineIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.transaction.addLine')}
        onClick={onAddLine}
        icon={<AddCircleOutlineIcon fontSize="small" />}
      />

      {/* CRUD */}
      <ToolbarButton
        tooltip={t('toolTip.common.add')}
        onClick={onCreate}
        icon={<AddBoxIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.common.save')}
        onClick={onSave}
        icon={<SaveIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.common.canceln')}
        onClick={onCancel}
        icon={<CancelIcon fontSize="small" />}
      />

      {/* Workflow */}
      <ToolbarButton
        tooltip={t('toolTip.transaction.post')}
        onClick={onPost}
        icon={<CheckCircleOutlineIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.transaction.postAll')}
        onClick={onPostAll}
        icon={<DoneAllIcon fontSize="small" />}
      />

      {/* Print */}
      <ToolbarButton
        tooltip={t('toolTip.common.print')}
        onClick={() => onPrint(1)}
        icon={<PrintOutlined fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.common.print')}
        onClick={() => onPrint(2)}
        icon={<LocalPrintshopSharpIcon fontSize="small" />}
      />

      {/* Import / Export */}
      <ToolbarButton
        tooltip={t('toolTip.common.export')}
        onClick={() => fileInputRef.current?.click()}
        icon={<ArrowCircleUpIcon fontSize="small" />}
        disabled={!fileInputProps}
      />
      <ToolbarButton
        tooltip={t('toolTip.common.export')}
        onClick={onExport}
        icon={<ArrowCircleDownIcon fontSize="small" />}
      />

      {/* View */}
      <ToolbarButton
        tooltip={t('toolTip.common.load')}
        onClick={onReload}
        icon={<FilterListIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.common.table')}
        onClick={() => clickFragmentButton('hide-list-btn')}
        icon={<ListIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.common.form')}
        onClick={() => clickFragmentButton('hide-form-btn')}
        icon={
          false ? (
            <KeyboardDoubleArrowUpIcon fontSize="small" />
          ) : (
            <KeyboardDoubleArrowDownIcon fontSize="small" />
          )
        }
      />
      {/* Density */}
      <select
        className="form-select form-select-sm"
        style={{ width: 110, height: 24, fontSize: 11 }}
        defaultValue={
          document.documentElement.getAttribute('data-density') ?? 'compact'
        }
        onChange={(e) =>
          document.documentElement.setAttribute('data-density', e.target.value)
        }
      >
        <option value="xdense">Extra dense</option>
        <option value="compact">Compact</option>
        <option value="normal">Normal</option>
        <option value="spacious">Spacious</option>
      </select>

      {/* Exit */}
      <ToolbarButton
        tooltip={t('toolTip.common.exit')}
        onClick={() => navigate('/logout')}
        icon={<ExitToAppIcon fontSize="small" />}
      />

      {/* Hidden file input for import */}
      <input
        key="file-import-input"
        type="file"
        ref={fileInputRef}
        style={{ display: 'none' }}
        onChange={onImport}
        accept=".xlsx,.xls,.csv"
      />

    </div>
  )
}
