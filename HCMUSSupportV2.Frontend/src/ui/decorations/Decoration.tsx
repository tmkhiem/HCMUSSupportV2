import Box from '@mui/material/Box'
import type { SxProps, Theme } from '@mui/material/styles'
import { useState } from 'react'
import { useDecorationTheme } from './decorationContext'
import { decorationUrl } from './seasonalTheme'
import type { DecorationSlot } from './seasonalTheme'

export interface DecorationProps {
  slot: DecorationSlot
  /** Position and size; the host places the art (absolute in a corner, inline beside text, …). */
  sx?: SxProps<Theme>
}

/**
 * One slot of the active seasonal theme as a decorative `<img>`, or nothing when no theme is active or the file is
 * missing. Hidden from assistive tech and never catches clicks.
 */
export default function Decoration({ slot, sx }: DecorationProps) {
  const theme = useDecorationTheme()
  const [failedSrc, setFailedSrc] = useState<string | null>(null)
  if (!theme) return null
  const src = decorationUrl(theme.id, slot)
  if (failedSrc === src) return null
  return (
    <Box
      component="img"
      src={src}
      alt=""
      aria-hidden
      draggable={false}
      data-decoration={slot}
      onError={() => setFailedSrc(src)}
      sx={[
        { display: 'block', pointerEvents: 'none', userSelect: 'none', '@media print': { display: 'none' } },
        ...(Array.isArray(sx) ? sx : [sx]),
      ]}
    />
  )
}
