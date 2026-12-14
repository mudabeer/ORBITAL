import { useCallback, useEffect, useMemo, useState } from 'react'
import issOmm from './data/iss-omm.json'
import {
  type OmmRecord,
  type SatelliteState,
  parseOmmRecord,
  propagateSatellite,
} from './orbital'
import { EARTH_RADIUS } from './scene/constants'
import { SpaceScene } from './scene/SpaceScene'
import { TelemetryHud } from './components/TelemetryHud'
import Navbar from './components/Navbar'
import OrbitalIntro from './components/OrbitalIntro'

let hasPlayedIntro = false

export function App() {
  const iss = useMemo(() => parseOmmRecord(issOmm as OmmRecord), [])

  const [isSelected, setIsSelected] = useState(false)
  const [isFollowing, setIsFollowing] = useState(false)
  const [telemetry, setTelemetry] = useState<SatelliteState | null>(null)
  const [showIntro, setShowIntro] = useState(() => !hasPlayedIntro)
  const [isSceneReady, setIsSceneReady] = useState(false)

  useEffect(() => {
    if (!isSelected || !iss) {
      setTelemetry(null)
      return
    }

    const update = () => {
      setTelemetry(propagateSatellite(iss, new Date(), EARTH_RADIUS))
    }

    update()
    const id = window.setInterval(update, 1000)
    return () => window.clearInterval(id)
  }, [isSelected, iss])

  const handleSelectIss = useCallback(() => {
    setIsSelected(true)
  }, [])

  const handleCloseHud = useCallback(() => {
    setIsSelected(false)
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
      <Navbar onThemeToggle={() => console.log('Theme toggled')} />
      <SpaceScene
        satellite={iss}
        isSelected={isSelected}
        isFollowing={isFollowing}
        onSelectSatellite={handleSelectIss}
        onStopFollow={handleStopFollow}
        onReady={handleSceneReady}
      />
      <TelemetryHud
        satellite={isSelected ? iss : null}
        telemetry={telemetry}
        isFollowing={isFollowing}
        onToggleFollow={handleToggleFollow}
        onClose={handleCloseHud}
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
