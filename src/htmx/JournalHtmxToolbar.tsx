//import { useCallback } from 'react'
import { useTranslation } from 'react-i18next'
import { useNavigate } from 'react-router-dom'
import { CFormSelect, CTooltip } from '@coreui/react-pro'
import IconButton from '@mui/material/IconButton'
import PlayArrowIcon from '@mui/icons-material/PlayArrow'
import DoneAllIcon from '@mui/icons-material/DoneAll'
import PrintOutlined from '@mui/icons-material/PrintOutlined'
import LocalPrintshopSharpIcon from '@mui/icons-material/LocalPrintshopSharp'
import ExitToAppIcon from '@mui/icons-material/ExitToApp'

import { languages } from '../form/common/languages'
//import { useSelection } from './SelectionContext'

export interface JournalHtmxToolbarProps {
  prefix: string            // e.g. "journal"
  formId: string            // e.g. "journal-query"
  modelid: number
  company: string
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

export const JournalHtmxToolbar = ({
                                     prefix,
                                     formId,
                                    // modelid,
                                    // company,
                                   }: JournalHtmxToolbarProps) => {
  const { t, i18n } = useTranslation()
  const navigate = useNavigate()
 // const { selectedIds } = useSelection()

  const handleLanguageChange = (lang: string) => {
    i18n.changeLanguage(lang)
    document.cookie = `locale=${lang}; path=/; max-age=31536000; SameSite=Lax`
    const htmx = (window as any).htmx
    if (htmx) htmx.trigger(document.body, 'reload-language')
  }

  /** Fire the query form's hx-get (re-loads the journal list) */
  const onRun = () => {
    const form = document.getElementById(formId) as HTMLFormElement | null
    if (!form) return
    const htmx = (window as any).htmx
    if (htmx) htmx.trigger(form, 'submit')
  }

  /** Run for all accounts / whole company range — clears the account filter
   *  and fires the query. If your server has a separate "run all" endpoint,
   *  replace the fetch below with a direct htmx.ajax call. */
  const onRunAll = () => {
    const acc = document.getElementById(`${formId}-account`) as HTMLSelectElement | null
    if (acc) acc.value = ''
    onRun()
  }

  const onPrint = (templateId: number) => {
    ;(window as any).iwsPrintForm?.(prefix, templateId)
  }

  const onExit = () => navigate('/logout')

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2, flexWrap: 'wrap' }}>
      <CFormSelect
        style={{ height: 25, width: 100, fontSize: 10 }}
        value={i18n.language}
        onChange={(e) => handleLanguageChange(e.target.value)}
      >
        {languages.map((item) => (
          <option key={item.id} value={item.id}>{item.name}</option>
        ))}
      </CFormSelect>

      <ToolbarButton
        tooltip={t('toolTip.transaction.run') ?? 'Run'}
        onClick={onRun}
        icon={<PlayArrowIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.transaction.runAll') ?? 'Run all'}
        onClick={onRunAll}
        icon={<DoneAllIcon fontSize="small" />}
      />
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
      <ToolbarButton
        tooltip={t('toolTip.common.exit')}
        onClick={onExit}
        icon={<ExitToAppIcon fontSize="small" />}
      />
    </div>
  )
}
