const UUID_PATTERN =
  /[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}/i

export function extractToken(text: string) {
  const match = text.match(UUID_PATTERN)
  return match ? match[0].toLowerCase() : null
}

export function isUuid(value: string) {
  return new RegExp(`^${UUID_PATTERN.source}$`, 'i').test(value)
}