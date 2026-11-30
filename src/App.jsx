import TapeShelf from './components/TapeShelf'
import CassetteDeck from './components/CassetteDeck'
import { useAudioEngine } from './hooks/useAudioEngine'
import { TAPES } from './data/tapes'
import './App.css'

function App() {
  const engine = useAudioEngine()

  // Pass the loaded tape's accent color as a CSS variable on the deck panel
  const accentColor = engine.loadedTape?.colors?.labelAccent ?? '#ff6b00'

  return (
    <div className={`app-root ${engine.isHaunted ? 'haunted' : ''}`}>
      <div className="crt-overlay"  aria-hidden="true" />
      <div className="film-grain"   aria-hidden="true" />

      <div className="app-wrapper">
        <header className="app-header">
          <h1 className="app-title">CURSED CASSETTE</h1>
          <p className="app-subtitle">▶ haunted mixtapes from beyond the grave</p>
        </header>

        <main className="app-main">
          <aside className="app-shelf-panel">
            <TapeShelf
              tapes={TAPES}
              loadedTapeId={engine.loadedTape?.id ?? null}
              onTapeSelect={engine.loadTape}
            />
          </aside>

          <section
            className="app-deck-panel"
            style={{ '--tape-accent': accentColor }}
          >
            <CassetteDeck
              tape={engine.loadedTape}
              isPlaying={engine.isPlaying}
              isHaunted={engine.isHaunted}
              progress={engine.progress}
              side={engine.side}
              currentTrackIndex={engine.currentTrackIndex}
              onPlay={engine.play}
              onPause={engine.pause}
              onStop={engine.stop}
              onRewind={engine.rewind}
              onFastForward={engine.fastForward}
              onFlipSide={engine.flipSide}
              onEject={engine.eject}
              onHauntedToggle={engine.toggleHaunted}
            />
          </section>
        </main>
      </div>
    </div>
  )
}

export default App
