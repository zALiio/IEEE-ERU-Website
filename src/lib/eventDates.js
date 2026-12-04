const createUtcTimestamp = (year, month, day) => {
  const timestamp = Date.UTC(year, month - 1, day)
  const parsedDate = new Date(timestamp)

  if (
    parsedDate.getUTCFullYear() !== year
    || parsedDate.getUTCMonth() !== month - 1
    || parsedDate.getUTCDate() !== day
  ) {
    return null
  }

  return timestamp
}

export const getEventDateTimestamp = (value) => {
  if (typeof value !== 'string' || !value.trim()) return null

  const dateValue = value.trim()
  const isoMatch = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(dateValue)
  if (isoMatch) {
    return createUtcTimestamp(Number(isoMatch[1]), Number(isoMatch[2]), Number(isoMatch[3]))
  }

  const dayFirstMatch = /^(\d{1,2})[./-](\d{1,2})[./-](\d{4})$/.exec(dateValue)
  if (dayFirstMatch) {
    return createUtcTimestamp(Number(dayFirstMatch[3]), Number(dayFirstMatch[2]), Number(dayFirstMatch[1]))
  }

  const parsedTimestamp = Date.parse(dateValue)
  return Number.isNaN(parsedTimestamp) ? null : parsedTimestamp
}

export const sortEventsByDate = (events, direction = 'ascending') => {
  const order = direction === 'ascending' ? 1 : -1

  return [...events].sort((eventA, eventB) => {
    const dateA = getEventDateTimestamp(eventA.date)
    const dateB = getEventDateTimestamp(eventB.date)

    if (dateA === null && dateB !== null) return 1
    if (dateA !== null && dateB === null) return -1
    if (dateA !== null && dateB !== null && dateA !== dateB) {
      return (dateA - dateB) * order
    }

    return (Date.parse(eventB.created_at || '') || 0) - (Date.parse(eventA.created_at || '') || 0)
  })
}
