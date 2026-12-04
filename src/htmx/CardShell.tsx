import type { CSSProperties, ReactNode } from 'react'
import { CCard, CCardBody, CCardHeader } from '@coreui/react-pro'

interface CardShellProps {
  headerLeft: ReactNode
  headerRight?: ReactNode
  children: ReactNode
  bodyClassName?: string
  headerStyle?: CSSProperties
}

export const CardShell = ({
                            headerLeft,
                            headerRight,
                            children,
                            bodyClassName = 'p-1',
                            headerStyle,
                          }: CardShellProps) => (
  <CCard>
    <CCardHeader style={headerStyle}>
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 8,
          flexWrap: 'wrap',
        }}
      >
        <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
          {headerLeft}
        </div>
        {headerRight && (
          <div
            style={{
              display: 'flex',
              alignItems: 'center',
              gap: 2,
              flexWrap: 'wrap',
            }}
          >
            {headerRight}
          </div>
        )}
      </div>
    </CCardHeader>
    <CCardBody className={bodyClassName}>{children}</CCardBody>
  </CCard>
)
