/** Dorso ornamental estilo Rider-Waite para el hero (Menta Nocturna). */
export function RiderWaiteCardBack({ className = "" }: { className?: string }) {
  return (
    <svg
      className={className}
      viewBox="0 0 200 300"
      xmlns="http://www.w3.org/2000/svg"
      role="img"
      aria-hidden
    >
      <defs>
        <linearGradient id="rw-bg" x1="0%" y1="0%" x2="100%" y2="100%">
          <stop offset="0%" stopColor="#1f5344" />
          <stop offset="45%" stopColor="#161d1b" />
          <stop offset="100%" stopColor="#0e1513" />
        </linearGradient>
        <linearGradient id="rw-gold" x1="0%" y1="0%" x2="0%" y2="100%">
          <stop offset="0%" stopColor="#ffe7b0" />
          <stop offset="50%" stopColor="#e6c77e" />
          <stop offset="100%" stopColor="#b39245" />
        </linearGradient>
        <radialGradient id="rw-glow" cx="50%" cy="42%" r="45%">
          <stop offset="0%" stopColor="#8fd8be" stopOpacity="0.35" />
          <stop offset="100%" stopColor="#8fd8be" stopOpacity="0" />
        </radialGradient>
      </defs>

      <g id="rider-back">
      {/* Cuerpo de la carta */}
      <rect x="4" y="4" width="192" height="292" rx="14" fill="url(#rw-bg)" />
      <rect
        x="4"
        y="4"
        width="192"
        height="292"
        rx="14"
        fill="none"
        stroke="url(#rw-gold)"
        strokeWidth="2.5"
      />
      <rect
        x="14"
        y="14"
        width="172"
        height="272"
        rx="10"
        fill="none"
        stroke="#544419"
        strokeWidth="1.5"
        opacity="0.9"
      />
      <rect x="22" y="22" width="156" height="256" rx="8" fill="none" stroke="#8fd8be" strokeWidth="0.75" opacity="0.35" />

      <ellipse cx="100" cy="128" rx="72" ry="88" fill="url(#rw-glow)" />

      <g stroke="#edcf8c" strokeWidth=".8" fill="none">
        {Array.from({length: 24}, (_, i) => (
          <path key={i} d="M96 76 L100 55 L104 76 Z" transform={`rotate(${i*15} 100 130)`} />
        ))}
        <path d="M56 37H86L100 27L114 37H144 M56 41H86L100 51L114 41H144"/>
        <circle cx="100" cy="39" r="4" fill="#edcf8c"/>
      </g>
      {/* Esquinas ornamentales */}
      {[
        [38, 38],
        [162, 38],
        [38, 262],
        [162, 262],
      ].map(([cx, cy], i) => (
        <g key={i} transform={`translate(${cx} ${cy})`} fill="none" stroke="url(#rw-gold)" strokeWidth="1.2" opacity="0.85">
          <path d="M-10,-6 L0,-14 L10,-6 M-10,6 L0,14 L10,6" />
          <circle r="2.5" fill="#e6c77e" stroke="none" />
        </g>
      ))}

      {/* Mandala central: sol · luna · estrella */}
      <g transform="translate(100 130)">
        <circle r="52" fill="none" stroke="#544419" strokeWidth="1" opacity="0.6" />
        <circle r="38" fill="none" stroke="url(#rw-gold)" strokeWidth="1.2" opacity="0.75" />
        {[0, 45, 90, 135, 180, 225, 270, 315].map((deg) => (
          <line
            key={deg}
            x1="0"
            y1="-38"
            x2="0"
            y2="-48"
            stroke="#8fd8be"
            strokeWidth="0.8"
            opacity="0.5"
            transform={`rotate(${deg})`}
          />
        ))}
        {/* Sol superior */}
        <g transform="translate(0,-22)">
          {[0, 72, 144, 216, 288].map((d) => (
            <line key={d} x1="0" y1="-10" x2="0" y2="-16" stroke="#e6c77e" strokeWidth="1" transform={`rotate(${d})`} />
          ))}
          <circle r="9" fill="#e6c77e" opacity="0.9" />
        </g>
        {/* Luna inferior */}
        <path
          d="M-6 28 A10 10 0 1 1 -6 8 A7 7 0 1 0 -6 28Z"
          fill="#abf2d8"
          opacity="0.75"
          transform="translate(0,8)"
        />
        {/* Estrella central */}
        <path
          d="M0,-14 L3.5,-3.5 L14,-3.5 L5.5,3 L9,14 L0,7 L-9,14 L-5.5,3 L-14,-3.5 L-3.5,-3.5Z"
          fill="url(#rw-gold)"
          opacity="0.95"
        />
      </g>

      {/* Banda inferior */}
      <rect x="50" y="248" width="100" height="20" rx="4" fill="#1f5344" opacity="0.85" />
      <text
        x="100"
        y="262"
        textAnchor="middle"
        fill="#e6c77e"
        fontSize="11"
        fontFamily='"Cormorant Garamond", Georgia, serif'
        letterSpacing="3"
      >
        ✦ ✦ ✦
      </text>
      </g>
    </svg>
  );
}