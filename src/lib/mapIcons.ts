import * as L from 'leaflet'

export const venueIcon = L.divIcon({
  className: '',
  html: '<svg width="36" height="46" viewBox="0 0 36 46" xmlns="http://www.w3.org/2000/svg" style="filter:drop-shadow(0 4px 6px rgba(0,0,0,0.35))"><path d="M18 2C9.2 2 2 9 2 17.6 2 29.5 18 44 18 44s16-14.5 16-26.4C34 9 26.8 2 18 2z" fill="#FF6B1A" stroke="#ffffff" stroke-width="3"/><circle cx="18" cy="17.5" r="6.5" fill="#FFD75E"/><circle cx="18" cy="17.5" r="3" fill="#0B1426"/></svg>',
  iconSize: [36, 46],
  iconAnchor: [18, 44],
})

export const userIcon = L.divIcon({
  className: '',
  html: '<div style="width:18px;height:18px;border-radius:50%;background:#2563EB;border:3px solid #ffffff;box-shadow:0 0 0 7px rgba(37,99,235,0.25),0 2px 6px rgba(0,0,0,0.35)"></div>',
  iconSize: [18, 18],
  iconAnchor: [9, 9],
})