import { expect, test } from 'claude-code/testing'

import { born, endTurn, moodOf, moodOfTool, moodOfTools, setStatus, setWork, startTurn, tap, typed } from './life'
import type { Life } from './life'

const mood = (life: Life, at: number) => moodOf(life, at).mood

test('инструменты и команды: у каждого своё занятие', () => {
  const cases = [
    ['Read', {}, 'read'], ['Grep', {}, 'search'], ['WebSearch', {}, 'web'], ['Agent', {}, 'team'], ['Skill', {}, 'magic'],
    ['Edit', { file_path: '/a/b.ts' }, 'code'], ['Write', { file_path: '/a/b.css' }, 'paint'],
    ['Bash', { command: 'cd "/мой проект" && git commit -m "add test"' }, 'ship'],
    ['Bash', { command: 'S=/tmp/x; grep -rn test .' }, 'search'],
    ['Bash', { command: 'cat test.txt' }, 'read'],
    ['Bash', { command: 'npm run test' }, 'test'],
    ['Bash', { command: 'python3 - <<E\ngit push test\nE' }, 'command'],
    ['Bash', { command: 'git status' }, 'command'],
    ['Bash', undefined, 'command'],
    ['mcp__ccd_turn__update_plan', {}, 'plan'], ['mcp__Claude_Browser__navigate', {}, 'web'],
    ['constructor', {}, 'magic'],
  ] as const
  for (const [name, input, want] of cases) {
    expect(`${name} ${JSON.stringify(input)} ${moodOfTool(name, input)}`).toBe(`${name} ${JSON.stringify(input)} ${want}`)
  }
  expect(moodOfTools([{ name: 'Read', input: {} }, { name: 'TodoWrite', input: {} }])).toBe('read')
  expect(moodOfTools([])).toBeUndefined()
})

test('долгая команда и долгие мысли', () => {
  const life = born(0)
  startTurn(life, '', 0)
  expect(mood(life, 10)).toBe('think')
  expect(mood(life, 41_000)).toBe('coffee')
  setWork(life, 'command', 41_000)
  expect(mood(life, 50_000)).toBe('command')
  expect(mood(life, 57_000)).toBe('long')
})

test('конец ответа: готово, остановили, ошибка', () => {
  for (const [reason, want] of [['answer', 'done'], ['aborted', 'stopped'], ['error', 'sad'], ['refusal', 'sad']] as const) {
    const life = born(0)
    startTurn(life, 'а', 0)
    endTurn(life, reason, 5000)
    expect(mood(life, 5001)).toBe(want)
    expect(mood(life, 12_000)).toBe('idle')
  }
})

test('помощники в фоне и потерянный конец ответа', () => {
  const life = born(0)
  startTurn(life, '', 0)
  setStatus(life, 'busy', 0)
  life.helpers.add('h')
  expect(mood(life, 1)).toBe('think')
  endTurn(life, 'answer', 10)
  expect(mood(life, 9000)).toBe('team')
  setStatus(life, 'idle', 10_000)
  expect(mood(life, 10_001)).toBe('idle')
  startTurn(life, '', 11_000)
  setStatus(life, 'idle', 12_000)
  expect(mood(life, 12_001)).toBe('idle')
})

test('щелчки: радуется по-разному, от частых кружится голова, спящий просыпается', () => {
  const life = born(0)
  tap(life, 0)
  expect(mood(life, 1)).toBe('love')
  tap(life, 2000)
  expect(mood(life, 2001)).toBe('laugh')
  for (const at of [2500, 3000, 3500]) tap(life, at)
  expect(mood(life, 3501)).toBe('dizzy')
  expect(mood(life, 3500 + 7 * 60_000)).toBe('sleep')
  tap(life, 3500 + 7 * 60_000)
  expect(mood(life, 3501 + 7 * 60_000)).toBe('wake')
  typed(life, 3500 + 8 * 60_000)
  expect(mood(life, 3501 + 8 * 60_000)).toBe('typing')
})
