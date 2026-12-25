import type { ThemeSetArgs } from 'claude-code'

import { makeColors } from './make-colors.js'

export const NEW_YEAR_SCENE = 'krab-new-year'

// Новогодняя ночь: почти чёрные панели, тёплые огни и коралл краба. Только тёмная.
const night = makeColors({
  label: 'Новый год',
  only: 'dark',
  roles: { accent: '#d97757', danger: '#e0564f', success: '#6fae84', warning: '#e2b04a', pro: '#a79bd6' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0b0b0d',
        'surface-1': '#111114',
        'surface-2': '#16161a',
        'surface-3': '#1a1a1f',
        'text-primary': '#f0f0f3',
        'text-secondary': '#cbcbd3',
        'text-muted': '#a2a2ae',
      },
    },
  },
})

export const nightProblems = night.problems

/** Цвета и фон: это понимает любая версия приложения с темами. */
export const NIGHT: ThemeSetArgs = {
  colors: {
    ...night.theme,
    inputs: {
      ...night.theme.inputs,
      dark: { ...night.theme.inputs.dark, 'bg-user-message': '#3a211b', 'text-user-message': '#fbe9e0' },
    },
  },
  backdrop: { scene: NEW_YEAR_SCENE, glass: { blur: 8, tint: '#0b0b0d', opacity: 0.5 } },
  overrideColorScheme: 'dark',
}

/** Оформление сообщений: заголовки с засечками, мягкий пузырь, моноширинные подписи. Старые версии его не знают. */
export const STYLE: ThemeSetArgs['style'] = {
  Heading: { fontFamily: ['serif'], fontWeight: 'medium' },
  UserMessage: { color: 'text-user-message', backgroundColor: 'bg-user-message', radius: [20, 20, 6, 20], paddingX: 16, paddingY: 10 },
  ToolUse: { fontFamily: ['mono'] },
}
