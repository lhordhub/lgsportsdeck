import { useEffect, useRef, useState } from 'react'
import mapboxgl from 'mapbox-gl'
import { Layers, LocateFixed, MapPin, Search } from 'lucide-react'
import { supabase } from '../lib/supabase'
import {
  MAPBOX_TOKEN,
  SATELLITE_STYLE,
  STREETS_STYLE,
  createBaseMap,
  searchPlace,
} from '../lib/map'
import { createVenueMarkerElement } from '../lib/mapMarkers'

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

export default function VenueLocationCard() {
  const containerRef = useRef<HTMLDivElement>(null)
  const mapRef = useRef<mapboxgl.Map | null>(null)
  const markerRef = useRef<mapboxgl.Marker | null>(null)

  const [name, setName] = useState('')
  const [address, setAddress] = useState('')
  const [point, setPoint] = useState<Point | null>(null)
  const [satellite, setSatellite] = useState(false)
  const [loading, setLoading] = useState(true)
  const [searching, setSearching] = useState(false)
  const [locating, setLocating] = useState(false)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState<string | null>(null)

  useEffect(() => {
    const container = containerRef.current
    if (!container || !MAPBOX_TOKEN) return

    const map = createBaseMap(container)
    map.on('click', (e) => {
      setPoint({ lat: e.lngLat.lat, lng: e.lngLat.lng })
    })
    mapRef.current = map

    return () => {
      map.remove()
      mapRef.current = null
      markerRef.current = null
    }
  }, [])

  useEffect(() => {
    const map = mapRef.current
    if (!map) return

    if (!point) {
      markerRef.current?.remove()
      markerRef.current = null
      return
    }

    if (markerRef.current) {
      markerRef.current.setLngLat([point.lng, point.lat])
      return
    }

    const marker = new mapboxgl.Marker({
      element: createVenueMarkerElement(),
      anchor: 'bottom',
      draggable: true,
    })
      .setLngLat([point.lng, point.lat])
      .addTo(map)
    marker.on('dragend', () => {
      const position = marker.getLngLat()
      setPoint({ lat: position.lat, lng: position.lng })
    })
    markerRef.current = marker
  }, [point])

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
        if (row) {
          setName(row.venue_name)
          setAddress(row.venue_address)
          if (row.venue_lat !== null && row.venue_lng !== null) {
            setPoint({ lat: row.venue_lat, lng: row.venue_lng })
            mapRef.current?.jumpTo({
              center: [row.venue_lng, row.venue_lat],
              zoom: 17,
            })
          }
        }
        setLoading(false)
      })

    return () => {
      cancelled = true
    }
  }, [])

  function focusOn(lat: number, lng: number) {
    setPoint({ lat, lng })
    mapRef.current?.flyTo({ center: [lng, lat], zoom: 17 })
  }

  function toggleSatellite() {
    const next = !satellite
    setSatellite(next)
    mapRef.current?.setStyle(next ? SATELLITE_STYLE : STREETS_STYLE)
  }

  async function handleSearch() {
    setError(null)
    setSuccess(null)

    const query = address.trim()
    if (!query) {
      setError('Type the venue address first')
      return
    }

    setSearching(true)
    try {
      const result = await searchPlace(query)
      if (result) {
        focusOn(result[1], result[0])
      } else {
        setError(
          'We could not find that address. Try a shorter one (for example "Ortigas Avenue Extension, Pasig"), or click the map to place the pin yourself.',
        )
      }
    } catch {
      setError(
        'Address search is not available right now. Click the map to place the pin.',
      )
    }
    setSearching(false)
  }

  function handleLocate() {
    setError(null)
    setSuccess(null)

    if (!('geolocation' in navigator)) {
      setError('This browser cannot share your location')
      return
    }

    setLocating(true)
    navigator.geolocation.getCurrentPosition(
      (position) => {
        focusOn(position.coords.latitude, position.coords.longitude)
        setLocating(false)
      },
      () => {
        setError(
          'Could not get your location. Allow location access and try again.',
        )
        setLocating(false)
      },
      { enableHighAccuracy: true, timeout: 12000 },
    )
  }

  async function handleSave() {
    setError(null)
    setSuccess(null)

    if (!name.trim()) {
      setError('Venue name is required')
      return
    }
    if (!address.trim()) {
      setError('Venue address is required')
      return
    }
    if (!point) {
      setError('Place the venue pin on the map first')
      return
    }

    setSaving(true)
    const { error: saveError } = await supabase
      .from('app_settings')
      .update({
        venue_name: name.trim(),
        venue_address: address.trim(),
        venue_lat: Number(point.lat.toFixed(6)),
        venue_lng: Number(point.lng.toFixed(6)),
        updated_at: new Date().toISOString(),
      })
      .eq('id', 1)
    setSaving(false)

    if (saveError) {
      setError(saveError.message)
      return
    }
    setSuccess('Venue location saved')
  }

  const inputClass =
    'mt-1 w-full rounded-xl border border-slate-200 bg-cream-50 px-3 py-3 outline-none transition focus:border-orange-500 focus:ring-4 focus:ring-orange-500/15'

  const toolButton =
    'inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-navy-800 transition hover:border-orange-500 hover:bg-cream-50 disabled:opacity-60'

  return (
    <section className="animate-fade-up rounded-2xl border border-cream-200 bg-white p-6 shadow-sm">
      <div className="flex items-center gap-3">
        <span className="bg-brand-gradient flex h-11 w-11 items-center justify-center rounded-xl text-navy-900">
          <MapPin className="h-5 w-5" />
        </span>
        <div>
          <h2 className="text-lg font-bold text-navy-900">Venue location</h2>
          <p className="text-sm text-slate-500">
            Players get directions to this pin
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <label className="block text-sm font-medium text-navy-800">
          Venue name
          <input
            type="text"
            value={name}
            onChange={(e) => setName(e.target.value)}
            disabled={loading}
            className={inputClass}
          />
        </label>
        <label className="block text-sm font-medium text-navy-800">
          Address
          <input
            type="text"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            disabled={loading}
            className={inputClass}
          />
        </label>
      </div>

      <div className="mt-4 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSearch}
          disabled={searching || loading || !MAPBOX_TOKEN}
          className={toolButton}
        >
          <Search className="h-4 w-4 text-orange-500" />
          {searching ? 'Searching...' : 'Find address on map'}
        </button>
        <button
          type="button"
          onClick={handleLocate}
          disabled={locating || loading || !MAPBOX_TOKEN}
          className={toolButton}
        >
          <LocateFixed className="h-4 w-4 text-orange-500" />
          {locating ? 'Locating...' : 'Use my current location'}
        </button>
        <button
          type="button"
          onClick={toggleSatellite}
          disabled={!MAPBOX_TOKEN}
          className={toolButton}
        >
          <Layers className="h-4 w-4 text-orange-500" />
          {satellite ? 'Street view' : 'Satellite view'}
        </button>
      </div>

      {!MAPBOX_TOKEN && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          The Mapbox token is missing. Add VITE_MAPBOX_TOKEN to your .env file
          and restart the dev server.
        </p>
      )}

      <div
        ref={containerRef}
        className="relative z-0 mt-4 h-72 overflow-hidden rounded-xl border border-cream-200 sm:h-96"
      />

      <p className="mt-2 text-xs text-slate-400">
        Click the map or drag the pin to place it. Switch to satellite view and
        zoom in to put the pin right on the entrance.
        {point && ` Pin: ${point.lat.toFixed(5)}, ${point.lng.toFixed(5)}`}
      </p>

      {error && (
        <p className="mt-4 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">
          {error}
        </p>
      )}
      {success && (
        <p className="mt-4 rounded-lg bg-emerald-50 px-3 py-2 text-sm text-emerald-700">
          {success}
        </p>
      )}

      <button
        type="button"
        onClick={handleSave}
        disabled={saving || loading}
        className="bg-brand-gradient shadow-glow mt-5 w-full rounded-xl py-3 font-display font-bold text-navy-900 transition hover:-translate-y-0.5 hover:brightness-105 disabled:opacity-60 sm:w-auto sm:px-8"
      >
        {saving ? 'Saving...' : 'Save venue location'}
      </button>
    </section>
  )
}