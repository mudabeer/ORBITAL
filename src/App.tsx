import { SpaceScene } from './scene/SpaceScene'
import { ViewportHeader } from './components/ViewportHeader'

export function App() {
  return (
    <main className="relative h-dvh w-screen overflow-hidden bg-[#03060d] select-none">
      <ViewportHeader />
      <SpaceScene />
    </main>
  )
}

export default App
