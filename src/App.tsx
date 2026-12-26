import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  type SatelliteState,
  type TrackedSatellite,
  propagateSatellite,
} from './orbital'
import { EARTH_RADIUS } from './scene/constants'
import { SpaceScene } from './scene/SpaceScene'
import { TelemetryHud } from './components/TelemetryHud'
import { DataStatusBadge } from './components/DataStatusBadge'
import Navbar from './components/Navbar'
import OrbitalIntro from './components/OrbitalIntro'
import { SatelliteExplorer } from './components/SatelliteExplorer'
import { readFavoriteIds, writeFavoriteIds } from './components/explorerState'
import {
  type SatelliteDataset,
  fetchSatellites,
  getFallbackSatelliteDataset,
} from './services/satelliteService'

const ISS_NORAD_ID = 25544

let hasPlayedIntro = false

function pickDefaultNoradId(satellites: TrackedSatellite[]): number | null {
  const iss = satellites.find((sat) => sat.noradId === ISS_NORAD_ID)
  return iss?.noradId ?? satellites[0]?.noradId ?? null
}

export function App() {
  const [dataset, setDataset] = useState<SatelliteDataset>(() =>
    getFallbackSatelliteDataset(),
  )
  const [isLoadingSatellites, setIsLoadingSatellites] = useState(true)
  const [selectedNoradId, setSelectedNoradId] = useState<number | null>(() =>
    pickDefaultNoradId(getFallbackSatelliteDataset().satellites),
  )
  const hasUserInteractedRef = useRef(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [now, setNow] = useState(() => new Date())
  const [showIntro, setShowIntro] = useState(() => !hasPlayedIntro)
  const [isSceneReady, setIsSceneReady] = useState(false)
  const [favorites, setFavorites] = useState<number[]>(() => readFavoriteIds())
  const [hiddenOrbitIds, setHiddenOrbitIds] = useState<number[]>([])
  const [focusedMarkerNoradId, setFocusedMarkerNoradId] = useState<number | null>(null)

  useEffect(() => {
    const controller = new AbortController()

    fetchSatellites({ signal: controller.signal })
      .then((nextDataset) => {
        if (controller.signal.aborted) return
        setDataset(nextDataset)
        setIsLoadingSatellites(false)
        const available = new Set(nextDataset.satellites.map((satellite) => satellite.noradId))
        setFavorites((current) => {
          const next = current.filter((id) => available.has(id))
          writeFavoriteIds(next)
          return next
        })

        if (!hasUserInteractedRef.current) {
          setSelectedNoradId(pickDefaultNoradId(nextDataset.satellites))
        }
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setIsLoadingSatellites(false)
        }
      })

    return () => {
      controller.abort()
    }
  }, [])

  const selectedSatellite = useMemo(
    () =>
      selectedNoradId === null
        ? null
        : (dataset.satellites.find((sat) => sat.noradId === selectedNoradId) ??
          null),
    [dataset.satellites, selectedNoradId],
  )

  useEffect(() => {
    if (!selectedSatellite) return

    const id = window.setInterval(() => {
      setNow(new Date())
    }, 1000)
    return () => window.clearInterval(id)
  }, [selectedSatellite])

  const telemetry = useMemo<SatelliteState | null>(() => {
    if (!selectedSatellite) return null
    return propagateSatellite(selectedSatellite, now, EARTH_RADIUS)
  }, [selectedSatellite, now])

  const handleSelectSatellite = useCallback((satellite: TrackedSatellite) => {
    hasUserInteractedRef.current = true
    setSelectedNoradId(satellite.noradId)
    setNow(new Date())
  }, [])

  const handleToggleFavorite = useCallback((noradId: number) => {
    setFavorites((current) => {
      const next = current.includes(noradId) ? current.filter((id) => id !== noradId) : [...current, noradId]
      writeFavoriteIds(next)
      return next
    })
  }, [])

  const handleToggleOrbit = useCallback(() => {
    if (selectedNoradId === null) return
    setHiddenOrbitIds((current) => current.includes(selectedNoradId) ? current.filter((id) => id !== selectedNoradId) : [...current, selectedNoradId])
  }, [selectedNoradId])

  const handleCloseHud = useCallback(() => {
    hasUserInteractedRef.current = true
    setSelectedNoradId(null)
    setIsFollowing(false)
  }, [])

  const handleToggleFollow = useCallback(() => {
    setIsFollowing((prev) => !prev)
  }, [])

  const handleStopFollow = useCallback(() => {
    setIsFollowing(false)
  }, [])

  const handleSceneReady = useCallback(() => {
    setIsSceneReady(true)
  }, [])

  const handleIntroComplete = useCallback(() => {
    hasPlayedIntro = true
    setShowIntro(false)
  }, [])

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#03060d] select-none">
      <Navbar
        onThemeToggle={() => console.log('Theme toggled')}
        rightSlot={
          <DataStatusBadge
            satelliteCount={dataset.satellites.length}
            status={dataset.status}
            fetchedAt={dataset.fetchedAt}
            isLoading={isLoadingSatellites}
            errorMessage={dataset.errorMessage}
          />
        }
      />
      <SpaceScene
        satellites={dataset.satellites}
        selectedSatellite={selectedSatellite}
        focusedMarkerNoradId={focusedMarkerNoradId}
        selectedOrbitVisible={selectedSatellite ? !hiddenOrbitIds.includes(selectedSatellite.noradId) : false}
        isFollowing={isFollowing}
        onSelectSatellite={handleSelectSatellite}
        onStopFollow={handleStopFollow}
        onReady={handleSceneReady}
      />
      <SatelliteExplorer
        satellites={dataset.satellites}
        selectedNoradId={selectedNoradId}
        favorites={favorites}
        isLoading={isLoadingSatellites}
        orbitVisible={selectedSatellite ? !hiddenOrbitIds.includes(selectedSatellite.noradId) : false}
        onSelect={handleSelectSatellite}
        onToggleFavorite={handleToggleFavorite}
        onToggleOrbit={handleToggleOrbit}
        onMarkerFocus={setFocusedMarkerNoradId}
        onMarkerBlur={() => setFocusedMarkerNoradId(null)}
      />
      <TelemetryHud
        satellite={selectedSatellite}
        telemetry={telemetry}
        dataStatus={dataset.status}
        isFollowing={isFollowing}
        onToggleFollow={handleToggleFollow}
        onClose={handleCloseHud}
        orbitVisible={selectedSatellite ? !hiddenOrbitIds.includes(selectedSatellite.noradId) : false}
        onToggleOrbit={handleToggleOrbit}
      />
      {showIntro && (
        <OrbitalIntro
          onComplete={handleIntroComplete}
          isSceneReady={isSceneReady}
        />
      )}
    </main>
  )
}

export default App
