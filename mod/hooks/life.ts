import type { Mood, Motion } from '../types'

// Жизнь краба: что сейчас происходит в чате и какое занятие из этого следует. Без обращений к приложению.

const SECOND = 1000
const MINUTE = 60 * SECOND

/** Сколько краб ещё пишет после последней нажатой клавиши. */
const TYPING = 1.8 * SECOND
/** Думает дольше этого — греется какао. */
const LONG_THINK = 40 * SECOND
/** Команда идёт дольше этого — лепит снеговика. */
const LONG_COMMAND = 15 * SECOND
// Движущийся фон греет ноутбук, поэтому в тишине краб быстро засыпает и всё замирает.
const BORED = 20 * SECOND
const SLEEP = 40 * SECOND
/** Столько краб двигается, если в чате ничего не меняется. */
const LIVELY = MINUTE
const LIVELY_ASLEEP = 20 * SECOND
/** Пейзаж движется только в эти занятия, в остальные — один краб: это вдвое легче для ноутбука. */
const OPEN_AIR: readonly Mood[] = ['idle', 'bored', 'done', 'love', 'laugh', 'cool', 'dizzy']
/** Щелчки чаще этого считаются подряд; с четвёртого у краба кружится голова. */
const TAP_GAP = 1.2 * SECOND
const DIZZY_TAPS = 4

export type Life = {
  status: 'idle' | 'busy' | 'waiting'
  /** Идёт ли ответ в главном чате. */
  isTurn: boolean
  isPacking: boolean
  work: Mood
  workAt: number
  /** Помощники, которые сейчас работают. */
  helpers: Set<string>
  typedAt: number
  /** Короткая сценка поверх остального. */
  moment: { mood: Mood; until: number } | undefined
  /** С какого времени ничего не происходит. */
  restAt: number
  taps: number
  tapAt: number
}

export function born(at: number): Life {
  return {
    status: 'idle', isTurn: false, isPacking: false, work: 'think', workAt: at, helpers: new Set(),
    typedAt: -Infinity, moment: undefined, restAt: at, taps: 0, tapAt: -Infinity,
  }
}

/** Занятие краба сейчас и время, когда оно сменится само (Infinity — не сменится). */
export function moodOf(life: Life, at: number): { mood: Mood; until: number } {
  const { moment } = life

  if (life.status === 'waiting') {
    return { mood: 'waiting', until: Infinity }
  }
  if (moment !== undefined && at < moment.until) {
    return moment
  }
  if (at < life.typedAt + TYPING) {
    return { mood: 'typing', until: life.typedAt + TYPING }
  }
  if (life.isPacking) {
    return { mood: 'pack', until: Infinity }
  }
  if (life.isTurn || life.status === 'busy') {
    if (!life.isTurn && life.helpers.size > 0) {
      return { mood: 'team', until: Infinity }
    }

    const [limit, tired]: [number, Mood] =
      life.work === 'think' ? [LONG_THINK, 'coffee'] : life.work === 'command' ? [LONG_COMMAND, 'long'] : [Infinity, life.work]
    const turnsAt = life.workAt + limit

    return at < turnsAt ? { mood: life.work, until: turnsAt } : { mood: tired, until: Infinity }
  }

  const rest = at - life.restAt

  return rest < BORED
    ? { mood: 'idle', until: life.restAt + BORED }
    : rest < SLEEP
      ? { mood: 'bored', until: life.restAt + SLEEP }
      : { mood: 'sleep', until: Infinity }
}

/** Что движется, если последнее событие было в activeAt, и когда это сменится само. */
export function motionOf(mood: Mood, activeAt: number, at: number): { motion: Motion; until: number } {
  const until = activeAt + (mood === 'sleep' ? LIVELY_ASLEEP : LIVELY)

  return at >= until ? { motion: 'none', until: Infinity } : { motion: OPEN_AIR.includes(mood) ? 'all' : 'crab', until }
}

function play(life: Life, mood: Mood, at: number, seconds: number): void {
  life.moment = { mood, until: at + seconds * SECOND }
}

export function setStatus(life: Life, status: Life['status'], at: number): void {
  if (status === 'idle') {
    // Ничего не идёт: даже если конец ответа потерялся, краб не застрянет в работе.
    life.restAt = life.status === 'idle' ? life.restAt : at
    life.isTurn = false
    life.helpers.clear()
  }
  life.status = status
}

export function setWork(life: Life, work: Mood, at: number): void {
  if (life.work !== work) {
    life.work = work
    life.workAt = at
  }
}

export function typed(life: Life, at: number): void {
  life.typedAt = at
  life.restAt = at
}

export function startTurn(life: Life, text: string, at: number): void {
  life.isTurn = true
  life.work = 'think'
  life.workAt = at
  life.typedAt = -Infinity
  life.restAt = at
  if (text.trim() !== '') {
    play(life, 'mail', at, 2.1)
  }
}

export function endTurn(life: Life, reason: string, at: number): void {
  life.isTurn = false
  life.restAt = at
  if (reason === 'answer') {
    play(life, 'done', at, 4)
  } else if (reason === 'aborted') {
    play(life, 'stopped', at, 4)
  } else {
    play(life, 'sad', at, 6)
  }
}

/** Щёлкнули по фону: спящий просыпается, остальные радуются по очереди. */
export function tap(life: Life, at: number): void {
  const isAsleep = moodOf(life, at).mood === 'sleep'

  life.taps = at - life.tapAt < TAP_GAP ? life.taps + 1 : 1
  life.tapAt = at
  life.restAt = at
  if (isAsleep) {
    play(life, 'wake', at, 2.1)
  } else if (life.taps >= DIZZY_TAPS) {
    play(life, 'dizzy', at, 4)
  } else if (life.taps === 1) {
    const joys = ['love', 'laugh', 'cool'] as const
    const last = joys.findIndex(joy => joy === life.moment?.mood)
    play(life, joys[(last + 1) % joys.length] ?? 'love', at, 4)
  }
}

// ---------- какой инструмент — какое занятие ----------

const TOOLS: Record<string, Mood> = {
  Read: 'read', ReadMcpResourceTool: 'read', ReadMcpResourceDirTool: 'read', TaskOutput: 'read',
  Grep: 'search', Glob: 'search', LS: 'search', LSP: 'search', ToolSearch: 'search', ListMcpResourcesTool: 'search',
  WebSearch: 'web', WebFetch: 'web',
  Edit: 'code', MultiEdit: 'code', Write: 'code', NotebookEdit: 'code',
  Bash: 'command', PowerShell: 'command',
  Agent: 'team', Task: 'team', Workflow: 'team', SendMessage: 'team',
  TodoWrite: 'plan', TaskCreate: 'plan', TaskUpdate: 'plan', TaskList: 'plan', EnterPlanMode: 'plan', ExitPlanMode: 'plan',
  AskUserQuestion: 'think', SendUserFile: 'ship', Skill: 'magic',
}

/** Подключённые сервисы зовутся mcp__сервер__действие. */
const SERVICES: readonly (readonly [RegExp, Mood])[] = [
  [/update_plan|wrap_up/, 'plan'],
  [/start_session|hand_off/, 'team'],
  [/browser|chrome|simulator/i, 'web'],
  [/image|draw|visualize|canvas/i, 'paint'],
  [/search|list|find/i, 'search'],
  [/read|get_/i, 'read'],
]

const PICTURE = /\.(css|scss|svg|html?|png|jpe?g|gif|webp)$/i

export function moodOfTool(name: string, input: unknown): Mood {
  const given = typeof input === 'object' && input !== null ? (input as Record<string, unknown>) : {}
  const own = Object.hasOwn(TOOLS, name) ? TOOLS[name] : undefined

  if (own === 'command') {
    return moodOfCommand(typeof given.command === 'string' ? given.command : '')
  }
  if (own === 'code') {
    return PICTURE.test(String(given.file_path ?? '')) ? 'paint' : 'code'
  }

  return own ?? SERVICES.find(([word]) => word.test(name))?.[1] ?? 'magic'
}

function moodOfCommand(command: string): Mood {
  // Смотрим только начало: дальше может лежать текст файла. Переходы в папку и переменные — не дело.
  const main = (command.split('<<')[0] ?? '').slice(0, 400).replace(/^(\s*(cd\s[^;&|\n]*|\w+=("[^"]*"|'[^']*'|[^\s;&]*))\s*(&&|;|\n)\s*)+/, '')

  if (/\bgit\b[^;&|\n]*\s(commit|push|merge|tag)\b|\bgh\s+(pr|release|repo)\s+(create|merge)\b|\bdeploy\b|\bnpm\s+publish\b/.test(main)) {
    return 'ship'
  }
  if (/^\s*(rg|grep|find|ls|fd)\b/.test(main)) {
    return 'search'
  }
  if (/^\s*(cat|head|tail|sed\s+-n|less|wc)\b/.test(main)) {
    return 'read'
  }
  if (/\b(tests?|pytest|vitest|jest|validate|lint|tsc|typecheck)\b/.test(main)) {
    return 'test'
  }

  return /^\s*(curl|wget)\b/.test(main) ? 'web' : 'command'
}

/** Несколько инструментов сразу: план ведут попутно, поэтому показываем то, что рядом с ним. */
export function moodOfTools(uses: readonly { name: string; input: unknown }[]): Mood | undefined {
  const moods = uses.map(use => moodOfTool(use.name, use.input))

  return moods.filter(mood => mood !== 'plan').at(-1) ?? moods.at(-1)
}
