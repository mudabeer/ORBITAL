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
import { SimulationControls } from './components/SimulationControls'
import { createLiveClock, pauseClock, playClock, setClockDirection, setClockRate, syncClock, type SimulationClockState } from './orbital/simulationClock'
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
    pickDefaultNoradId(dataset.satellites),
  )
  const hasUserInteractedRef = useRef(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [clock, setClock] = useState<SimulationClockState>(() => createLiveClock())
  const clockRef = useRef<SimulationClockState>(clock)
  const simulationTimeRef = useRef<number>(clock.timestampMs)
  const [showIntro, setShowIntro] = useState(() => !hasPlayedIntro)
  const [isSceneReady, setIsSceneReady] = useState(false)
  const [favorites, setFavorites] = useState<number[]>(() => readFavoriteIds())
  const [hiddenOrbitIds, setHiddenOrbitIds] = useState<number[]>([])
  const [focusedMarkerNoradId, setFocusedMarkerNoradId] = useState<number | null>(null)
  const [explorerOpen, setExplorerOpen] = useState(false)
  const [mobileSimOpen, setMobileSimOpen] = useState(false)

  useEffect(() => {
    writeFavoriteIds(favorites)
  }, [favorites])

  useEffect(() => {
    clockRef.current = clock
  }, [clock])

  const updateClock = useCallback((updater: (current: SimulationClockState) => SimulationClockState) => {
    setClock((current) => {
      const base = { ...current, timestampMs: simulationTimeRef.current }
      const next = updater(base)
      clockRef.current = next
      simulationTimeRef.current = next.timestampMs
      return next
    })
  }, [])

  useEffect(() => {
    const controller = new AbortController()

    fetchSatellites({ signal: controller.signal })
      .then((nextDataset) => {
        if (controller.signal.aborted) return
        setDataset(nextDataset)
        setIsLoadingSatellites(false)
        if (nextDataset.status === 'live' || nextDataset.status === 'cached') {
          const available = new Set(nextDataset.satellites.map((satellite) => satellite.noradId))
          setFavorites((current) => current.filter((id) => available.has(id)))
        }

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
    // Do not spin requestAnimationFrame when paused and not in live mode
    if (!clock.live && clock.direction === 0) return

    let frame = 0
    let lastCommit = performance.now()
    const tick = (time: number) => {
      if (time - lastCommit >= 80) {
        lastCommit = time
        setClock((current) => {
          const nextTimestampMs = current.live ? Date.now() : simulationTimeRef.current
          if (current.live) {
            simulationTimeRef.current = nextTimestampMs
          }
          if (nextTimestampMs === current.timestampMs) return current
          return { ...current, timestampMs: nextTimestampMs }
        })
      }
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [clock.live, clock.direction])

  const now = useMemo(() => new Date(clock.timestampMs), [clock.timestampMs])

  const telemetry = useMemo<SatelliteState | null>(() => {
    if (!selectedSatellite) return null
    return propagateSatellite(selectedSatellite, now, EARTH_RADIUS)
  }, [selectedSatellite, now])

  const handleSelectSatellite = useCallback((satellite: TrackedSatellite) => {
    hasUserInteractedRef.current = true
    setSelectedNoradId(satellite.noradId)
  }, [])

  const handleToggleFavorite = useCallback((noradId: number) => {
    setFavorites((current) =>
      current.includes(noradId) ? current.filter((id) => id !== noradId) : [...current, noradId],
    )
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

  const handleBrandClick = useCallback(() => {
    hasUserInteractedRef.current = false
    setSelectedNoradId(pickDefaultNoradId(dataset.satellites))
    setIsFollowing(false)
    setExplorerOpen(false)
    setMobileSimOpen(false)
  }, [dataset.satellites])

  const handleExplorerOpenChange = useCallback((nextOpen: boolean) => {
    setExplorerOpen(nextOpen)
    if (nextOpen) setMobileSimOpen(false)
  }, [])

  const handleMobileSimOpenChange = useCallback((nextOpen: boolean) => {
    setMobileSimOpen(nextOpen)
    if (nextOpen) setExplorerOpen(false)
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

  const telemetryOpen = selectedSatellite !== null && telemetry !== null

  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#03060d] select-none">
      <Navbar
        onBrandClick={handleBrandClick}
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
        clockRef={clockRef}
        simulationTimeRef={simulationTimeRef}
        focusedMarkerNoradId={focusedMarkerNoradId}
        selectedOrbitVisible={selectedSatellite ? !hiddenOrbitIds.includes(selectedSatellite.noradId) : false}
        isFollowing={isFollowing}
        onSelectSatellite={handleSelectSatellite}
        onStopFollow={handleStopFollow}
        onReady={handleSceneReady}
      />
      <SimulationControls
        clock={clock}
        mobileOpen={mobileSimOpen}
        onMobileOpenChange={handleMobileSimOpenChange}
        onPlay={() => updateClock(playClock)}
        onPause={() => updateClock(pauseClock)}
        onDirection={(direction) => updateClock((current) => setClockDirection(current, direction))}
        onRate={(rate) => updateClock((current) => setClockRate(current, rate))}
        onLive={() => updateClock(syncClock)}
      />
      <SatelliteExplorer
        satellites={dataset.satellites}
        selectedNoradId={selectedNoradId}
        favorites={favorites}
        isLoading={isLoadingSatellites}
        orbitVisible={selectedSatellite ? !hiddenOrbitIds.includes(selectedSatellite.noradId) : false}
        telemetryOpen={telemetryOpen}
        open={explorerOpen}
        onOpenChange={handleExplorerOpenChange}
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
