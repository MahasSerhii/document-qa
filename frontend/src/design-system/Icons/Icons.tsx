import type { SVGProps } from 'react'

const ICON_SIZE = 20
const VIEW_BOX = '0 0 24 24'

const createIcon = (paths: string[]) => {
  const Icon = (props: SVGProps<SVGSVGElement>) => (
    <svg
      width={ICON_SIZE}
      height={ICON_SIZE}
      viewBox={VIEW_BOX}
      fill="none"
      stroke="currentColor"
      strokeWidth={2}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      {...props}
    >
      {paths.map((d) => (
        <path key={d} d={d} />
      ))}
    </svg>
  )
  return Icon
}

export const MicIcon = createIcon([
  'M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z',
  'M19 10v2a7 7 0 0 1-14 0v-2',
  'M12 19v3',
])
export const StopIcon = createIcon(['M6 6h12v12H6z'])
export const TrashIcon = createIcon(['M3 6h18', 'M8 6V4h8v2', 'M19 6l-1 14H6L5 6'])
export const UploadIcon = createIcon(['M12 16V4', 'M7 9l5-5 5 5', 'M4 20h16'])
export const GlobeIcon = createIcon([
  'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z',
  'M3 12h18',
  'M12 3c3 3 3 15 0 18',
  'M12 3c-3 3-3 15 0 18',
])
export const ChevronDownIcon = createIcon(['M6 9l6 6 6-6'])
export const InfoIcon = createIcon([
  'M12 16v-4',
  'M12 8h.01',
  'M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
])

export const PencilIcon = createIcon([
  'M12 20h9',
  'M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z',
])

export const CalendarIcon = createIcon([
  'M8 2v4',
  'M16 2v4',
  'M3 10h18',
  'M5 4h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V6a2 2 0 0 1 2-2z',
])

export const ExternalLinkIcon = createIcon([
  'M15 3h6v6',
  'M10 14 21 3',
  'M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6',
])

export const EyeIcon = createIcon([
  'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z',
  'M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
])

export const StarIcon = createIcon([
  'M12 2l3.1 6.3 6.9 1-5 4.9 1.2 6.8L12 17.8 5.8 21l1.2-6.8-5-4.9 6.9-1z',
])
export const ChartIcon = createIcon(['M3 20h18', 'M6 16v-5', 'M11 16V6', 'M16 16v-8'])
export const CloseIcon = createIcon(['M18 6 6 18', 'M6 6l12 12'])

export const SendIcon = createIcon(['M22 2 11 13', 'M22 2 15 22l-4-9-9-4 20-7z'])
