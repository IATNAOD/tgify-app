import type { SafeAreaInset, ThemeParams } from '../../types/index.js'
import type { TelegramSnapshot } from '../snapshot/index.js'

type KebabCase<S extends string> = S extends `${infer Head}_${infer Tail}` ? `${Head}-${KebabCase<Tail>}` : S
type Side = keyof SafeAreaInset
type TelegramCssProperty =
  | '--tg-color-scheme'
  | `--tg-theme-${KebabCase<keyof ThemeParams>}`
  | '--tg-viewport-height'
  | '--tg-viewport-stable-height'
  | `--tg-${'safe-area' | 'content-safe-area'}-inset-${Side}`

export type TelegramCssVariables = Readonly<Partial<Record<TelegramCssProperty, string>>>

/** Build a scoped style object for use with a custom adapter or a local preview. */
export const getTelegramCssVariables = (
  { theme, viewport, safeArea }: Pick<TelegramSnapshot, 'theme' | 'viewport' | 'safeArea'>
): TelegramCssVariables => {
  const variables: Partial<Record<TelegramCssProperty, string>> = {
    '--tg-color-scheme': theme.colorScheme,
    '--tg-viewport-height': `${viewport.height}px`,
    '--tg-viewport-stable-height': `${viewport.stableHeight}px`,
  }
  for (const key of Object.keys(theme.themeParams) as (keyof ThemeParams)[]) {
    const color = theme.themeParams[key]
    const property = `--tg-theme-${key.replace(/_/g, '-')}` as TelegramCssProperty
    if (color !== undefined) variables[property] = color
  }
  const sides: readonly Side[] = ['top', 'bottom', 'left', 'right']
  for (const side of sides) {
    if (safeArea.safeAreaInset) {
      variables[`--tg-safe-area-inset-${side}`] = `${safeArea.safeAreaInset[side]}px`
    }
    if (safeArea.contentSafeAreaInset) {
      variables[`--tg-content-safe-area-inset-${side}`] = `${safeArea.contentSafeAreaInset[side]}px`
    }
  }
  return Object.freeze(variables)
}
