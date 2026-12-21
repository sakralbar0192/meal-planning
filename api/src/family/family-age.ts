export function todayIsoDate(today: Date): string {
  const year = today.getFullYear()
  const month = String(today.getMonth() + 1).padStart(2, '0')
  const day = String(today.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

export function ageYearsFromBirthDate(birthDate: string, today: Date): number {
  const [yearText, monthText, dayText] = birthDate.split('-')
  const year = Number(yearText)
  const month = Number(monthText)
  const day = Number(dayText)
  let age = today.getFullYear() - year
  const todayMonth = today.getMonth() + 1
  const todayDay = today.getDate()
  if (todayMonth < month || (todayMonth === month && todayDay < day)) {
    age -= 1
  }
  return age
}

export function effectiveAgeYears(
  record: { birthDate: string | null; ageYears: number | null },
  today: Date,
): number {
  if (record.birthDate !== null) {
    return ageYearsFromBirthDate(record.birthDate, today)
  }
  if (record.ageYears === null) {
    throw new Error('у члена семьи нет даты рождения и возраста')
  }
  return record.ageYears
}
