// CommonHtmxToolbar.tsx

import { CTooltip } from '@coreui/react-pro'
import IconButton from '@mui/material/IconButton'
import AddBoxIcon from '@mui/icons-material/AddBox'
import SaveIcon from '@mui/icons-material/Save'
import EditSquareIcon from '@mui/icons-material/EditSquare'
import FilterListIcon from '@mui/icons-material/FilterList'
import ListIcon from '@mui/icons-material/List'
import PrintIcon from '@mui/icons-material/Print'
import SearchIcon from '@mui/icons-material/Search'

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


const ToolbarButton = ({ tooltip, onClick, icon }: any) => (
  <CTooltip content={tooltip} placement="top">
    <IconButton size="small" sx={{ height: 24, width: 24 }} onClick={onClick}>
      {icon}
    </IconButton>
  </CTooltip>
)

export const CommonHtmxToolbar = ({ prefix, formId, modelid, company }: CommonHtmxToolbarProps) => {
  const ajax = (method: string, targetUrl: string, target: string, swap = 'outerHTML') => {
    window.htmx?.ajax(method, targetUrl, { target, swap })
  }
  const clickFragmentButton = (id: string) => {
    const el = document.getElementById(id)
    if (el) (el as HTMLElement).click()
  }

  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 2 }}>
      <ToolbarButton
        tooltip="Create"
        onClick={() => ajax('GET', `/html/${prefix}/new-form/${modelid}/${company}`, `#${formId}`)}
        icon={<AddBoxIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Edit"
        onClick={() => clickFragmentButton('toggle-edit-btn')}
        icon={<EditSquareIcon fontSize="small" />}
      />
      <ToolbarButton
        tooltip="Save"
        onClick={() => (document.getElementById(formId) as HTMLFormElement)?.requestSubmit()}
        icon={<SaveIcon fontSize="small" />}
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
      <DensitySelect />
    </div>
  )
}
