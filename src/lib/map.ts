import mapboxgl from 'mapbox-gl'
import 'mapbox-gl/dist/mapbox-gl.css'

export const MAPBOX_TOKEN = import.meta.env.VITE_MAPBOX_TOKEN as
  | string
  | undefined

export const DEFAULT_CENTER: [number, number] = [121.0851, 14.5764]
export const STREETS_STYLE = 'mapbox://styles/mapbox/streets-v12'
export const SATELLITE_STYLE = 'mapbox://styles/mapbox/satellite-streets-v12'

export type Coordinates = [number, number][]

export interface RouteStep {
  distance: number
  duration: number
  name: string
  maneuver: { instruction: string }
}

export interface DirectionsRoute {
  distance: number
  duration: number
  geometry: { coordinates: Coordinates }
  legs: { steps: RouteStep[] }[]
}

export type RouteProfile = 'driving-traffic' | 'walking' | 'cycling'

interface DirectionsResponse {
  routes?: DirectionsRoute[]
}

interface GeocodeResponse {
  features?: { geometry: { coordinates: [number, number] } }[]
}

export function createBaseMap(
  container: HTMLElement,
  center: [number, number] = DEFAULT_CENTER,
  zoom = 12,
) {
  mapboxgl.accessToken = MAPBOX_TOKEN ?? ''

  const map = new mapboxgl.Map({
    container,
    style: STREETS_STYLE,
    center,
    zoom,
  })
  map.addControl(new mapboxgl.NavigationControl(), 'top-right')

  return map
}

export async function searchPlace(
  query: string,
): Promise<[number, number] | null> {
  const url =
    'https://api.mapbox.com/search/geocode/v6/forward' +
    `?q=${encodeURIComponent(query)}` +
    '&country=ph&limit=1' +
    `&proximity=${DEFAULT_CENTER.join(',')}` +
    `&access_token=${MAPBOX_TOKEN ?? ''}`

  const response = await fetch(url)
  if (!response.ok) throw new Error('Search failed')

  const result = (await response.json()) as GeocodeResponse
  const first = result.features?.[0]
  return first ? first.geometry.coordinates : null
}

export async function fetchRoutes(
  profile: RouteProfile,
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
) {
  const url =
    `https://api.mapbox.com/directions/v5/mapbox/${profile}/` +
    `${from.lng},${from.lat};${to.lng},${to.lat}` +
    '?alternatives=true&geometries=geojson&overview=full&steps=true&language=en' +
    `&access_token=${MAPBOX_TOKEN ?? ''}`

  const response = await fetch(url)
  if (!response.ok) throw new Error('Directions failed')

  const result = (await response.json()) as DirectionsResponse
  return result.routes ?? []
}