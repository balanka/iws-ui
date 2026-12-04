import { useEffect, useRef, type CSSProperties, type ReactNode } from 'react'
import { useParams } from 'react-router-dom'
import { CSpinner } from '@coreui/react-pro'
import { CardShell } from './CardShell'

interface CombinedPageMountProps {
  prefix: string
  title: string
  /** Route param names, in order. Defaults to ['id']. */
  routeParams?: string[]
  loadingLabel?: string
  /** Toolbar rendered in the header (right side). */
  toolbar?: ReactNode
  /** Extra content rendered inside the body (before the mount). */
  children?: ReactNode
  headerStyle?: CSSProperties
  /** Optional default company fallback (e.g. "1000"). */
  defaultCompany?: string
}

export const CombinedPageMount = ({
                                     prefix,
                                     title,
                                     routeParams = ['id'],
                                     loadingLabel = 'Loading…',
                                     toolbar,
                                     children,
                                     headerStyle,
                                     defaultCompany = '1000',
                                   }: CombinedPageMountProps) => {
  const params = useParams<Record<string, string>>()
  const ref = useRef<HTMLDivElement>(null)

  const segments = routeParams.map((name) => params[name] ?? '').filter(Boolean)
  const baseSegment = routeParams.length > 1 ? routeParams[0] : 'id'
  const firstValue =
    params[baseSegment] ?? params.id ?? params.company ?? defaultCompany
  const url = `/html/${prefix}-combined/${
    segments.length > 1 ? segments.join('/') : firstValue
  }`

  const mountId = `${prefix}-combined-htmx-mount-v2`
  const cardTitleId = `${prefix}-card-title`

  useEffect(() => {
    if (!window.htmx || !ref.current) return
    window.htmx.process(ref.current)
  }, [url])

  return (
    <CardShell
      headerStyle={headerStyle}
      headerLeft={<strong id={cardTitleId}> {defaultCompany}/{title}</strong>}
      headerRight={toolbar}
    >
      <div className="htmx-daisy">
        <style>{`
          #${mountId} .htmx-toolbar { display: none !important; }
        `}</style>
        {children}
        <div
          key={url}
          ref={ref}
          id={mountId}
          hx-get={url}
          hx-trigger="load"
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
  )
}

export default CombinedPageMount
