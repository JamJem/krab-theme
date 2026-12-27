/** Чем занят краб. Для каждого слова есть рисунок в hooks/new-year.ts, hooks/nature.ts и hooks/tokyo.ts. */
export type Mood =
  // отдых
  | 'idle' | 'bored' | 'sleep' | 'wake'
  // человек пишет, прислал сообщение, должен ответить
  | 'typing' | 'mail' | 'waiting'
  // работа
  | 'think' | 'coffee' | 'answer' | 'read' | 'search' | 'web' | 'code' | 'paint' | 'command' | 'long'
  | 'test' | 'plan' | 'ship' | 'team' | 'magic' | 'pack'
  // чем кончилось
  | 'done' | 'stopped' | 'sad'
  // щелчки по фону
  | 'love' | 'laugh' | 'cool' | 'dizzy'

/** Что движется: пейзаж и краб, один краб или ничего. */
export type Motion = 'all' | 'crab' | 'none'

/**
 * Что показано: занятие краба, время пейзажа в секундах, когда оно началось, и что при этом движется.
 */
export type Shown = { mood: Mood; time: number; motion: Motion }

/** Какая тема выбрана: новогодняя, природа Японии, Токио или никакая. */
export type ThemeName = 'new-year' | 'nature' | 'tokyo' | 'off'

declare module 'claude-code' {
  interface PluginState {
    'krab-theme': { shown: Shown; chosen: ThemeName; isCardOpen: boolean }
  }
}
