import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Mood, Motion, Shown, ThemeName } from '../types'
import { born, endTurn, moodOf, moodOfTool, moodOfTools, motionOf, setStatus, setWork, startTurn, tap, typed } from './life'
import type { Life } from './life'
import { NATURE, NATURE_SCENE, NEW_YEAR_SCENE, NIGHT, STYLE, TOKYO, TOKYO_SCENE } from './look'
import * as nature from './nature'
import { CRABS, WORLD } from './new-year'
import * as tokyo from './tokyo'

const COMMAND = 'my-theme'
const shown = atom({ plugin: 'krab-theme', key: 'shown' } as const, { mood: 'idle', time: 0, motion: 'all' })
const chosen = atom({ plugin: 'krab-theme', key: 'chosen' } as const, 'new-year')
const isCardOpen = atom({ plugin: 'krab-theme', key: 'isCardOpen' } as const, false)

const TITLES: Record<ThemeName, string> = { 'new-year': 'Новый год', nature: 'Природа Японии', tokyo: 'Токио', off: 'Без темы' }
const NAMES = ['new-year', 'nature', 'tokyo', 'off'] as const

const WORDS: Record<string, ThemeName> = {
  'новый год': 'new-year',
  'новый': 'new-year',
  'зима': 'new-year',
  'on': 'new-year',
  'природа': 'nature',
  'природа японии': 'nature',
  'фудзи': 'nature',
  'nature': 'nature',
  'токио': 'tokyo',
  'неон': 'tokyo',
  'tokyo': 'tokyo',
  'выкл': 'off',
  'off': 'off',
}

const ALT: Record<Mood, string> = {
  idle: 'танцует у ёлки',
  bored: 'жонглирует снежками',
  sleep: 'спит под одеялом',
  wake: 'проснулся',
  typing: 'записывает за тобой',
  mail: 'поймал письмо',
  waiting: 'машет бенгальским огнём и ждёт ответа',
  think: 'думает',
  coffee: 'греется какао: дело долгое',
  answer: 'рассказывает ответ',
  read: 'читает книгу',
  search: 'ищет с лупой',
  web: 'крутит глобус',
  code: 'пишет код на ноутбуке',
  paint: 'рисует на холсте',
  command: 'стучит молотком',
  long: 'лепит снеговика, пока идёт команда',
  test: 'проверяет в колбе',
  plan: 'ставит галочки в плане',
  ship: 'несёт подарок',
  team: 'командует помощниками',
  magic: 'колдует палочкой',
  pack: 'закрывает чемодан: сжимает разговор',
  done: 'радуется: готово',
  stopped: 'держит знак «стоп»',
  sad: 'грустит под тучкой: ошибка',
  love: 'влюбился',
  laugh: 'смеётся',
  cool: 'надел тёмные очки',
  dizzy: 'кружится голова',
}

/** Занятие держится не меньше этого, иначе краб мельтешит. */
const HOLD_MS = 1500
/** Эти занятия начинаются сразу. */
const URGENT: readonly Mood[] = ['typing', 'mail', 'waiting', 'done', 'stopped', 'sad', 'wake', 'love', 'laugh', 'cool', 'dizzy']

/** Кадров в секунду у движений: время картинки ставится ровно на кадр. Такое же число в tools/grid.py. */
const FPS = 12

/** Чем остановить картинку: один пейзаж или всё. */
const STOP: Record<Motion, string> = {
  all: '',
  crab: '<style>*{animation-play-state:paused!important}.hero,.puff{animation-play-state:running!important}</style>',
  none: '<style>*{animation-play-state:paused!important}.puff{display:none}</style>',
}

/** В Японии другие слова для занятий, где рисунок свой. */
const NATURE_ALT: Partial<Record<Mood, string>> = {
  idle: 'жарит моти',
  long: 'толчёт рис для моти, пока идёт команда',
}

const TOKYO_ALT: Partial<Record<Mood, string>> = {
  idle: 'ест рамен под вывесками',
  long: 'танцует со светящимися палочками, пока идёт команда',
}

/** Как часто краб смотрит, что нового в чате. */
const LOOK_MS = 150

/** Миллисекунды в секунды, ровно на кадр. */
function onFrame(ms: number): number {
  return Math.round((ms * FPS) / 1000) / FPS
}

type Note = (life: Life, at: number) => void

let life: Life | undefined
let changedAt = -Infinity
/** Когда в чате последний раз что-то произошло или сменилось занятие. */
let activeAt = 0
/** Сколько миллисекунд пейзаж уже двигался и с какого времени он движется сейчас. */
let walked = 0
let movesFrom: number | undefined
let notes: Note[] = []
/** Через сколько взглядов занятие сменится само. */
let looksLeft = 0
let isLooking = false

/**
 * Записывает событие чата. Краба меняет таймер: чат его не ждёт,
 * а обновление прямо из потока ответа зависло бы, когда поток закончится.
 */
function react(note: Note): void {
  notes.push(note)
}

/** Разбирает новые события и меняет занятие, если пора. */
async function look($: EngineInterface): Promise<void> {
  looksLeft -= 1
  if (isLooking || (notes.length === 0 && looksLeft > 0)) {
    return
  }

  isLooking = true
  try {
    const at = await $.clock.now()
    const news = notes
    notes = []

    if (life === undefined) {
      life = born(at)
      activeAt = at
      movesFrom = at
    }
    for (const note of news) {
      note(life, at)
      activeAt = at
    }

    const { mood, until } = moodOf(life, at)
    const now = await read($, shown)
    const readyAt = changedAt + HOLD_MS
    const isEarly = mood !== now.mood && at < readyAt && !URGENT.includes(mood)

    const next = isEarly ? now.mood : mood

    if (next !== now.mood) {
      changedAt = at
      activeAt = at
    }

    const move = motionOf(next, activeAt, at)

    looksLeft = Math.ceil((Math.min(until, isEarly ? readyAt : Infinity, move.until) - at) / LOOK_MS)
    if (next !== now.mood || move.motion !== now.motion) {
      if (movesFrom !== undefined) {
        walked += at - movesFrom
      }
      movesFrom = move.motion === 'all' ? at : undefined
      await update($, shown, () => ({ mood: next, time: onFrame(walked), motion: move.motion }))
    }
  } finally {
    isLooking = false
  }
}

/** Через сколько поставить тему ещё раз: к этому времени другие моды уже поставили свой фон. */
const SETTLE_MS = 2000

async function putOn($: EngineInterface): Promise<void> {
  const name = await read($, chosen)

  if (name === 'off') {
    return
  }

  const look = { 'new-year': NIGHT, nature: NATURE, tokyo: TOKYO }[name]

  try {
    await $.theme.set({ ...look, style: STYLE })
  } catch (error) {
    // Старая версия приложения не знает оформления сообщений: ставим цвета и фон.
    $.ui.log(String(error))
    await $.theme.set(look)
  }
}

/** Запоминает выбор для всех чатов и сразу показывает его в этом. Возвращает ответ человеку. */
async function choose($: EngineInterface, name: ThemeName): Promise<string> {
  await update($, isCardOpen, () => false)
  await update($, chosen, () => name)
  await $.store.set('theme', name)
  await (name === 'off' ? $.theme.clear() : putOn($))

  return name === 'off' ? 'Тема выключена.' : `Тема: ${TITLES[name]}.`
}

type Scene = {
  world: readonly [string, string, string]
  crabs: Record<Mood, string>
  /** Начало подписи к картинке. */
  place: string
  /** Другие слова для занятий, где рисунок свой. */
  alt: Partial<Record<Mood, string>>
}

const SCENES: Record<string, Scene> = {
  [NEW_YEAR_SCENE]: { world: WORLD, crabs: CRABS, place: 'Новогодняя ночь', alt: {} },
  [NATURE_SCENE]: { world: nature.WORLD, crabs: nature.CRABS, place: 'Первый рассвет года у моря', alt: NATURE_ALT },
  [TOKYO_SCENE]: { world: tokyo.WORLD, crabs: tokyo.CRABS, place: 'Дождливая улица Токио', alt: TOKYO_ALT },
}

/** Картинка фона и подпись к ней. Время назад со знаком минус: пейзаж продолжает двигаться с того места, где был. */
function draw(scene: Scene, { mood, time, motion }: Shown): { source: string; alt: string } {
  const [start, world, near] = scene.world

  return {
    source: `${start}-${time.toFixed(4)}s${world}${scene.crabs[mood]}${STOP[motion]}${near}`,
    alt: `${scene.place}: краб ${scene.alt[mood] ?? ALT[mood]}`,
  }
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    const started = await next(e)
    await $.command.register({ name: COMMAND, description: 'Своя тема чата: новый год, природа, токио или выкл. Без слов — карточка с выбором' })
    const saved = await $.store.get('theme')
    const known = NAMES.find(name => name === saved)

    if (known !== undefined) {
      await update($, chosen, () => known)
    }

    await putOn($)
    // Тема в чате одна, и побеждает последняя. Другие моды могут поставить свой фон при старте.
    $.clock.after(SETTLE_MS, () => void putOn($))
    $.clock.every(LOOK_MS, () => void look($).catch(() => undefined))

    return started
  })

  on('session.state', (_, e, next) => {
    react((crab, at) => setStatus(crab, e.status, at))

    return next(e)
  })

  // Человек пишет в поле ввода.
  on('prompt.edit', (_, e, next) => {
    react(typed)

    return next(e)
  })

  on('turn.start', (_, e, next) => {
    react((crab, at) => {
      if (e.agentId === undefined) {
        startTurn(crab, e.text, at)
      } else {
        crab.helpers.add(e.agentId)
      }
    })

    return next(e)
  })

  // Ответ приходит кусочками: мысли, слова, вызовы инструментов. Кусочки идут дальше как есть.
  on('turn.step', async function* (_, e, next) {
    if (e.agentId !== undefined) {
      return yield* next(e)
    }

    const doing = (work: Mood) => react((crab, at) => setWork(crab, work, at))
    const stream = next(e)
    let last: Mood = 'think'
    let isOver = false
    doing(last)

    try {
      for (;;) {
        const step = await stream.next()

        if (step.done === true) {
          isOver = true
          const work = moodOfTools(step.value.toolUses ?? [])
          if (work !== undefined) {
            doing(work)
          }

          return step.value
        }

        const piece = step.value
        const work: Mood =
          piece.kind === 'thinking' ? 'think' : piece.kind === 'text' ? 'answer' : piece.kind === 'tool' ? moodOfTool(piece.name, {}) : last
        if (work !== last) {
          last = work
          doing(work)
        }
        yield piece
      }
    } finally {
      if (!isOver) {
        await stream.return?.(undefined as never)
      }
    }
  })

  on('turn.complete', (_, e, next) => {
    react((crab, at) => {
      if (e.agentId === undefined) {
        endTurn(crab, e.reason, at)
      } else {
        crab.helpers.delete(e.agentId)
      }
    })

    return next(e)
  })

  on('session.compact', async (_, e, next) => {
    if (e.agentId !== undefined || e.trigger === 'precompute') {
      return next(e)
    }

    react(crab => void (crab.isPacking = true))
    try {
      return await next(e)
    } finally {
      react(crab => void (crab.isPacking = false))
    }
  })

  // Щелчок по фону.
  on('ui.pointer', (_, e, next) => {
    if (Object.hasOwn(SCENES, e.scene)) {
      react(tap)
    }

    return next(e)
  })

  on('command.run', { command: COMMAND }, async ($, e) => {
    const word = e.args.trim().toLowerCase()

    if (word === '') {
      await update($, isCardOpen, () => true)

      return { text: 'Выбери тему на карточке над полем ввода.' }
    }

    const name = Object.hasOwn(WORDS, word) ? WORDS[word] : undefined

    if (name === undefined) {
      return { text: `Нет темы «${word}». Есть: новый год, природа, токио, выкл.` }
    }

    return { text: await choose($, name) }
  })

  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey || !(await read($, isCardOpen))) {
      return next(e)
    }

    const { Box, Text, Button } = $.ui.resolve(e)
    const now = await read($, chosen)

    return (
      <Box flexDirection="column" borderStyle="round" paddingX={1} gap="sm">
        <Text bold>Тема чата</Text>
        <Box flexDirection="row" flexWrap="wrap" gap={1}>
          {NAMES.map(name => {
            const label = name === now ? `✓ ${TITLES[name]}` : TITLES[name]

            return <Button key={name} label={label} onPress={() => void choose($, name)}>{label}</Button>
          })}
          <Button key="close" label="Закрыть" role="dismiss" onPress={() => update($, isCardOpen, () => false)}>Закрыть</Button>
        </Box>
      </Box>
    )
  })

  on('ui.render', { component: 'Backdrop' }, async ($, e, next) => {
    const scene = Object.hasOwn(SCENES, e.props.scene) ? SCENES[e.props.scene] : undefined

    if ((e.surface !== 'desktop' && e.surface !== 'mobile') || scene === undefined) {
      return next(e)
    }

    const { Svg } = $.ui.resolve(e)
    const { source, alt } = draw(scene, await read($, shown))

    return <Svg source={source} alt={alt} isInteractive />
  })
}
