import { Badge, BadgeVariant } from '@design-system'

import { CITATION_CHIP } from '@design-system/styles/app.styles'

export type CitationChipProps = {
  index: number
  onOpen?: (index: number) => void
}

export const sourceAnchorId = (index: number): string => `source-${index}`

export const CitationChip = ({ index, onOpen }: CitationChipProps) =>
  onOpen ? (
    <button
      type="button"
      className={`${CITATION_CHIP} cursor-pointer`}
      onClick={() => onOpen(index)}
    >
      <Badge variant={BadgeVariant.Info}>{index}</Badge>
    </button>
  ) : (
    <span className={CITATION_CHIP}>
      <Badge variant={BadgeVariant.Info}>{index}</Badge>
    </span>
  )
