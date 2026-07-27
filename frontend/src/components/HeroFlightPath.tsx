export function HeroFlightPath() {
  return (
    <svg
      viewBox="0 0 600 220"
      fill="none"
      className="w-full max-w-xl"
      aria-hidden="true"
    >
      <defs>
        <linearGradient id="pathGradient" x1="0" y1="0" x2="600" y2="0" gradientUnits="userSpaceOnUse">
          <stop offset="0%" stopColor="#a78bfa" />
          <stop offset="60%" stopColor="#818cf8" />
          <stop offset="100%" stopColor="#22d3ee" />
        </linearGradient>
      </defs>

      {/* origin: raw email */}
      <g className="float">
        <rect x="12" y="86" width="120" height="60" rx="10" fill="#150f24" stroke="#2c2447" />
        <line x1="26" y1="104" x2="108" y2="104" stroke="#4b3e73" strokeWidth="3" strokeLinecap="round" />
        <line x1="26" y1="116" x2="90" y2="116" stroke="#4b3e73" strokeWidth="3" strokeLinecap="round" />
        <line x1="26" y1="128" x2="100" y2="128" stroke="#4b3e73" strokeWidth="3" strokeLinecap="round" />
      </g>

      {/* flight path */}
      <path
        className="flight-path"
        d="M140 116 C 250 40, 350 190, 460 110"
        stroke="url(#pathGradient)"
        strokeWidth="2.5"
        strokeLinecap="round"
      />

      {/* traveling plane */}
      <g>
        <circle cx="300" cy="110" r="5" fill="#22d3ee">
          <animateMotion
            dur="3.2s"
            repeatCount="indefinite"
            path="M -160 6 C -50 -70, 50 80, 160 0"
          />
        </circle>
      </g>

      {/* destination: polished reply */}
      <g className="float" style={{ animationDelay: "0.6s" }}>
        <rect
          x="468"
          y="76"
          width="120"
          height="72"
          rx="12"
          fill="#1c1530"
          stroke="#8b5cf6"
          strokeOpacity="0.5"
        />
        <line x1="482" y1="96" x2="576" y2="96" stroke="#a78bfa" strokeWidth="3" strokeLinecap="round" />
        <line x1="482" y1="108" x2="560" y2="108" stroke="#a78bfa" strokeWidth="3" strokeLinecap="round" />
        <line x1="482" y1="120" x2="568" y2="120" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" />
        <line x1="482" y1="132" x2="540" y2="132" stroke="#6366f1" strokeWidth="3" strokeLinecap="round" />
      </g>
    </svg>
  );
}
