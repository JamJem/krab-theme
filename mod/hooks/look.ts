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

export const NATURE_SCENE = 'krab-nature'

// Рассвет у моря: тёмно-вишнёвые панели и цвет раннего солнца. Только тёмная.
const fuji = makeColors({
  label: 'Природа Японии',
  only: 'dark',
  roles: { accent: '#ea7558', danger: '#e0564f', success: '#7fae84', warning: '#e8b765', pro: '#b0a3cf' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0f0a0b',
        'surface-1': '#171011',
        'surface-2': '#1f1516',
        'surface-3': '#271a1b',
        'text-primary': '#f4f1ec',
        'text-secondary': '#d3cdc6',
        'text-muted': '#aba49d',
      },
    },
  },
})

export const fujiProblems = fuji.problems

export const NATURE: ThemeSetArgs = {
  colors: {
    ...fuji.theme,
    inputs: {
      ...fuji.theme.inputs,
      dark: { ...fuji.theme.inputs.dark, 'bg-user-message': '#42201a', 'text-user-message': '#ffeadf' },
    },
  },
  backdrop: { scene: NATURE_SCENE, glass: { blur: 8, tint: '#0f0a0b', opacity: 0.6 } },
  overrideColorScheme: 'dark',
}

export const TOKYO_SCENE = 'krab-tokyo'

// Дождливый Токио: сливово-чёрные панели и розовый неон. Только тёмная.
const neon = makeColors({
  label: 'Токио',
  only: 'dark',
  roles: { accent: '#f2699f', danger: '#ea5f5f', success: '#66c295', warning: '#f0b45a', pro: '#8fb4f0' },
  dark: {
    gray: {
      anchors: {
        'surface-0': '#0d0a10',
        'surface-1': '#151118',
        'surface-2': '#1b161f',
        'surface-3': '#211b26',
        'text-primary': '#f6f1f8',
        'text-secondary': '#d4cad8',
        'text-muted': '#aa9fb0',
      },
    },
  },
})

export const neonProblems = neon.problems

export const TOKYO: ThemeSetArgs = {
  colors: {
    ...neon.theme,
    inputs: {
      ...neon.theme.inputs,
      dark: { ...neon.theme.inputs.dark, 'bg-user-message': '#431c33', 'text-user-message': '#ffe6f1' },
    },
  },
  backdrop: { scene: TOKYO_SCENE, glass: { blur: 8, tint: '#0d0a10', opacity: 0.54 } },
  overrideColorScheme: 'dark',
}

/** Оформление сообщений: заголовки с засечками, мягкий пузырь, моноширинные подписи. Старые версии его не знают. */
export const STYLE: ThemeSetArgs['style'] = {
  Heading: { fontFamily: ['serif'], fontWeight: 'medium' },
  UserMessage: { color: 'text-user-message', backgroundColor: 'bg-user-message', radius: [20, 20, 6, 20], paddingX: 16, paddingY: 10 },
  ToolUse: { fontFamily: ['mono'] },
}
