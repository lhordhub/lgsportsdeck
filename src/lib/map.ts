import * as L from 'leaflet'
import 'leaflet/dist/leaflet.css'

export const DEFAULT_CENTER: [number, number] = [14.5764, 121.0851]

export function createBaseMap(
  container: HTMLElement,
  center: [number, number] = DEFAULT_CENTER,
  zoom = 13,
) {
  const map = L.map(container, { zoomControl: true }).setView(center, zoom)

  L.tileLayer('https://tile.openstreetmap.org/{z}/{x}/{y}.png', {
    maxZoom: 19,
    attribution:
      '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
  }).addTo(map)

  return map
}