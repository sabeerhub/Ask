import type { CSSProperties } from 'react'
import { Button } from 'glisse'
import type { ButtonProps } from 'glisse'

const VIOLET = '#6b4dff'

/**
 * Ask's one primary action, as a Glisse Liquid Glass button.
 * Filled violet, full width, 52px tall — the same size as the old
 * .btn-primary, so the layout does not change. The glass lens / lift
 * comes from Glisse; the colour stays Ask violet, not Glisse's blue.
 */
type AskButtonProps = ButtonProps

const primaryStyle: CSSProperties = {
  width: '100%',
  height: 52,
  borderRadius: 26,
  fontSize: 17,
  fontWeight: 600,
}

export function PrimaryButton({ children, style, ...props }: AskButtonProps) {
  return (
    <Button
      variant="filled"
      tint={VIOLET}
      style={{ ...primaryStyle, ...style }}
      {...props}
    >
      {children}
    </Button>
  )
}

/** Secondary action: clear glass, same 52px size, ink text. */
export function GlassButton({ children, style, ...props }: AskButtonProps) {
  return (
    <Button
      variant="glass"
      style={{ ...primaryStyle, ...style }}
      {...props}
    >
      {children}
    </Button>
  )
}

/** Small header button: Glisse's own 40px pill, no size override. */
export function HeaderButton({ children, ...props }: AskButtonProps) {
  return (
    <Button variant="filled" tint={VIOLET} {...props}>
      {children}
    </Button>
  )
}

export function HeaderGlassButton({ children, ...props }: AskButtonProps) {
  return (
    <Button variant="glass" {...props}>
      {children}
    </Button>
  )
}
