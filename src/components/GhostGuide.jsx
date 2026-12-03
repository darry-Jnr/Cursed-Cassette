import { useCallback, useEffect, useRef, useState } from 'react';
import { GHOST_FALLBACKS, LOCAL_SITUATIONS, SITUATION_STYLE, getFallbackLine } from '../data/ghostMessages';
import './GhostGuide.css';

const SITUATIONS = {
  WAKE: 'power_off_click',
  POWER_ON: 'power_on',
  TAPE_READY: 'tape_ready',
  TAPE_INSERTED: 'tape_inserted',
  TAPE_FINISHED: 'tape_finished',
  BAD_CODE: 'bad_code',
};

function stripHtml(text) {
  return String(text).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim();
}

function wordCount(text) {
  const t = text.trim();
  if (!t) return 0;
  return t.split(/\s+/).length;
}

async function fetchGhostLine(situation, timeoutMs = 1500) {
  const fallback = getFallbackLine(situation);
  const fallbackText = typeof fallback === 'string' ? fallback : fallback?.text || 'Boo. Try again.';
  if (typeof fetch !== 'function') return fallbackText;

  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch('/api/ghost', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ situation }),
      signal: controller.signal,
    });
    clearTimeout(timer);
    if (!res.ok) return fallbackText;
    const data = await res.json();
    const raw = typeof data?.line === 'string' ? data.line : '';
    let line = stripHtml(raw).replace(/^["'`]+|["'`]+$/g, '').trim();
    if (!line || wordCount(line) < 2) return fallbackText;
    if (wordCount(line) > 15) line = line.split(/\s+/).slice(0, 15).join(' ').replace(/[,:;-]+$/, '') + '.';
    return line;
  } catch {
    clearTimeout(timer);
    return fallbackText;
  }
}

function getSituationStyle(situation) {
  return SITUATION_STYLE[situation] || 'label';
}

function usesTypewriter(style, reduceMotion) {
  if (reduceMotion) return false;
  return style.includes('whisper') || style.includes('thought');
}

export default function GhostGuide({
  containerRef,
  homeRef,
  powerRef,
  isPowered,
  isBooting,
  hasTape,
  isPlaying,
  progress,
  side: _side,
  wakeSignal = 0,
  externalEvent = null,
}) {
  void _side;
  const [visible, setVisible] = useState(false);
  const [bubbleStyle, setBubbleStyle] = useState('label');
  const [displayText, setDisplayText] = useState('');
  const [phase, setPhase] = useState('home'); // home | to-power | at-power | returning | fading
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [reduceMotion, setReduceMotion] = useState(false);

  const timersRef = useRef([]);
  const lastWakeSignalRef = useRef(0);
  const lastExternalIdRef = useRef(0);
  const shownHintsRef = useRef({ powerOn: false, noTape: false, needPlay: false, tapeFinished: false, badCode: false });
  const prevPoweredRef = useRef(isPowered);
  const prevBootingRef = useRef(isBooting);
  const phaseRef = useRef(phase);
  const requestIdRef = useRef(0);
  const typewriterRef = useRef(null);

  useEffect(() => {
    phaseRef.current = phase;
  }, [phase]);

  const clearTimers = useCallback(() => {
    timersRef.current.forEach(clearTimeout);
    timersRef.current = [];
  }, []);

  const clearTypewriter = useCallback(() => {
    if (typewriterRef.current) {
      clearInterval(typewriterRef.current);
      typewriterRef.current = null;
    }
  }, []);

  const later = useCallback((fn, ms) => {
    const id = setTimeout(fn, ms);
    timersRef.current.push(id);
    return id;
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => setReduceMotion(mq.matches);
    update();
    mq.addEventListener?.('change', update);
    return () => mq.removeEventListener?.('change', update);
  }, []);

  const measure = useCallback(() => {
    const container = containerRef?.current;
    const home = homeRef?.current;
    const power = powerRef?.current;
    if (!container || !home || !power) return null;
    const c = container.getBoundingClientRect();
    const h = home.getBoundingClientRect();
    const p = power.getBoundingClientRect();
    return {
      home: { x: h.left - c.left + h.width / 2 - 14, y: h.top - c.top + h.height / 2 - 14 },
      power: { x: p.left - c.left - 36, y: p.top - c.top + p.height / 2 - 14 },
    };
  }, [containerRef, homeRef, powerRef]);

  const goHome = useCallback((immediate = false) => {
    const m = measure();
    clearTimers();
    clearTypewriter();
    requestIdRef.current += 1;
    if (!m) {
      setVisible(false);
        setDisplayText('');
      setPhase('home');
      return;
    }
    if (immediate || reduceMotion) {
      setPos(m.home);
      setPhase('fading');
      later(() => {
        setVisible(false);
            setDisplayText('');
        setPhase('home');
      }, 180);
      return;
    }
    setDisplayText('');
    setPhase('returning');
    setPos(m.home);
    later(() => {
      setVisible(false);
      setPhase('home');
    }, 850);
  }, [measure, clearTimers, clearTypewriter, later, reduceMotion]);

  const revealText = useCallback((text, style) => {
    clearTypewriter();
    if (!usesTypewriter(style, reduceMotion)) {
      setDisplayText(text);
      return;
    }
    let i = 0;
    setDisplayText('');
    typewriterRef.current = setInterval(() => {
      i += 1;
      setDisplayText(text.slice(0, i));
      if (i >= text.length) {
        clearTypewriter();
      }
    }, 28);
  }, [clearTypewriter, reduceMotion]);

  const showLine = useCallback((situation, line) => {
    const style = getSituationStyle(situation);
    setBubbleStyle(style);
    revealText(line, style);
  }, [revealText]);

  const requestLine = useCallback((situation) => {
    const reqId = ++requestIdRef.current;
    if (situation === SITUATIONS.BAD_CODE) {
      showLine(situation, 'That code is cursed. Try another.');
      return;
    }
    // Reactions to user actions: instant, local lines, no network call.
    if (LOCAL_SITUATIONS.has(situation)) {
      showLine(situation, getFallbackLine(situation).text);
      return;
    }
    // Wait for AI; fallback resolves fast on timeout/error/invalid response.
    fetchGhostLine(situation).then((line) => {
      if (requestIdRef.current !== reqId) return;
      showLine(situation, line);
    });
  }, [showLine]);

  const showWakeHint = useCallback(() => {
    const m = measure();
    if (!m) return;
    clearTimers();
    clearTypewriter();
    setVisible(true);
    setDisplayText('');
    setBubbleStyle(getSituationStyle(SITUATIONS.WAKE));
    setPos(m.home);

    // Pulse POWER button
    const btn = powerRef?.current;
    if (btn) {
      btn.classList.remove('cassette-deck__power-btn--ghost-pulse');
      void btn.offsetWidth;
      btn.classList.add('cassette-deck__power-btn--ghost-pulse');
      later(() => btn.classList.remove('cassette-deck__power-btn--ghost-pulse'), 1400);
    }

    requestLine(SITUATIONS.WAKE);

    if (reduceMotion) {
      setPhase('at-power');
      setPos(m.power);
      later(() => goHome(true), 3000);
      return;
    }

    setPhase('to-power');
    requestAnimationFrame(() => {
      requestAnimationFrame(() => setPos(m.power));
    });
    later(() => setPhase('at-power'), 820);
    later(() => goHome(false), 3000);
  }, [measure, clearTimers, clearTypewriter, later, powerRef, reduceMotion, goHome, requestLine]);

  const showContextHint = useCallback((situation) => {
    const m = measure();
    if (!m) return;
    clearTimers();
    clearTypewriter();
    setVisible(true);
    setPos(m.home);
    setPhase(reduceMotion ? 'fading' : 'home');
    setDisplayText('');
    setBubbleStyle(getSituationStyle(situation));
    requestLine(situation);
    later(() => goHome(reduceMotion), 3000);
  }, [measure, clearTimers, clearTypewriter, later, goHome, reduceMotion, requestLine]);

  // Wake signal from parent
  useEffect(() => {
    if (!wakeSignal || wakeSignal === lastWakeSignalRef.current) return;
    lastWakeSignalRef.current = wakeSignal;
    if (!isPowered) {
      const id = setTimeout(() => showWakeHint(), 0);
      return () => clearTimeout(id);
    }
  }, [wakeSignal, isPowered, showWakeHint]);

  // Power on transition
  useEffect(() => {
    const wasPowered = prevPoweredRef.current;
    const wasBooting = prevBootingRef.current;
    prevPoweredRef.current = isPowered;
    prevBootingRef.current = isBooting;

    if (isPowered && !wasPowered) {
      const id = setTimeout(() => {
        shownHintsRef.current.powerOn = true;
        showContextHint(SITUATIONS.POWER_ON);
      }, 0);
      return () => clearTimeout(id);
    }

    if (isBooting && !wasBooting) {
      if (phaseRef.current === 'at-power' || phaseRef.current === 'to-power') {
        const id = setTimeout(() => goHome(reduceMotion), 0);
        return () => clearTimeout(id);
      }
    }
  }, [isPowered, isBooting, goHome, reduceMotion, showContextHint]);

  // Context hints
  useEffect(() => {
    if (!isPowered || isBooting) return;
    if (!hasTape) {
      const id = later(() => {
        if (shownHintsRef.current.noTape) return;
        if (phaseRef.current !== 'home' && phaseRef.current !== 'fading') return;
        shownHintsRef.current.noTape = true;
        showContextHint(SITUATIONS.TAPE_READY);
      }, 900);
      return () => clearTimeout(id);
    }
  }, [isPowered, isBooting, hasTape, later, showContextHint]);

  useEffect(() => {
    if (!isPowered || isBooting || !hasTape) return;
    if (!isPlaying) {
      const id = later(() => {
        if (shownHintsRef.current.needPlay) return;
        if (phaseRef.current !== 'home' && phaseRef.current !== 'fading') return;
        shownHintsRef.current.needPlay = true;
        showContextHint(SITUATIONS.TAPE_INSERTED);
      }, 900);
      return () => clearTimeout(id);
    }
    shownHintsRef.current.needPlay = true;
  }, [isPowered, isBooting, hasTape, isPlaying, later, showContextHint]);

  useEffect(() => {
    if (!isPowered || isBooting || !hasTape) return;
    if (!isPlaying && progress >= 0.995) {
      if (shownHintsRef.current.tapeFinished) return;
      if (phaseRef.current !== 'home' && phaseRef.current !== 'fading') return;
      shownHintsRef.current.tapeFinished = true;
      const id = setTimeout(() => showContextHint(SITUATIONS.TAPE_FINISHED), 0);
      return () => clearTimeout(id);
    }
  }, [isPowered, isBooting, hasTape, isPlaying, progress, later, showContextHint]);

  useEffect(() => {
    if (!externalEvent?.id || externalEvent.id === lastExternalIdRef.current) return;
    lastExternalIdRef.current = externalEvent.id;
    const id = setTimeout(() => {
      const situation = externalEvent.situation;
      if (situation && GHOST_FALLBACKS[situation]) {
        showContextHint(situation);
        return;
      }
      const text = stripHtml(externalEvent.text || '').trim();
      if (!text) return;
      const style = externalEvent.style || 'label';
      const m = measure();
      if (!m) return;
      clearTimers();
      clearTypewriter();
      setVisible(true);
      setPos(m.home);
      setPhase(reduceMotion ? 'fading' : 'home');
      setBubbleStyle(style);
      revealText(text, style);
      later(() => goHome(reduceMotion), 3000);
    }, 0);
    return () => clearTimeout(id);
  }, [externalEvent, showContextHint, measure, clearTimers, clearTypewriter, reduceMotion, revealText, later, goHome]);

  useEffect(() => () => {
    clearTimers();
    clearTypewriter();
  }, [clearTimers, clearTypewriter]);

  useEffect(() => {
    const icon = homeRef?.current?.querySelector('.cassette-deck__haunted-icon');
    if (!icon) return undefined;
    icon.style.opacity = visible ? '0' : '';
    return () => { icon.style.opacity = ''; };
  }, [visible, homeRef]);

  if (!visible) return null;

  const floating = phase === 'to-power' || phase === 'at-power' || phase === 'returning';
  const bubbleBelow = pos.y < 70;
  const bubbleClasses = [
    'ghost-guide__bubble',
    ...bubbleStyle.split(/\s+/).filter(Boolean).map((s) => `ghost-guide__bubble--${s}`),
    // The ghost lives at the right edge of the deck, so the bubble always opens to the left.
    'ghost-guide__bubble--left',
    bubbleBelow ? 'ghost-guide__bubble--below' : '',
  ].join(' ');

  return (
    <div
      className={[
        'ghost-guide',
        `ghost-guide--${phase}`,
        reduceMotion ? 'ghost-guide--reduce-motion' : '',
      ].join(' ')}
      style={{ transform: `translate(${pos.x}px, ${pos.y}px)` }}
      aria-hidden="true"
    >
      <div className={`ghost-guide__sprite ${floating ? 'ghost-guide__sprite--bob' : ''}`}>👻</div>
      {displayText && (
        <div className={bubbleClasses} role="status">
          <span className="ghost-guide__bubble-text">{displayText}</span>
        </div>
      )}
    </div>
  );
}
