import './CassetteTape.css';

// CassetteTape — SVG pseudo-3D cassette component
// Renders the full cassette with layered polygons for depth illusion,
// animated reels, and a shifting ribbon path.

const CASSETTE_WIDTH = 280;
const CASSETTE_HEIGHT = 170;
const EDGE_DEPTH = 10; // pixel depth for 3D edges
const REEL_CX_LEFT = 88;
const REEL_CX_RIGHT = 192;
const REEL_CY = 95;
const REEL_OUTER_R = 36;
const REEL_INNER_R = 14;
const REEL_HUB_R = 8;
const SPOKE_COUNT = 6;
const WINDOW_X = 54;
const WINDOW_Y = 62;
const WINDOW_W = 172;
const WINDOW_H = 68;
const WINDOW_RX = 8;

// Generate spoke lines for a reel
function spokeLines(cx, cy, innerR, outerR, count, color) {
  return Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * 2 * Math.PI;
    const x1 = cx + Math.cos(angle) * innerR;
    const y1 = cy + Math.sin(angle) * innerR;
    const x2 = cx + Math.cos(angle) * outerR;
    const y2 = cy + Math.sin(angle) * outerR;
    return <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} stroke={color} strokeWidth="1.5" />;
  });
}

// Ribbon path: shifts bulk from left reel to right as progress goes 0→1
// At progress=0 (tape full on left), left reel is big, right is small
// At progress=1 (tape full on right), right reel is big, left is small
function ribbonPath(progress) {
  const leftBulge = 18 - progress * 12;   // 18 → 6
  const rightBulge = 6 + progress * 12;   // 6 → 18
  const windowBottom = WINDOW_Y + WINDOW_H - 6;

  // Two curves hugging each reel at the bottom of the window
  return `
    M ${REEL_CX_LEFT - leftBulge} ${windowBottom}
    Q ${REEL_CX_LEFT} ${windowBottom + 8} ${REEL_CX_LEFT + leftBulge} ${windowBottom}
    L ${REEL_CX_RIGHT - rightBulge} ${windowBottom}
    Q ${REEL_CX_RIGHT} ${windowBottom + 8} ${REEL_CX_RIGHT + rightBulge} ${windowBottom}
  `.trim();
}

export default function CassetteTape({
  tape,
  isLoaded = false,     // true when sitting in the deck
  isPlaying = false,
  progress = 0,         // 0–1, how much tape has played
  side = 'A',
  onClick,
  className = '',
}) {
  const { colors, title } = tape;
  const reelAnimDuration = isPlaying ? '1.8s' : '0s';
  const reelAnimName = side === 'A' ? 'spinCW' : 'spinCCW';

  // Left reel spins faster as it empties (side A), right fills
  const leftSpeed = isPlaying ? `${1.8 - progress * 0.8}s` : '0s';
  const rightSpeed = isPlaying ? `${1.0 + progress * 0.8}s` : '0s';

  return (
    <div
      className={`cassette-tape ${isLoaded ? 'cassette-tape--loaded' : ''} ${className}`}
      onClick={onClick}
      role="button"
      tabIndex={0}
      aria-label={`Cassette tape: ${title}`}
      onKeyDown={(e) => e.key === 'Enter' && onClick?.()}
    >
      <svg
        viewBox={`0 0 ${CASSETTE_WIDTH + EDGE_DEPTH} ${CASSETTE_HEIGHT + EDGE_DEPTH}`}
        width="100%"
        xmlns="http://www.w3.org/2000/svg"
        className="cassette-tape__svg"
      >
        <defs>
          {/* Plastic body gradient */}
          <linearGradient id={`bodyGrad-${tape.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.bodyEdgeTop} />
            <stop offset="30%" stopColor={colors.body} />
            <stop offset="100%" stopColor={colors.bodyEdgeSide} />
          </linearGradient>

          {/* Label gradient — aged paper feel */}
          <linearGradient id={`labelGrad-${tape.id}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor={colors.label} stopOpacity="1" />
            <stop offset="100%" stopColor={colors.label} stopOpacity="0.85" />
          </linearGradient>

          {/* Window inner shadow */}
          <radialGradient id={`windowGrad-${tape.id}`} cx="50%" cy="50%" r="50%">
            <stop offset="60%" stopColor={colors.window} />
            <stop offset="100%" stopColor="#000000" />
          </radialGradient>

          {/* Reel glow when playing */}
          <filter id={`reelGlow-${tape.id}`}>
            <feGaussianBlur stdDeviation="1.5" result="blur" />
            <feMerge>
              <feMergeNode in="blur" />
              <feMergeNode in="SourceGraphic" />
            </feMerge>
          </filter>

          {/* Clip for tape window */}
          <clipPath id={`windowClip-${tape.id}`}>
            <rect
              x={WINDOW_X} y={WINDOW_Y}
              width={WINDOW_W} height={WINDOW_H}
              rx={WINDOW_RX}
            />
          </clipPath>
        </defs>

        {/* ── 3D DEPTH EDGES ── */}

        {/* Top edge (lighter — catches light) */}
        <polygon
          points={`
            0,0
            ${EDGE_DEPTH},${-EDGE_DEPTH}
            ${CASSETTE_WIDTH + EDGE_DEPTH},${-EDGE_DEPTH}
            ${CASSETTE_WIDTH},0
          `}
          fill={colors.bodyEdgeTop}
          transform={`translate(0, ${EDGE_DEPTH})`}
        />

        {/* Right edge (darker — in shadow) */}
        <polygon
          points={`
            ${CASSETTE_WIDTH},0
            ${CASSETTE_WIDTH + EDGE_DEPTH},${-EDGE_DEPTH}
            ${CASSETTE_WIDTH + EDGE_DEPTH},${CASSETTE_HEIGHT - EDGE_DEPTH}
            ${CASSETTE_WIDTH},${CASSETTE_HEIGHT}
          `}
          fill={colors.bodyEdgeSide}
          transform={`translate(0, ${EDGE_DEPTH})`}
        />

        {/* ── MAIN BODY ── */}
        <rect
          x="0" y={EDGE_DEPTH}
          width={CASSETTE_WIDTH}
          height={CASSETTE_HEIGHT}
          rx="6"
          fill={`url(#bodyGrad-${tape.id})`}
        />

        {/* Body edge highlight line */}
        <rect
          x="1" y={EDGE_DEPTH + 1}
          width={CASSETTE_WIDTH - 2}
          height="2"
          rx="1"
          fill={colors.bodyEdgeTop}
          opacity="0.4"
        />

        {/* ── LABEL ── */}
        <rect
          x="18" y={EDGE_DEPTH + 14}
          width={CASSETTE_WIDTH - 36}
          height={CASSETTE_HEIGHT - 28}
          rx="4"
          fill={`url(#labelGrad-${tape.id})`}
        />

        {/* Label accent stripe */}
        <rect
          x="18" y={EDGE_DEPTH + 14}
          width={CASSETTE_WIDTH - 36}
          height="6"
          rx="2"
          fill={colors.labelAccent}
          opacity="0.85"
        />

        {/* Tape title */}
        <text
          x={CASSETTE_WIDTH / 2}
          y={EDGE_DEPTH + 30}
          textAnchor="middle"
          fontFamily="'Bebas Neue', sans-serif"
          fontSize="13"
          fill={colors.text}
          letterSpacing="2"
        >
          {title.toUpperCase()}
        </text>

        {/* Side indicator */}
        <text
          x={CASSETTE_WIDTH / 2}
          y={EDGE_DEPTH + 46}
          textAnchor="middle"
          fontFamily="'VT323', monospace"
          fontSize="11"
          fill={colors.labelAccent}
          letterSpacing="1"
        >
          SIDE {side} ■ C-90
        </text>

        {/* ── TAPE WINDOW ── */}
        <rect
          x={WINDOW_X} y={WINDOW_Y + EDGE_DEPTH - 8}
          width={WINDOW_W} height={WINDOW_H}
          rx={WINDOW_RX}
          fill={`url(#windowGrad-${tape.id})`}
          stroke="#000"
          strokeWidth="2"
        />

        {/* Window inner rim highlight */}
        <rect
          x={WINDOW_X + 2} y={WINDOW_Y + EDGE_DEPTH - 6}
          width={WINDOW_W - 4} height={WINDOW_H - 4}
          rx={WINDOW_RX - 2}
          fill="none"
          stroke={colors.bodyEdgeTop}
          strokeWidth="0.5"
          opacity="0.3"
        />

        {/* ── REELS (inside window) ── */}
        <g clipPath={`url(#windowClip-${tape.id})`} transform={`translate(0, ${EDGE_DEPTH - 8})`}>

          {/* Left reel */}
          <g filter={isPlaying ? `url(#reelGlow-${tape.id})` : undefined}>
            {/* Outer ring */}
            <circle cx={REEL_CX_LEFT} cy={REEL_CY} r={REEL_OUTER_R}
              fill={colors.window} stroke={colors.reels} strokeWidth="2" />
            {/* Tape bulk fill — shrinks as tape plays (side A) */}
            <circle cx={REEL_CX_LEFT} cy={REEL_CY}
              r={REEL_OUTER_R - 4 - (side === 'A' ? progress * 18 : (1 - progress) * 18)}
              fill={colors.reelSpokes} opacity="0.5" />
            {/* Spinning spokes group */}
            <g style={{ transformOrigin: `${REEL_CX_LEFT}px ${REEL_CY}px`, animationName: reelAnimName, animationDuration: leftSpeed, animationTimingFunction: 'linear', animationIterationCount: 'infinite' }}>
              {spokeLines(REEL_CX_LEFT, REEL_CY, REEL_INNER_R, REEL_OUTER_R - 6, SPOKE_COUNT, colors.reelSpokes)}
            </g>
            {/* Inner hub */}
            <circle cx={REEL_CX_LEFT} cy={REEL_CY} r={REEL_HUB_R}
              fill={colors.reels} />
            <circle cx={REEL_CX_LEFT} cy={REEL_CY} r={REEL_HUB_R - 3}
              fill={colors.window} />
          </g>

          {/* Right reel */}
          <g filter={isPlaying ? `url(#reelGlow-${tape.id})` : undefined}>
            <circle cx={REEL_CX_RIGHT} cy={REEL_CY} r={REEL_OUTER_R}
              fill={colors.window} stroke={colors.reels} strokeWidth="2" />
            {/* Tape bulk fill — grows as tape plays (side A) */}
            <circle cx={REEL_CX_RIGHT} cy={REEL_CY}
              r={REEL_OUTER_R - 4 - (side === 'A' ? (1 - progress) * 18 : progress * 18)}
              fill={colors.reelSpokes} opacity="0.5" />
            <g style={{ transformOrigin: `${REEL_CX_RIGHT}px ${REEL_CY}px`, animationName: reelAnimName, animationDuration: rightSpeed, animationTimingFunction: 'linear', animationIterationCount: 'infinite' }}>
              {spokeLines(REEL_CX_RIGHT, REEL_CY, REEL_INNER_R, REEL_OUTER_R - 6, SPOKE_COUNT, colors.reelSpokes)}
            </g>
            <circle cx={REEL_CX_RIGHT} cy={REEL_CY} r={REEL_HUB_R}
              fill={colors.reels} />
            <circle cx={REEL_CX_RIGHT} cy={REEL_CY} r={REEL_HUB_R - 3}
              fill={colors.window} />
          </g>

          {/* Ribbon path */}
          <path
            d={ribbonPath(progress)}
            fill="none"
            stroke="#1a1a1a"
            strokeWidth="2.5"
            opacity="0.8"
          />
        </g>

        {/* ── SCREW DETAILS (corners) ── */}
        {[
          [10, EDGE_DEPTH + 10],
          [CASSETTE_WIDTH - 10, EDGE_DEPTH + 10],
          [10, EDGE_DEPTH + CASSETTE_HEIGHT - 10],
          [CASSETTE_WIDTH - 10, EDGE_DEPTH + CASSETTE_HEIGHT - 10],
        ].map(([cx, cy], i) => (
          <g key={i}>
            <circle cx={cx} cy={cy} r="5" fill={colors.bodyEdgeSide} stroke={colors.bodyEdgeTop} strokeWidth="0.5" />
            {/* Phillips screw cross */}
            <line x1={cx - 2.5} y1={cy} x2={cx + 2.5} y2={cy} stroke={colors.bodyEdgeTop} strokeWidth="0.8" opacity="0.6" />
            <line x1={cx} y1={cy - 2.5} x2={cx} y2={cy + 2.5} stroke={colors.bodyEdgeTop} strokeWidth="0.8" opacity="0.6" />
          </g>
        ))}

        {/* ── BOTTOM ALIGNMENT NOTCH ── */}
        <rect
          x={CASSETTE_WIDTH / 2 - 20}
          y={EDGE_DEPTH + CASSETTE_HEIGHT - 8}
          width="40" height="6"
          rx="2"
          fill={colors.bodyEdgeSide}
        />

      </svg>
    </div>
  );
}
