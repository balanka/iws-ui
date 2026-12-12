// CommonHtmxToolbar.tsx

import { useTranslation } from 'react-i18next'
import {CFormSelect, CTooltip} from '@coreui/react-pro'
import IconButton from '@mui/material/IconButton'
import AddBoxIcon from '@mui/icons-material/AddBox'
import SaveIcon from '@mui/icons-material/Save'
import EditSquareIcon from '@mui/icons-material/EditSquare'
import FilterListIcon from '@mui/icons-material/FilterList'
import ListIcon from '@mui/icons-material/List'
import PrintIcon from '@mui/icons-material/Print'
import SearchIcon from '@mui/icons-material/Search'
import ArrowCircleDownIcon from '@mui/icons-material/ArrowCircleDown'
import CheckCircleOutlineIcon from '@mui/icons-material/CheckCircleOutline'
import { useSelection } from './SelectionContext'
import {languages} from "../form/common/languages.ts";

interface CommonHtmxToolbarProps {
  /** Route prefix, e.g. "account" or "article". */
  prefix: string
  /** Form element id (e.g. "account-form"). Used by Save and Create. */
  formId: string
  /** Model id used by the Create button. */
  modelid: number
  /** Company code. */
  company: string
}

const DensitySelect = () => (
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
)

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

export const CommonHtmxToolbar = ({
                                    prefix,
                                    formId,
                                    modelid,
                                    company,
                                  }: CommonHtmxToolbarProps) => {
  const { t, i18n } = useTranslation()
  const { selectedIds, clearSelection } = useSelection()

  const ajax = (
    method: string,
    targetUrl: string,
    target: string,
    swap = 'outerHTML'
  ): Promise<void> =>
    new Promise((resolve, reject) => {
      const htmx = window.htmx
      if (!htmx) return resolve()

      const el = document.querySelector(target)
      if (!el) return resolve()

      const done = (ev: Event) => {
        const detail = (ev as CustomEvent).detail
        cleanup()
        if (detail?.successful === false) reject(detail)
        else resolve()
      }
      const fail = (ev: Event) => {
        cleanup()
        reject((ev as CustomEvent).detail)
      }
      const cleanup = () => {
        el.removeEventListener('htmx:afterRequest', done)
        el.removeEventListener('htmx:responseError', fail)
        el.removeEventListener('htmx:sendError', fail)
      }

      el.addEventListener('htmx:afterRequest', done)
      el.addEventListener('htmx:responseError', fail)
      el.addEventListener('htmx:sendError', fail)

      ;(htmx.ajax as any)(method, targetUrl, { target, swap })
    })

  const clickFragmentButton = (id: string) => {
    const el = document.getElementById(id)
    if (el) (el as HTMLElement).click()
  }

  const onPost = async () => {
    const idsPart = selectedIds.length > 0 ? selectedIds.join('*') : 'all'
    await ajax(
      'PUT',
      `/html/${prefix}/post/${idsPart}/${modelid}/${company}`,
      `#${formId}`
    )
    clearSelection()
  }

  const onExport = () => {
    if (selectedIds.length === 0) return
    window.open(
      `/html/${prefix}/export?ids=${selectedIds.join(',')}&modelid=${modelid}&company=${company}`,
      '_blank'
    )
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      {/* Selection count badge — visible only when something is selected */}
      {/* Language selector */}
      <CFormSelect
        style={{ height: 25, width: 100, fontSize: 10 }}
        value={i18n.language}
        onChange={(e) => {
          const lang = e.target.value;
          i18n.changeLanguage(lang)
          document.cookie = `locale=${lang}; path=/; max-age=31536000`; // Set cookie for Scala backend
          // Safely access HTMX from the window object and trigger the event on the body
          const htmx = (window as any).htmx;
          if (htmx) {
            htmx.trigger(document.body, 'reload-language');
          }
        }
        }
      >
        {languages.map((item) => (
          <option key={item.id} value={item.id}>
            {item.name}
          </option>
        ))}
      </CFormSelect>
      <span
        title="Selected rows"
        style={{
          fontSize: 11,
          fontWeight: 600,
          color: '#1976d2',
          background: '#e3f2fd',
          borderRadius: 9,
          padding: '1px 7px',
          minWidth: 18,
          textAlign: 'center',
          display: selectedIds.length > 0 ? 'inline-block' : 'none',
          userSelect: 'none',
        }}
      >
        {selectedIds.length}
      </span>

      <ToolbarButton
        tooltip="Create"
        onClick={() =>
          ajax(
            'GET',
            `/html/${prefix}/new-form/${modelid}/${company}`,
            `#${formId}`
          )
        }
        icon={<AddBoxIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Edit"
        onClick={() => clickFragmentButton('toggle-edit-btn')}
        icon={<EditSquareIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Save"
        onClick={() =>
          (document.getElementById(formId) as HTMLFormElement)?.requestSubmit()
        }
        icon={<SaveIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.transaction.post')}
        onClick={onPost}
        icon={<CheckCircleOutlineIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Reload"
        onClick={() => clickFragmentButton('reload-btn')}
        icon={<FilterListIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Toggle list"
        onClick={() => clickFragmentButton('hide-list-btn')}
        icon={<ListIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Search"
        onClick={() => clickFragmentButton('toggle-search-btn')}
        icon={<SearchIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Print"
        onClick={() => (window as any).iwsPrintForm?.(prefix)}
        icon={<PrintIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip={t('toolTip.common.export')}
        onClick={onExport}
        disabled={selectedIds.length === 0}
        icon={<ArrowCircleDownIcon fontSize="small" />}
      />
      <DensitySelect />
    </div>
  )
}
