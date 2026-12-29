import {CommonHtmxToolbar} from './htmx/CommonHtmxToolbar'
import {FinancialsHtmxToolbar} from './htmx/FinancialsHtmxToolbar'
import { formEnum } from './utils/FormEnum.tsx'

interface HtmxRouteOptions {
  prefix: string
  title: string
  modelid: number
  formId?: string  //`${prefix}-form`
  toolbarKind?: 'common' | 'financials' | 'none'  // defaults to 'common'
  routeParams?: string[]
  company?: string
}

export type Route = { path: string, name?: string, element?: () => Promise<any> }

const htmxRoute = (opts: HtmxRouteOptions) => {
  const { prefix, title, modelid, formId = `${prefix}-form`, toolbarKind = 'common', routeParams = ['id'], company = '1000' } = opts
  const path = `/${prefix}-combined-htmx/:id`
  const name = `${title} (combined, HTMX)`

  const toolbar = toolbarKind === 'financials'
    ? <FinancialsHtmxToolbar prefix={prefix} formId={formId} modelid={modelid} company={company} />
    : toolbarKind === 'common'
      ? <CommonHtmxToolbar prefix={prefix} formId={formId} modelid={modelid} company={company} />
      : undefined

  return {
    path,
    name,
    element: () => import('./htmx/CombinedPageMount').then(m => ({
      default: () => <m.default prefix={prefix} title={title} routeParams={routeParams} toolbar={toolbar} />
    }))
  }
}

export const htmxRoutes = (): Route[] => [
  htmxRoute({ prefix: 'transaction', title: 'Transactions', modelid: formEnum.TRANSACTION, toolbarKind: 'financials' }),
  htmxRoute({ prefix: 'financials', title: 'Financials', modelid: formEnum.FINANCIALS, toolbarKind: 'financials' }),

  // 👇 Masterfile pages: Fixed 'qtty' to 'qty' and added formId
  htmxRoute({ prefix: 'units', title: 'units', modelid: formEnum.QUANTITYUNIT, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'bank', title: 'bank', modelid: formEnum.BANK, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'currency', title: 'currency', modelid: formEnum.CURRENCY, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'cc', title: 'cc', modelid: formEnum.COSTCENTER, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'app', title: 'Appartment', modelid: formEnum.APARTMENT, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'room', title: 'Room', modelid: formEnum.ROOM, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'accountClass', title: 'Account class', modelid: formEnum.ACCOUNT_CLASS, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'accountGroup', title: 'Account group', modelid: formEnum.ACCOUNT_GROUP, formId: 'masterfile-form' }),
  htmxRoute({ prefix: 'journal', title: 'Journal', modelid: formEnum.ARTICLE }),
  htmxRoute({ prefix: 'ijournal', title: 'Inventory Journal', modelid: formEnum.ARTICLE }),
  htmxRoute({ prefix: 'pac', title: 'Periodic account balance', modelid: formEnum.PACB }),
  htmxRoute({ prefix: 'article', title: 'Article', modelid: formEnum.ARTICLE }),
  htmxRoute({ prefix: 'asset', title: 'Asset', modelid: formEnum.ASSET }),
  htmxRoute({ prefix: 'account', title: 'Account', modelid: formEnum.ACCOUNT }),
  htmxRoute({ prefix: 'customer', title: 'Customer', modelid: formEnum.CUSTOMER }),
  htmxRoute({ prefix: 'employee', title: 'Employee', modelid: formEnum.EMPLOYEE }),
  htmxRoute({ prefix: 'supplier', title: 'Supplier', modelid: formEnum.SUPPLIER }),
  htmxRoute({ prefix: 'contact', title: 'Contact', modelid: formEnum.CONTACT }),
  htmxRoute({ prefix: 'fmodule', title: 'FModule', modelid: formEnum.FMODULE }),
  htmxRoute({ prefix: 'vat', title: 'Vat', modelid: formEnum.VAT }),
  htmxRoute({ prefix: 'company', title: 'Company', modelid: formEnum.COMPANY }),
  htmxRoute({ prefix: 'permission', title: 'Permission', modelid: formEnum.PERMISSION }),
  htmxRoute({ prefix: 'store', title: 'Store', modelid: formEnum.STORE }),
  htmxRoute({ prefix: 'user', title: 'User', modelid: formEnum.USER }),
]
