// The navigation icons: filled and rounded, drawn for aix on a 20-point grid.
// They sit in a tinted pill when their screen is open.

import type { ReactNode } from 'react'

export type NavIcon = (p: { size?: number }) => ReactNode

const svg = (children: ReactNode): NavIcon =>
  function Icon({ size = 20 }) {
    return (
      <svg width={size} height={size} viewBox="0 0 20 20" fill="currentColor" aria-hidden>
        {children}
      </svg>
    )
  }

const line = { fill: 'none', stroke: 'currentColor', strokeWidth: 1.9, strokeLinecap: 'round', strokeLinejoin: 'round' } as const

export const IconToday = svg(
  <>
    <circle cx="10" cy="10" r="4.5" />
    <path d="M10 1.5v2M10 16.5v2M1.5 10h2M16.5 10h2M4 4l1.4 1.4M14.6 14.6L16 16M4 16l1.4-1.4M14.6 5.4L16 4" {...line} strokeWidth={1.8} />
  </>,
)

export const IconInbox = svg(
  <>
    <path d="M3 5.5A2.5 2.5 0 0 1 5.5 3h9A2.5 2.5 0 0 1 17 5.5V11h-4l-1 2H8l-1-2H3z" />
    <path d="M3 13h2.8l1 2h6.400l1-2H17v1.500a2.500 2.500 0 0 1-2.500 2.500h-9A2.500 2.500 0 0 1 3 14.500z" opacity="0.6" />
  </>,
)

export const IconGoals = svg(
  <>
    <circle cx="10" cy="10" r="7.2" {...line} />
    <circle cx="10" cy="10" r="2.8" />
  </>,
)

/** An agent is always a soft square. */
export const IconAgents = svg(
  <path
    fillRule="evenodd"
    d="M7.5 3h5A4.5 4.5 0 0 1 17 7.5v5a4.5 4.5 0 0 1-4.5 4.5h-5A4.5 4.5 0 0 1 3 12.5v-5A4.5 4.5 0 0 1 7.5 3zM8.9 9.4a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.6 0zM13.7 9.4a1.3 1.3 0 1 1-2.6 0 1.3 1.3 0 0 1 2.600 0z"
  />,
)

export const IconMore = svg(
  <>
    <rect x="3" y="3" width="6" height="6" rx="2.2" />
    <rect x="11" y="3" width="6" height="6" rx="2.2" opacity="0.6" />
    <rect x="3" y="11" width="6" height="6" rx="2.2" opacity="0.6" />
    <rect x="11" y="11" width="6" height="6" rx="2.2" />
  </>,
)

export const IconBoard = svg(
  <>
    <rect x="2.8" y="3" width="4.2" height="14" rx="1.7" />
    <rect x="7.9" y="3" width="4.2" height="8.5" rx="1.7" opacity="0.6" />
    <rect x="13" y="3" width="4.2" height="11.5" rx="1.7" />
  </>,
)

export const IconData = svg(
  <>
    <rect x="3" y="3" width="14" height="3.8" rx="1.9" />
    <rect x="3" y="8.1" width="14" height="3.8" rx="1.9" opacity="0.6" />
    <rect x="3" y="13.2" width="14" height="3.8" rx="1.9" />
  </>,
)

export const IconGuardrails = svg(<path d="M10 2.2l5.6 2.1a1 1 0 0 1 .6.900v4.200c0 3.700-2.300 6.700-5.800 8.200a1 1 0 0 1-.800 0c-3.500-1.500-5.800-4.500-5.800-8.200V5.200a1 1 0 0 1 .6-.9z" />)

export const IconActivity = svg(<path d="M2.5 10.800h3.100l2.100-5.800 3.700 10 2.100-4.200h4" {...line} />)

export const IconImprove = svg(
  <>
    <path d="M6 7.400v5.200M14 9.800c0 2.200-2.600 2.800-6 3" {...line} />
    <circle cx="6" cy="5" r="2.4" />
    <circle cx="6" cy="15" r="2.4" />
    <circle cx="14" cy="7.400" r="2.4" opacity="0.6" />
  </>,
)

export const IconConnections = svg(
  <>
    <circle cx="7.3" cy="10" r="4.300" />
    <circle cx="12.7" cy="10" r="4.300" opacity="0.55" />
  </>,
)

export const IconDirections = svg(
  <>
    <circle cx="10" cy="10" r="7.2" {...line} />
    <path d="M13.200 6.800l-1.700 4.700-4.700 1.700 1.700-4.700z" />
  </>,
)

export const IconSettings = svg(
  <>
    <path d="M3 6.500h14M3 13.500h14" {...line} />
    <circle cx="7.300" cy="6.500" r="2.500" />
    <circle cx="12.700" cy="13.500" r="2.500" />
  </>,
)

export const IconMoon = svg(<path d="M16.800 11.700A7 7 0 0 1 8.300 3.200a7 7 0 1 0 8.500 8.500z" />)
