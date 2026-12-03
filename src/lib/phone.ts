const PHONE_PATTERN = /^[0-9+() -]{5,20}$/

export function isValidPhone(value: string) {
  const trimmed = value.trim()
  const digits = trimmed.replace(/[^0-9]/g, '')
  return PHONE_PATTERN.test(trimmed) && digits.length >= 5
}

export function toTelHref(value: string) {
  const trimmed = value.trim()
  const digits = trimmed.replace(/[^0-9]/g, '')
  return `tel:${trimmed.startsWith('+') ? '+' : ''}${digits}`
}