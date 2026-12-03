import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import TapeShelf from './components/TapeShelf'
import CassetteDeck from './components/CassetteDeck'
import TapePressPanel from './components/TapePressPanel'
import Underground from './components/Underground'
import { useAudioEngine } from './hooks/useAudioEngine'
import { useUnderground } from './hooks/useUnderground'
import { TAPES } from './data/tapes'
import { loadCustomTapes, saveCustomTapes, upsertCustomTape } from './utils/customTapes'
import { readTapeMemory, stopGhostVoice } from './utils/ghostVoice'
import { preloadUiSounds } from './utils/uiSounds'
import './App.css'

function App() {
  const engine = useAudioEngine()
  const [deckPowered, setDeckPowered] = useState(false)
  const [deckWakeSignal, setDeckWakeSignal] = useState(0)
  const [customTapes, setCustomTapes] = useState(() => loadCustomTapes())
  const [ghostEvent, setGhostEvent] = useState(null)
  const [undergroundOpen, setUndergroundOpen] = useState(false)
  const { listings, creators, publishedSourceIds, profile, publish, unpublish } = useUnderground()
  const lastVoiceTapeRef = useRef('')
  const pendingTapeRef = useRef(null)
  const loadTapeRef = useRef(engine.loadTape)

  useEffect(() => {
    loadTapeRef.current = engine.loadTape
  })

  useEffect(() => {
    preloadUiSounds()
  }, [])

  useEffect(() => {
    saveCustomTapes(customTapes)
  }, [customTapes])

  useEffect(() => {
    const tape = engine.loadedTape
    if (!engine.isPlaying || !tape?.isCustom || !tape.memory) {
      stopGhostVoice()
      if (!engine.isPlaying) lastVoiceTapeRef.current = ''
      return
    }
    if (lastVoiceTapeRef.current === tape.id) return
    lastVoiceTapeRef.current = tape.id
    readTapeMemory(tape)
  }, [engine.isPlaying, engine.loadedTape])

  const allTapes = useMemo(() => [...TAPES, ...customTapes], [customTapes])

  const triggerDeckWake = useCallback(() => {
    setDeckWakeSignal((n) => n + 1)
  }, [])

  const sayGhost = useCallback((situation) => {
    setGhostEvent({ id: Date.now() + Math.random(), situation })
  }, [])

  const handleCreateTape = useCallback((tape) => {
    setCustomTapes((prev) => upsertCustomTape(prev, tape))
    sayGhost('tape_printed')
  }, [sayGhost])

  const handleEject = useCallback(() => {
    sayGhost(engine.isPlaying ? 'eject_midsong' : 'tape_ejected')
    engine.eject()
  }, [engine, sayGhost])

  const handleFlipSide = useCallback(() => {
    engine.flipSide()
    sayGhost('side_flipped')
  }, [engine, sayGhost])

  const handleHauntedToggle = useCallback(() => {
    sayGhost(engine.isHaunted ? 'haunted_off' : 'haunted_on')
    engine.toggleHaunted()
  }, [engine, sayGhost])

  const handleImportTape = useCallback((tape) => {
    setCustomTapes((prev) => upsertCustomTape(prev, tape))
  }, [])

  // ── THE UNDERGROUND ──
  const openUnderground = useCallback(() => setUndergroundOpen(true), [])
  const closeUnderground = useCallback(() => setUndergroundOpen(false), [])

  const handlePublishTape = useCallback((tape) => {
    const res = publish(tape)
    if (res.ok) sayGhost('tape_published')
    return res
  }, [publish, sayGhost])

  // Load someone's tape on the existing deck. If the deck is off, queue it and
  // let the ghost point at POWER; it loads the moment the deck powers on.
  const handleLoadFromUnderground = useCallback((tape) => {
    setUndergroundOpen(false)
    if (deckPowered) {
      loadTapeRef.current(tape)
    } else {
      pendingTapeRef.current = tape
      triggerDeckWake()
    }
  }, [deckPowered, triggerDeckWake])

  const handlePowerChange = useCallback((on) => {
    setDeckPowered(on)
    if (on && pendingTapeRef.current) {
      const tape = pendingTapeRef.current
      pendingTapeRef.current = null
      loadTapeRef.current(tape)
    }
  }, [])

  const handleGhostMessage = useCallback((msg) => {
    setGhostEvent({ id: Date.now() + Math.random(), ...msg })
  }, [])

  const accentColor = engine.loadedTape?.colors?.labelAccent ?? '#ff6b00'

  return (
    <div className={`app-root ${engine.isHaunted ? 'haunted' : ''}`}>
      <div className="crt-overlay"  aria-hidden="true" />
      <div className="film-grain"   aria-hidden="true" />

      <div className="app-wrapper">
        <header className="app-header">
          <h1 className="app-title">CURSED CASSETTE</h1>
          <p className="app-subtitle">▶ haunted mixtapes from beyond the grave</p>
          <button type="button" className="app-underground-btn" onClick={openUnderground}>
            THE UNDERGROUND
            <span className="app-underground-btn__n">{listings.length}</span>
          </button>
        </header>

        <main className="app-main">
          <aside className="app-shelf-panel">
            <TapeShelf
              tapes={allTapes}
              loadedTapeId={engine.loadedTape?.id ?? null}
              isPowered={deckPowered}
              onTapeSelect={engine.loadTape}
              onBlockedAction={triggerDeckWake}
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
              onFlipSide={handleFlipSide}
              onEject={handleEject}
              onHauntedToggle={handleHauntedToggle}
              onPowerChange={handlePowerChange}
              wakeSignal={deckWakeSignal}
              ghostEvent={ghostEvent}
            />
          </section>

          <aside className="app-press-panel">
            <TapePressPanel
              isPowered={deckPowered}
              customTapes={customTapes}
              onCreateTape={handleCreateTape}
              onImportTape={handleImportTape}
              onBlockedAction={triggerDeckWake}
              onGhostMessage={handleGhostMessage}
              onPublishTape={handlePublishTape}
              onOpenUnderground={openUnderground}
              publishedSourceIds={publishedSourceIds}
              profileName={profile.name}
            />
          </aside>
        </main>
      </div>

      {undergroundOpen && (
        <Underground
          listings={listings}
          creators={creators}
          profile={profile}
          onClose={closeUnderground}
          onLoadTape={handleLoadFromUnderground}
          onUnpublish={unpublish}
        />
      )}
    </div>
  )
}

export default App
