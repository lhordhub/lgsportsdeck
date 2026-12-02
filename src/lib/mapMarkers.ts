export function createVenueMarkerElement() {
  const element = document.createElement('div')
  element.style.width = '36px'
  element.style.height = '46px'
  element.style.cursor = 'pointer'
  element.innerHTML =
    '<svg width="36" height="46" viewBox="0 0 36 46" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 4px 6px rgba(0,0,0,0.35))"><path d="M18 2C9.2 2 2 9 2 17.6 2 29.5 18 44 18 44s16-14.5 16-26.4C34 9 26.8 2 18 2z" fill="#FF6B1A" stroke="#ffffff" stroke-width="3"/><circle cx="18" cy="17.5" r="6.5" fill="#FFD75E"/><circle cx="18" cy="17.5" r="3" fill="#0B1426"/></svg>'
  return element
}

export function createUserMarkerElement() {
  const element = document.createElement('div')
  element.style.width = '18px'
  element.style.height = '18px'
  element.style.borderRadius = '50%'
  element.style.background = '#2563EB'
  element.style.border = '3px solid #ffffff'
  element.style.boxShadow =
    '0 0 0 7px rgba(37,99,235,0.25), 0 2px 6px rgba(0,0,0,0.35)'
  return element
}