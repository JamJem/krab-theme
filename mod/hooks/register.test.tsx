import type { On } from 'claude-code'
import { expect, mock, test } from 'claude-code/testing'
import type { Engine } from 'claude-code/testing'

import { fujiProblems, neonProblems, nightProblems } from './look'
import * as nature from './nature'
import { CRABS, WORLD } from './new-year'
import * as tokyo from './tokyo'

const GLASS = { blur: 12, opacity: 0.5 }
const backdrop = (scene: string) => ({ plugin: 'krab-theme', component: 'Backdrop', props: { scene, plugin: 'krab-theme', glass: GLASS } }) as const

/** Приложение понарошку: помнит, какой фон стоит и какие команды есть. */
function app(on: On, saved: Record<string, unknown> = {}, surface = 'desktop') {
  const seen = { scene: '', sets: [] as string[][], isStyleKnown: true }
  on('store.get', (_, e) => ({ value: saved[e.key] }))
  on('store.set', (_, e) => {
    saved[e.key] = e.value
    return { value: undefined }
  })
  on('session.start', (_, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: undefined }))
  on('ui.log', () => ({ value: undefined }))
  on('session.surfaces', () => ({ value: [surface] }) as never)
  on('theme.clear', () => {
    seen.scene = ''
    return { value: undefined }
  })
  on('theme.set', (_, e) => {
    seen.sets.push(Object.keys(e).sort())
    if (!seen.isStyleKnown && 'style' in e && e.style !== undefined) throw new Error('style is not known')
    seen.scene = e.backdrop !== undefined && 'scene' in e.backdrop ? String(e.backdrop.scene) : ''
    return { value: { isDrawn: true, requestId: 'theme' } }
  })
  return seen
}

const START = { cwd: '/', surface: 'desktop', isInteractive: true } as const

const PAUSED = /\*\{animation-play-state:paused!important\}/
const CRAB_ONLY = /paused!important\}\.hero,\.puff\{animation-play-state:running/

/** Что нарисовано на фоне: подпись и сама картинка. */
async function seenIn($: Engine, surface: 'desktop' | 'mobile' = 'desktop', scene = 'krab-new-year') {
  const ui = await $.ui.mount({ ...backdrop(scene), surface })
  const svg = (await ui.find({ type: 'Svg' })) as { props: { alt: string; source: string } } | undefined
  await ui.unmount()
  return { alt: String(svg?.props.alt), source: String(svg?.props.source) }
}

test('краб меняет занятие вместе с чатом: пишут, думает, отвечает, кодит, готово, скучает, спит', async ($, on) => {
  const clock = mock.clock(on)
  app(on)
  on('session.state', (_, e) => ({ status: e.status }))
  on('prompt.edit', (_, e) => ({ text: e.text + e.inputText, cursor: e.cursor + 1 }))
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  on('turn.complete', (_, e) => ({ text: e.answer }))
  const pieces = [
    { kind: 'thinking', index: 0, text: 'хм' },
    { kind: 'text', index: 1, text: 'Вот' },
    { kind: 'tool', index: 2, id: 't1', name: 'Write' },
  ] as const
  on('turn.step', async function* (_, e) {
    for (const piece of pieces) yield piece as never
    return { turnId: e.turnId, index: e.index, answer: 'Вот', toolUses: [{ name: 'Bash', input: { command: 'npm test' } }], stopReason: 'tool_use' } as never
  })
  await $.session.start(START)
  await clock.advance(1600)
  expect((await seenIn($)).alt).toMatch(/танцует/)

  await ($.prompt as unknown as { edit: (e: unknown) => Promise<unknown> }).edit({ origin: { kind: 'composer' }, text: '', cursor: 0, start: 0, end: 0, inputText: 'п' })
  await clock.advance(200)
  expect((await seenIn($, 'mobile')).alt).toMatch(/записывает/)

  await $.turn.start({ text: 'привет', turnId: 'a' } as never)
  await clock.advance(200)
  expect((await seenIn($)).alt).toMatch(/письмо/)
  await clock.advance(2200)
  expect((await seenIn($)).alt).toMatch(/думает/)

  const told: string[] = []
  const got: unknown[] = []
  for await (const piece of $.turn.step({ turnId: 'a', index: 0, model: 'm', messageCount: 1 } as never) as AsyncIterable<unknown>) {
    got.push(piece)
    await clock.advance(1600)
    told.push((await seenIn($)).alt)
  }
  // Кусочки ответа дошли как есть и по порядку.
  expect(got).toEqual([...pieces])
  expect(told[1]).toMatch(/рассказывает/)
  expect(told[2]).toMatch(/ноутбуке/)
  await clock.advance(1600)
  expect((await seenIn($)).alt).toMatch(/колбе/)

  await $.turn.complete({ answer: 'Вот', durationMs: 1, isAborted: false, turnId: 'a', reason: 'answer' } as never)
  await clock.advance(200)
  expect((await seenIn($)).alt).toMatch(/готово/)
  await clock.advance(5000)
  expect((await seenIn($)).alt).toMatch(/танцует/)
  // Пока Claude работал, пейзаж стоял, а в тишине движется.
  const danced = await seenIn($)
  expect(PAUSED.test(danced.source)).toBe(false)
  await clock.advance(18_000)
  expect((await seenIn($)).alt).toMatch(/снежками/)
  await clock.advance(20_000)
  const asleep = await seenIn($)
  expect(asleep.alt).toMatch(/спит/)
  // Пейзаж не начинается заново: в картинке прошедшее время.
  const time = Number(/--t:-([\d.]+)s/.exec(asleep.source)?.[1])
  expect(time > 35 && time < 60).toBe(true)
  // Краб спит — пейзаж стоит, ещё через 20 секунд стоит всё, а проснулся — пейзаж продолжается с того же места.
  expect(CRAB_ONLY.test(asleep.source)).toBe(true)
  await clock.advance(21_000)
  const still = await seenIn($)
  expect(still.alt).toMatch(/спит/)
  expect(PAUSED.test(still.source) && !CRAB_ONLY.test(still.source)).toBe(true)
  // Снежный пых не застывает поверх спящего краба.
  expect(still.source.includes('.puff{display:none}')).toBe(true)
  await clock.advance(10 * 60_000)
  await ($.prompt as unknown as { edit: (e: unknown) => Promise<unknown> }).edit({ origin: { kind: 'composer' }, text: '', cursor: 0, start: 0, end: 0, inputText: 'п' })
  await clock.advance(200)
  const awake = await seenIn($)
  expect(awake.alt).toMatch(/записывает/)
  expect(CRAB_ONLY.test(awake.source)).toBe(true)
  expect(Math.abs(Number(/--t:-([\d.]+)s/.exec(awake.source)?.[1]) - time) < 1).toBe(true)

  await $.session.state({ status: 'waiting', waitingFor: 'input needed' })
  await clock.advance(200)
  expect((await seenIn($)).alt).toMatch(/бенгальским/)
  // Ответа долго нет — краб с огнём замирает.
  await clock.advance(61_000)
  const waits = await seenIn($)
  expect(waits.alt).toMatch(/бенгальским/)
  expect(PAUSED.test(waits.source) && !CRAB_ONLY.test(waits.source)).toBe(true)
})

test('при старте ставится новогодняя тема и возвращается, если другой мод поставил свой фон', async ($, on) => {
  const clock = mock.clock(on)
  const seen = app(on)
  await $.session.start(START)
  expect(seen.scene).toBe('krab-new-year')
  seen.scene = 'другой фон'
  await clock.advance(2500)
  expect(seen.scene).toBe('krab-new-year')
})

test('без поддержки оформления остаются цвета и фон', async ($, on) => {
  mock.clock(on)
  const seen = app(on)
  seen.isStyleKnown = false
  await $.session.start(START)
  expect(seen.sets.length).toBe(2)
  expect(seen.sets[1]?.includes('style')).toBe(false)
  expect(seen.sets[1]?.includes('backdrop')).toBe(true)
})

test('команда выключает, включает и запоминает тему', async ($, on) => {
  const clock = mock.clock(on)
  const saved: Record<string, unknown> = {}
  const seen = app(on, saved)
  await $.session.start(START)
  await $.command.run({ command: 'my-theme', args: 'выкл' })
  expect(seen.scene).toBe('')
  expect(saved.theme).toBe('off')
  // Выключенная тема не возвращается сама.
  await clock.advance(2500)
  expect(seen.scene).toBe('')
  const wrong = await $.command.run({ command: 'my-theme', args: 'constructor' })
  expect(String(wrong.text)).toMatch(/Нет темы/)
  await $.command.run({ command: 'my-theme', args: 'Новый год' })
  expect(seen.scene).toBe('krab-new-year')
})

test('сохранённый выбор действует в новом чате', async ($, on) => {
  mock.clock(on)
  const seen = app(on, { theme: 'off' })
  await $.session.start(START)
  expect(seen.scene).toBe('')
})

test('если раньше была выбрана удалённая «Фукусима», ставится новогодняя', async ($, on) => {
  mock.clock(on)
  const seen = app(on, { theme: 'fukushima' })
  await $.session.start(START)
  expect(seen.scene).toBe('krab-new-year')
})

test('карточка открывается командой, выбор на ней ставит тему и закрывает её', async ($, on) => {
  mock.clock(on)
  const seen = app(on)
  await $.session.start(START)
  await $.command.run({ command: 'my-theme', args: '' })
  const ui = await $.ui.mount({
    plugin: 'krab-theme',
    component: 'AbovePrompt',
    surface: 'desktop',
    props: { hasSurvey: false, isCollapsed: false, isWorking: false, rows: 20, columns: 80 },
  } as never)
  await ui.press({ key: 'off' } as never)
  expect(seen.scene).toBe('')
  expect(await ui.find({ type: 'Button' })).toBeUndefined()
  await ui.unmount()
})

/** Приложение считает скобки во всей картинке, вместе с буквами рисунка, и глубже 128 её не рисует. */
function depthOf(svg: string): number {
  let depth = 0
  let most = 0
  for (const sign of svg) {
    if ('([{'.includes(sign)) {
      depth += 1
      most = Math.max(most, depth)
    } else if (')]}'.includes(sign)) {
      depth -= 1
    }
  }

  return depth === 0 ? most : Infinity
}

test('все картинки помещаются в пределы приложения и цвета рисуются', () => {
  for (const { CRABS: crabs, WORLD: world } of [{ CRABS, WORLD }, nature, tokyo]) {
    for (const crab of Object.values(crabs)) {
      const svg = world[0] + '-99999.9s' + world[1] + crab + ' '.repeat(140) + world[2]
      expect(svg.length < 111500).toBe(true)
      // «/*» приложение принимает за начало комментария и фон не рисует.
      expect(/<image|https?:\/\/(?!www\.w3\.org)|\/\*/.test(svg)).toBe(false)
      expect(depthOf(svg) < 20).toBe(true)
    }
  }
  expect([...nightProblems, ...fujiProblems, ...neonProblems].filter(line => line.startsWith('Desktop won')).length).toBe(0)
})

test('природа и Токио: включаются словом, фонари ярче во время работы, в тишине всё замирает', async ($, on) => {
  const clock = mock.clock(on)
  const saved: Record<string, unknown> = {}
  const seen = app(on, saved)
  on('turn.start', (_, e) => ({ turnId: e.turnId }))
  await $.session.start(START)
  await $.command.run({ command: 'my-theme', args: 'природа' })
  expect(seen.scene).toBe('krab-nature')
  expect(saved.theme).toBe('nature')
  await $.command.run({ command: 'my-theme', args: 'Токио' })
  expect(seen.scene).toBe('krab-tokyo')
  expect(saved.theme).toBe('tokyo')
  const both = async () => [await seenIn($, 'desktop', 'krab-nature'), await seenIn($, 'desktop', 'krab-tokyo')] as const
  const isLit = (source: string) => source.includes('.lamp{opacity:1}')

  await clock.advance(1600)
  const [fuji, city] = await both()
  expect(fuji.alt).toMatch(/у моря: краб жарит моти/)
  expect(city.alt).toMatch(/улица Токио: краб ест рамен/)
  expect(isLit(fuji.source) || isLit(city.source)).toBe(false)
  await $.turn.start({ text: 'привет', turnId: 'a' } as never)
  await clock.advance(3200)
  for (const work of await both()) {
    expect(work.alt).toMatch(/думает/)
    expect(isLit(work.source)).toBe(true)
    expect(CRAB_ONLY.test(work.source)).toBe(true)
  }
  await clock.advance(3 * 60_000)
  for (const quiet of await both()) {
    expect(PAUSED.test(quiet.source)).toBe(true)
  }
})
