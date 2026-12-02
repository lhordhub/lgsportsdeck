import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import {
  Bike,
  Car,
  ExternalLink,
  Footprints,
  LocateFixed,
  MapPin,
  Navigation,
} from 'lucide-react'
import { supabase } from '../../lib/supabase'
import { useNow } from '../../lib/useNow'
import { MAPBOX_TOKEN, createBaseMap, fetchRoutes } from '../../lib/map'
import type { DirectionsRoute, RouteProfile } from '../../lib/map'
import {
  createUserMarkerElement,
  createVenueMarkerElement,
} from '../../lib/mapMarkers'
import DashboardHeader from '../../components/DashboardHeader'
import BackLink from '../../components/BackLink'

interface Venue {
  name: string
  address: string
  lat: number
  lng: number
}

interface VenueRow {
  venue_name: string
  venue_address: string
  venue_lat: number | null
  venue_lng: number | null
}

interface Point {
  lat: number
  lng: number
}

interface RouteState {
  key: string
  routes: DirectionsRoute[]
  error: string | null
}

const EMPTY_ROUTES: DirectionsRoute[] = []
const EMPTY_COLLECTION = {
  type: 'FeatureCollection' as const,
  features: [],
}

const modes: {
  id: RouteProfile
  label: string
  icon: typeof Car
  google: string
}[] = [
  { id: 'driving-traffic', label: 'Driving', icon: Car, google: 'driving' },
  { id: 'walking', label: 'Walking', icon: Footprints, google: 'walking' },
  { id: 'cycling', label: 'Cycling', icon: Bike, google: 'bicycling' },
]

function formatDistance(meters: number) {
  if (meters < 1000) return `${Math.round(meters)} m`
  return `${(meters / 1000).toFixed(1)} km`
}

function formatDuration(seconds: number) {
  const minutes = Math.max(1, Math.round(seconds / 60))
  if (minutes < 60) return `${minutes} min`
  const hours = Math.floor(minutes / 60)
  const rest = minutes % 60
  return rest === 0 ? `${hours} hr` : `${hours} hr ${rest} min`
}

function formatArrival(now: number, seconds: number) {
  if (now === 0) return ''
  return new Date(now + seconds * 1000).toLocaleTimeString('en-PH', {
    timeZone: 'Asia/Manila',
    hour: 'numeric',
    minute: '2-digit',
  })
}

export default function PlayerDirections() {
  const now = useNow()
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const userMarkerRef = useRef<mapboxgl.Marker | null>(null)

  const [venue, setVenue] = useState<Venue | null>(null)
  const [venueLoaded, setVenueLoaded] = useState(false)
  const [mapReady, setMapReady] = useState(false)
  const [userPoint, setUserPoint] = useState<Point | null>(null)
  const [locating, setLocating] = useState(false)
  const [locationError, setLocationError] = useState<string | null>(null)
  const [mode, setMode] = useState<RouteProfile>('driving-traffic')
  const [routeState, setRouteState] = useState<RouteState>({
    key: '',
    routes: EMPTY_ROUTES,
    error: null,
  })
  const [selectedIndex, setSelectedIndex] = useState(0)

  const routeKey = userPoint ? `${mode}:${userPoint.lat}:${userPoint.lng}` : ''
  const current = routeKey !== '' && routeState.key === routeKey
  const routes = current ? routeState.routes : EMPTY_ROUTES
  const routeError = current ? routeState.error : null
  const loadingRoutes = userPoint !== null && !current
  const selected = routes[selectedIndex] ?? null
  const steps = selected?.legs[0]?.steps ?? []

  useEffect(() => {
    let cancelled = false

    supabase
      .from('app_settings')
      .select('venue_name, venue_address, venue_lat, venue_lng')
      .eq('id', 1)
      .single()
      .then(({ data }) => {
        if (cancelled) return
        const row = data as VenueRow | null
        if (row && row.venue_lat !== null && row.venue_lng !== null) {
          setVenue({
            name: row.venue_name,
            address: row.venue_address,
            lat: row.venue_lat,
            lng: row.venue_lng,
          })
        }
        setVenueLoaded(true)
      })

    return () => {
      cancelled = true
    }
  }, [])

  useEffect(() => {
    const container = containerRef.current
    if (!container || !venue || !MAPBOX_TOKEN) return

    const map = createBaseMap(container, [venue.lng, venue.lat], 15)
    const venueMarker = new mapboxgl.Marker({
      element: createVenueMarkerElement(),
      anchor: 'bottom',
    })
      .setLngLat([venue.lng, venue.lat])
      .addTo(map)

    map.on('load', () => {
      map.addSource('routes-alt', { type: 'geojson', data: EMPTY_COLLECTION })
      map.addLayer({
        id: 'routes-alt-casing',
        type: 'line',
        source: 'routes-alt',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': 12 },
      })
      map.addLayer({
        id: 'routes-alt-line',
        type: 'line',
        source: 'routes-alt',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#94a3b8', 'line-width': 6 },
      })

      map.addSource('route-selected', {
        type: 'geojson',
        data: EMPTY_COLLECTION,
      })
      map.addLayer({
        id: 'route-selected-casing',
        type: 'line',
        source: 'route-selected',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#ffffff', 'line-width': 12 },
      })
      map.addLayer({
        id: 'route-selected-line',
        type: 'line',
        source: 'route-selected',
        layout: { 'line-cap': 'round', 'line-join': 'round' },
        paint: { 'line-color': '#FF6B1A', 'line-width': 7 },
      })

      map.on('click', 'routes-alt-casing', (e) => {
        const feature = e.features?.[0] as unknown as
          | { properties?: { index?: number } }
          | undefined
        const index = feature?.properties?.index
        if (typeof index === 'number') setSelectedIndex(index)
      })
      map.on('mouseenter', 'routes-alt-casing', () => {
        map.getCanvas().style.cursor = 'pointer'
      })
      map.on('mouseleave', 'routes-alt-casing', () => {
        map.getCanvas().style.cursor = ''
      })

      setMapReady(true)
    })

    mapRef.current = map

    return () => {
      venueMarker.remove()
      userMarkerRef.current?.remove()
      userMarkerRef.current = null
      map.remove()
      mapRef.current = null
    }
  }, [venue])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !userPoint) return

    if (userMarkerRef.current) {
      userMarkerRef.current.setLngLat([userPoint.lng, userPoint.lat])
      return
    }

    userMarkerRef.current = new mapboxgl.Marker({
      element: createUserMarkerElement(),
    })
      .setLngLat([userPoint.lng, userPoint.lat])
      .addTo(map)
  }, [userPoint, mapReady])

  useEffect(() => {
    if (!venue || !userPoint) return
    let cancelled = false

    fetchRoutes(mode, userPoint, { lat: venue.lat, lng: venue.lng })
      .then((result) => {
        if (cancelled) return
        setRouteState({
          key: routeKey,
          routes: result,
          error:
            result.length === 0
              ? 'No road route was found between your location and the venue. If you are on another island or far away, try the Google Maps button below.'
              : null,
        })
        setSelectedIndex(0)
      })
      .catch(() => {
        if (cancelled) return
        setRouteState({
          key: routeKey,
          routes: EMPTY_ROUTES,
          error: 'Could not load directions right now. Please try again.',
        })
      })

    return () => {
      cancelled = true
    }
  }, [venue, userPoint, mode, routeKey])

  useEffect(() => {
    const map = mapRef.current
    if (!map || !mapReady || !venue) return

    const alternatives = map.getSource('routes-alt') as
      | mapboxgl.GeoJSONSource
      | undefined
    const best = map.getSource('route-selected') as
      | mapboxgl.GeoJSONSource
      | undefined
    if (!alternatives || !best) return

    const features = routes.map((route, index) => ({
      type: 'Feature' as const,
      properties: { index },
      geometry: {
        type: 'LineString' as const,
        coordinates: route.geometry.coordinates,
      },
    }))

    alternatives.setData({
      type: 'FeatureCollection',
      features: features.filter((_, index) => index !== selectedIndex),
    })
    best.setData({
      type: 'FeatureCollection',
      features: features.filter((_, index) => index === selectedIndex),
    })

    if (userPoint) {
      const bounds = new mapboxgl.LngLatBounds(
        [venue.lng, venue.lat],
        [venue.lng, venue.lat],
      )
      bounds.extend([userPoint.lng, userPoint.lat])
      routes[selectedIndex]?.geometry.coordinates.forEach((coordinate) =>
        bounds.extend(coordinate),
      )
      map.fitBounds(bounds, { padding: 60, maxZoom: 17, duration: 800 })
    }
  }, [routes, selectedIndex, mapReady, userPoint, venue])

  function handleLocate() {
    setLocationError(null)

    if (!('geolocation' in navigator)) {
      setLocationError('This browser cannot share your location')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        setUserPoint({
          lat: position.coords.latitude,
          lng: position.coords.longitude,
        })
        setLocating(false)
      },
      (failure) => {
        setLocationError(
          failure.code === failure.PERMISSION_DENIED
            ? 'Location access was blocked. Allow it in your browser settings and try again.'
            : 'Could not get your location. Please try again.',
        )
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 30000 },
    )
  }

  const activeMode = modes.find((m) => m.id === mode) ?? modes[0]
  const googleUrl = venue
    ? `https://www.google.com/maps/dir/?api=1&destination=${venue.lat},${venue.lng}&travelmode=${activeMode.google}${
        userPoint ? `&origin=${userPoint.lat},${userPoint.lng}` : ''
      }`
    : '#'

  return (
    <div className="min-h-screen bg-cream-100">
      <DashboardHeader />

      <main className="mx-auto max-w-6xl px-4 py-8 sm:px-6">
        <BackLink to="/player" />

        <div className="mt-4 animate-fade-up">
          <h1 className="text-3xl font-extrabold text-navy-900">
            Get <span className="text-brand-gradient">Directions</span>
          </h1>
          <p className="mt-1 text-slate-500">
            Find the best road route from where you are to the courts.
          </p>
        </div>

        {!venueLoaded ? (
          <p className="mt-8 text-slate-500">Loading...</p>
        ) : !venue ? (
          <div className="mt-8 rounded-2xl border border-dashed border-orange-500/40 bg-white p-10 text-center">
            <p className="font-display text-lg font-bold text-navy-900">
              Directions are not available yet
            </p>
            <p className="mt-1 text-sm text-slate-500">
              The venue location has not been set. Please check back soon.
            </p>
          </div>
        ) : !MAPBOX_TOKEN ? (
          <p className="mt-8 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
            The map is not configured yet. Add VITE_MAPBOX_TOKEN to your .env
            file and restart the dev server.
          </p>
        ) : (
          <div className="mt-6 grid gap-6 lg:grid-cols-5">
            <div
              ref={containerRef}
              className="relative z-0 h-80 overflow-hidden rounded-2xl border border-cream-200 shadow-sm sm:h-112 lg:col-span-3 lg:h-136"
            />

            <div className="space-y-4 lg:col-span-2">
              <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
                <div className="flex items-start gap-3">
                  <span className="bg-brand-gradient flex h-11 w-11 shrink-0 items-center justify-center rounded-xl text-navy-900">
                    <MapPin className="h-5 w-5" />
                  </span>
                  <div>
                    <p className="text-sm text-slate-500">Destination</p>
                    <h2 className="text-lg font-bold text-navy-900">
                      {venue.name}
                    </h2>
                    <p className="text-sm text-slate-500">{venue.address}</p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleLocate}
                  disabled={locating}
                  className="bg-brand-gradient shadow-glow mt-4 flex w-full items-center justify-center gap-2 rounded-xl py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60"
                >
                  <LocateFixed className="h-5 w-5" />
                  {locating
                    ? 'Finding you...'
                    : userPoint
                      ? 'Update my location'
                      : 'Use my location'}
                </button>
                {locationError && (
                  <p className="mt-3 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                    {locationError}
                  </p>
                )}
                <p className="mt-2 text-xs text-slate-400">
                  Your location is used only to draw the route and is not saved.
                </p>
              </section>

              {userPoint && (
                <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
                  <div className="grid grid-cols-3 gap-2">
                    {modes.map(({ id, label, icon: Icon }) => (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setMode(id)}
                        className={`flex flex-col items-center gap-1 rounded-xl px-2 py-3 text-sm font-semibold transition ${
                          mode === id
                            ? 'bg-brand-gradient text-navy-900'
                            : 'border border-slate-200 bg-white text-navy-800 hover:border-orange-500 hover:bg-cream-50'
                        }`}
                      >
                        <Icon className="h-5 w-5" />
                        {label}
                      </button>
                    ))}
                  </div>

                  {loadingRoutes && (
                    <p className="mt-4 text-sm text-slate-500">
                      Finding the best route...
                    </p>
                  )}
                  {routeError && (
                    <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
                      {routeError}
                    </p>
                  )}

                  {routes.length > 0 && (
                    <ul className="mt-4 space-y-2">
                      {routes.map((route, index) => (
                        <li key={`${route.distance}-${route.duration}-${index}`}>
                          <button
                            type="button"
                            onClick={() => setSelectedIndex(index)}
                            className={`w-full rounded-xl border px-4 py-3 text-left transition ${
                              selectedIndex === index
                                ? 'border-orange-500 bg-orange-500/10 ring-4 ring-orange-500/15'
                                : 'border-cream-200 bg-cream-50 hover:border-orange-500'
                            }`}
                          >
                            <span className="flex items-center justify-between gap-2">
                              <span className="font-display text-xl font-bold text-navy-900">
                                {formatDuration(route.duration)}
                              </span>
                              <span
                                className={`rounded-full px-3 py-1 text-xs font-semibold ${
                                  index === 0
                                    ? 'bg-emerald-50 text-emerald-700'
                                    : 'bg-slate-100 text-slate-500'
                                }`}
                              >
                                {index === 0 ? 'Fastest' : 'Alternative'}
                              </span>
                            </span>
                            <span className="mt-1 block text-sm text-slate-500">
                              {formatDistance(route.distance)}
                              {formatArrival(now, route.duration) &&
                                ` · Arrive about ${formatArrival(now, route.duration)}`}
                            </span>
                          </button>
                        </li>
                      ))}
                    </ul>
                  )}
                </section>
              )}

              {steps.length > 0 && (
                <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-5 shadow-sm">
                  <h3 className="flex items-center gap-2 text-base font-bold text-navy-900">
                    <Navigation className="h-4 w-4 text-orange-500" />
                    Turn-by-turn directions
                  </h3>
                  <ol className="mt-3 max-h-72 space-y-3 overflow-y-auto pr-1">
                    {steps.map((step, index) => (
                      <li key={index} className="flex gap-3 text-sm">
                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-navy-900 text-xs font-bold text-gold-400">
                          {index + 1}
                        </span>
                        <span className="text-navy-800">
                          {step.maneuver.instruction}
                          {step.distance > 0 && (
                            <span className="block text-xs text-slate-400">
                              {formatDistance(step.distance)}
                            </span>
                          )}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              )}

              <a
                href={googleUrl}
                target="_blank"
                rel="noreferrer"
                className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white py-3 font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50"
              >
                <ExternalLink className="h-4 w-4 text-orange-500" />
                or Open in Google Maps
              </a>
            </div>
          </div>
        )}
      </main>
    </div>
  )
}