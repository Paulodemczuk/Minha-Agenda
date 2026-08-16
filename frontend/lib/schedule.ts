export type WeekDay = "DOM" | "SEG" | "TER" | "QUA" | "QUI" | "SEX" | "SAB"

export const WEEK_DAYS: { key: WeekDay; label: string; short: string }[] = [
  { key: "DOM", label: "Domingo", short: "Dom" },
  { key: "SEG", label: "Segunda", short: "Seg" },
  { key: "TER", label: "Terça", short: "Ter" },
  { key: "QUA", label: "Quarta", short: "Qua" },
  { key: "QUI", label: "Quinta", short: "Qui" },
  { key: "SEX", label: "Sexta", short: "Sex" },
  { key: "SAB", label: "Sábado", short: "Sáb" },
]

// Horários de início dos blocos da UnB estritamente conforme mapa_horarios do backend
export const TIME_SLOTS: string[] = [
  "08:00", // M1 (08:00 - 08:50)
  "08:50", // M2 (08:50 - 09:50)
  "10:00", // M3 (10:00 - 10:50)
  "10:50", // M4 (10:50 - 11:50)
  "11:50", // M5 (11:50 - 12:50)
  "13:00", // T1 (13:00 - 13:50)
  "14:00", // T2 (14:00 - 14:50)
  "14:50", // T3 (14:50 - 15:50)
  "16:00", // T4 (16:00 - 16:50)
  "16:50", // T5 (16:50 - 17:50)
  "18:00", // T6 (18:00 - 19:00)
  "19:00", // N1 (19:00 - 19:50)
  "19:50", // N2 (19:50 - 20:50)
  "20:50", // N3 (20:50 - 21:50)
  "21:50", // N4 (21:50 - 22:50)
]

export const UNB_SLOT_END_TIMES: Record<string, string> = {
  M1: "08:50",
  M2: "09:50",
  M3: "10:50",
  M4: "11:50",
  M5: "12:50",
  T1: "13:50",
  T2: "14:50",
  T3: "15:50",
  T4: "16:50",
  T5: "17:50",
  T6: "19:00",
  N1: "19:50",
  N2: "20:50",
  N3: "21:50",
  N4: "22:50",
}

/** Mapeamento de índices na lista TIME_SLOTS */
export const UNB_SLOT_MAP: Record<string, number> = {
  M1: 0,
  M2: 1,
  M3: 2,
  M4: 3,
  M5: 4,
  T1: 5,
  T2: 6,
  T3: 7,
  T4: 8,
  T5: 9,
  T6: 10,
  N1: 11,
  N2: 12,
  N3: 13,
  N4: 14,
}

/** Calcula a posição exata dinâmica da linha "AGORA" com base no relógio real */
export function getNowSlotPosition(): { slotIndex: number; fraction: number; isWithinSchedule: boolean } {
  const now = new Date()
  const hours = now.getHours()
  const minutes = now.getMinutes()
  const currentTotalMinutes = hours * 60 + minutes

  const slotStartMinutes = [
    480,  // M1 08:00
    530,  // M2 08:50
    600,  // M3 10:00
    650,  // M4 10:50
    710,  // M5 11:50
    780,  // T1 13:00
    840,  // T2 14:00
    890,  // T3 14:50
    960,  // T4 16:00
    1010, // T5 16:50
    1080, // T6 18:00
    1140, // N1 19:00
    1190, // N2 19:50
    1250, // N3 20:50
    1310, // N4 21:50
  ]

  if (currentTotalMinutes < 480 || currentTotalMinutes > 1370) {
    return { slotIndex: -1, fraction: 0, isWithinSchedule: false }
  }

  for (let i = 0; i < slotStartMinutes.length; i++) {
    const start = slotStartMinutes[i]
    const end = i < slotStartMinutes.length - 1 ? slotStartMinutes[i + 1] : start + 60
    if (currentTotalMinutes >= start && currentTotalMinutes < end) {
      const fraction = (currentTotalMinutes - start) / (end - start)
      return { slotIndex: i, fraction, isWithinSchedule: true }
    }
  }

  return { slotIndex: -1, fraction: 0, isWithinSchedule: false }
}

export type ClassStatus = "normal" | "cancelada" | "feriado"

export interface ScheduleClass {
  id: string
  disciplineId?: string
  semestreId?: string
  cancellationId?: string
  acronym: string
  name: string
  room: string
  color: string
  day: WeekDay
  dateStr?: string // "yyyy-mm-dd"
  /** índice inicial em TIME_SLOTS */
  startSlot: number
  /** número de blocos de aula */
  span: number
  remainingClasses: number
  status: ClassStatus
  note?: string
  hasAbsenceRegistered?: boolean
}

export interface WeekDayInfo {
  key: WeekDay
  date: string // "DD/MM"
  fullDate: string // "YYYY-MM-DD"
  isToday: boolean
}

export function getWeekDatesForOffset(weekOffset = 0): {
  dates: WeekDayInfo[]
  rangeLabel: string
  todayKey: WeekDay
} {
  const now = new Date()
  const todayStr = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`

  const currentSunday = new Date(now)
  currentSunday.setDate(now.getDate() - now.getDay())
  currentSunday.setHours(0, 0, 0, 0)

  const targetSunday = new Date(currentSunday)
  targetSunday.setDate(currentSunday.getDate() + weekOffset * 7)

  const dates: WeekDayInfo[] = WEEK_DAYS.map((w, idx) => {
    const d = new Date(targetSunday)
    d.setDate(targetSunday.getDate() + idx)

    const dayNum = String(d.getDate()).padStart(2, "0")
    const monthNum = String(d.getMonth() + 1).padStart(2, "0")
    const fullDate = `${d.getFullYear()}-${monthNum}-${dayNum}`

    return {
      key: w.key,
      date: `${dayNum}/${monthNum}`,
      fullDate,
      isToday: fullDate === todayStr,
    }
  })

  const firstDate = new Date(targetSunday)
  const lastDate = new Date(targetSunday)
  lastDate.setDate(targetSunday.getDate() + 6)

  const monthNames = [
    "Janeiro",
    "Fevereiro",
    "Março",
    "Abril",
    "Maio",
    "Junho",
    "Julho",
    "Agosto",
    "Setembro",
    "Outubro",
    "Novembro",
    "Dezembro",
  ]

  const firstDayStr = String(firstDate.getDate()).padStart(2, "0")
  const lastDayStr = String(lastDate.getDate()).padStart(2, "0")
  const monthStr = monthNames[lastDate.getMonth()]
  const yearStr = lastDate.getFullYear()

  const rangeLabel = `${firstDayStr} a ${lastDayStr} de ${monthStr} de ${yearStr}`


  const dayOfWeekIndex = now.getDay()
  const todayKey = WEEK_DAYS[dayOfWeekIndex].key

  return { dates, rangeLabel, todayKey }
}

export function getClassEndTime(cls: ScheduleClass): string {
  const lastSlotIndex = cls.startSlot + cls.span - 1
  const slotKeys = Object.keys(UNB_SLOT_MAP) as (keyof typeof UNB_SLOT_END_TIMES)[]
  const matchedKey = slotKeys.find((k) => UNB_SLOT_MAP[k] === lastSlotIndex)

  if (matchedKey && UNB_SLOT_END_TIMES[matchedKey]) {
    return UNB_SLOT_END_TIMES[matchedKey]
  }

  const endIndex = cls.startSlot + cls.span
  if (endIndex < TIME_SLOTS.length) return TIME_SLOTS[endIndex]
  return "22:50"
}

export function getClassTimeRange(cls: ScheduleClass): string {
  return `${TIME_SLOTS[cls.startSlot]} - ${getClassEndTime(cls)}`
}

export function hexToRgba(hex: string, alpha: number): string {
  const h = hex.replace("#", "")
  const r = Number.parseInt(h.substring(0, 2), 16)
  const g = Number.parseInt(h.substring(2, 4), 16)
  const b = Number.parseInt(h.substring(4, 6), 16)
  return `rgba(${r}, ${g}, ${b}, ${alpha})`
}

/** Mapeamento de dia estritamente igual ao backend: 2->SEG, 3->TER, 4->QUA, 5->QUI, 6->SEX, 7->SAB */
const UNB_DAY_MAP: Record<string, WeekDay> = {
  "2": "SEG",
  "3": "TER",
  "4": "QUA",
  "5": "QUI",
  "6": "SEX",
  "7": "SAB",
}

export interface ApiDisciplineItem {
  id: string
  semestre_id?: string
  nome: string
  sigla?: string | null
  codigo?: string | null
  professor?: string | null
  sala?: string | null
  codigo_horario?: string | null
  cor?: string | null
  horas_por_encontro: number
  limite_faltas_horas: number
  faltas_atuais_horas: number
}

/** Converte o código UnB (ex: 24M12 ou 35T23) estritamente alinhado com mapa_dias e mapa_horarios do backend */
export function parseApiDisciplineToSchedule(
  disc: ApiDisciplineItem,
  weekDates?: WeekDayInfo[],
  semesterBounds?: { data_inicio?: string; data_fim?: string },
): ScheduleClass[] {
  if (!disc.codigo_horario) return []

  const tokens = disc.codigo_horario.trim().toUpperCase().split(/\s+/)
  const result: ScheduleClass[] = []

  const hPerClass = disc.horas_por_encontro > 0 ? disc.horas_por_encontro : 2
  const limitClasses = Math.floor(disc.limite_faltas_horas / hPerClass)
  const currentAbsenceClasses = Math.floor(disc.faltas_atuais_horas / hPerClass)
  const remaining = Math.max(0, limitClasses - currentAbsenceClasses)

  for (const token of tokens) {
    const match = token.match(/^([2-7]+)([MTN])([1-6]+)$/)
    if (!match) continue

    const [, daysPart, shift, slotsPart] = match
    const dayChars = daysPart.split("")
    const slotChars = slotsPart.split("")

    for (const dChar of dayChars) {
      const weekDay = UNB_DAY_MAP[dChar]
      if (!weekDay) continue

      const dayInfo = weekDates?.find((w) => w.key === weekDay)
      const dateStr = dayInfo?.fullDate

      // Se a data do dia for anterior ao inicio ou posterior ao fim do semestre, NAO gera aula
      if (dateStr && semesterBounds?.data_inicio && dateStr < semesterBounds.data_inicio) {
        continue
      }
      if (dateStr && semesterBounds?.data_fim && dateStr > semesterBounds.data_fim) {
        continue
      }

      const firstSlotKey = `${shift}${slotChars[0]}`
      if (!(firstSlotKey in UNB_SLOT_MAP)) continue

      const startSlot = UNB_SLOT_MAP[firstSlotKey]
      const span = slotChars.length

      result.push({
        id: `${disc.id}-${weekDay}-${startSlot}-${dateStr || "nodate"}`,
        disciplineId: disc.id,
        semestreId: disc.semestre_id,
        acronym: disc.sigla || disc.nome.slice(0, 4).toUpperCase(),
        name: disc.nome,
        room: disc.sala || "UnB Campus",
        color: disc.cor || "#006633",
        day: weekDay,
        dateStr,
        startSlot,
        span,
        remainingClasses: remaining,
        status: "normal",
        hasAbsenceRegistered: false,
      })
    }
  }

  if (result.length <= 1) return result

  // Mesclar blocos de aula contíguos para a mesma disciplina no mesmo dia (ex: T6 de 18-19h + N1 de 19-19:50h)
  const byDay: Record<string, ScheduleClass[]> = {}
  for (const cls of result) {
    const key = `${cls.disciplineId}-${cls.day}-${cls.dateStr || "nodate"}`
    if (!byDay[key]) byDay[key] = []
    byDay[key].push(cls)
  }

  const mergedResult: ScheduleClass[] = []
  for (const group of Object.values(byDay)) {
    group.sort((a, b) => a.startSlot - b.startSlot)
    let current = { ...group[0] }
    for (let i = 1; i < group.length; i++) {
      const nextCls = group[i]
      if (current.startSlot + current.span === nextCls.startSlot) {
        current.span += nextCls.span
      } else {
        mergedResult.push(current)
        current = { ...nextCls }
      }
    }
    mergedResult.push(current)
  }

  return mergedResult
}

