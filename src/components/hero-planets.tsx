export function JupiterPlanet({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`hero-sun-orb pointer-events-none select-none ${className}`}
    >
      <svg
        viewBox="0 0 140 140"
        className="size-24 drop-shadow-[0_0_32px_var(--gold-glow)] sm:size-28"
        fill="none"
      >
        <defs>
          <radialGradient id="jupiter-sphere" cx="34%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFF2CE" />
            <stop offset="35%" stopColor="#E6A85C" />
            <stop offset="72%" stopColor="#B86B2B" />
            <stop offset="100%" stopColor="#4A2312" />
          </radialGradient>
          <radialGradient id="jupiter-atmosphere" cx="50%" cy="50%" r="50%">
            <stop offset="72%" stopColor="#FACC6B" stopOpacity="0" />
            <stop offset="90%" stopColor="#FACC6B" stopOpacity="0.24" />
            <stop offset="100%" stopColor="#FACC6B" stopOpacity="0" />
          </radialGradient>
          <radialGradient id="jupiter-shadow" cx="30%" cy="28%" r="75%">
            <stop offset="55%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#090418" stopOpacity="0.58" />
          </radialGradient>
          <clipPath id="jupiter-clip">
            <circle cx="70" cy="70" r="52" />
          </clipPath>
        </defs>

        {/* Outer atmospheric aura */}
        <circle cx="70" cy="70" r="66" fill="url(#jupiter-atmosphere)" />

        {/* Planet body + cloud bands */}
        <g clipPath="url(#jupiter-clip)">
          <circle cx="70" cy="70" r="52" fill="url(#jupiter-sphere)" />

          {/* Equatorial and temperate cloud belts */}
          <path
            d="M14 42 Q45 37 72 42 T126 40 L126 51 Q95 55 68 50 T14 52 Z"
            fill="#8C481E"
            opacity="0.52"
          />
          <path
            d="M14 55 Q46 60 74 55 T126 57 L126 65 Q92 61 64 66 T14 64 Z"
            fill="#FCE8BF"
            opacity="0.46"
          />
          <path
            d="M14 68 Q48 64 76 70 T126 68 L126 79 Q90 83 62 78 T14 80 Z"
            fill="#9C4D1E"
            opacity="0.56"
          />
          <path
            d="M14 84 Q45 88 78 83 T126 85 L126 94 Q92 90 60 95 T14 93 Z"
            fill="#F4D7A2"
            opacity="0.38"
          />
          <path
            d="M18 98 Q50 95 75 100 T124 98 L124 109 Q88 112 58 108 T18 109 Z"
            fill="#6E3515"
            opacity="0.52"
          />

          {/* Great Red Spot */}
          <ellipse
            cx="86"
            cy="83"
            rx="12"
            ry="7.5"
            transform="rotate(-6 86 83)"
            fill="#C94B24"
            opacity="0.9"
          />
          <ellipse
            cx="85"
            cy="82.5"
            rx="7"
            ry="4"
            transform="rotate(-6 85 82.5)"
            fill="#EE7E4E"
            opacity="0.72"
          />

          {/* Spherical shading */}
          <circle cx="70" cy="70" r="52" fill="url(#jupiter-shadow)" />
        </g>

        {/* Subtle sunlit rim highlight */}
        <circle
          cx="70"
          cy="70"
          r="51.5"
          stroke="#FFE7A8"
          strokeOpacity="0.32"
          strokeWidth="1"
        />
      </svg>
    </div>
  );
}

export function SaturnPlanet({ className = "" }: { className?: string }) {
  return (
    <div
      aria-hidden="true"
      className={`hero-moon-orb pointer-events-none select-none ${className}`}
    >
      <svg
        viewBox="0 0 180 120"
        className="w-28 drop-shadow-[0_0_26px_var(--gold-glow)] sm:w-36"
        fill="none"
      >
        <defs>
          <radialGradient id="saturn-sphere" cx="35%" cy="30%" r="72%">
            <stop offset="0%" stopColor="#FFF7D6" />
            <stop offset="38%" stopColor="#E9C77B" />
            <stop offset="75%" stopColor="#B88E44" />
            <stop offset="100%" stopColor="#5C4118" />
          </radialGradient>
          <linearGradient
            id="saturn-ring-grad"
            x1="0%"
            y1="0%"
            x2="100%"
            y2="0%"
          >
            <stop offset="0%" stopColor="#D6B166" stopOpacity="0.28" />
            <stop offset="22%" stopColor="#F8E2A6" stopOpacity="0.88" />
            <stop offset="50%" stopColor="#FFF4CC" stopOpacity="0.95" />
            <stop offset="78%" stopColor="#E6BF6F" stopOpacity="0.85" />
            <stop offset="100%" stopColor="#B88E44" stopOpacity="0.28" />
          </linearGradient>
          <radialGradient id="saturn-shadow" cx="32%" cy="28%" r="74%">
            <stop offset="55%" stopColor="#000000" stopOpacity="0" />
            <stop offset="100%" stopColor="#0A0618" stopOpacity="0.55" />
          </radialGradient>
          <clipPath id="saturn-clip">
            <circle cx="90" cy="60" r="30" />
          </clipPath>
        </defs>

        {/* Back half of Saturn's tilted rings */}
        <g transform="rotate(-18 90 60)">
          <path
            d="M 16 60 A 74 18 0 0 1 164 60"
            stroke="url(#saturn-ring-grad)"
            strokeWidth="10"
            strokeLinecap="round"
            opacity="0.72"
          />
          <path
            d="M 27 60 A 63 14 0 0 1 153 60"
            stroke="#FFF4CC"
            strokeWidth="2.5"
            opacity="0.45"
          />
        </g>

        {/* Saturn body with subtle golden atmospheric bands */}
        <g clipPath="url(#saturn-clip)">
          <circle cx="90" cy="60" r="30" fill="url(#saturn-sphere)" />
          <path
            d="M56 46 Q90 42 124 46 L124 52 Q90 49 56 52 Z"
            fill="#C79F52"
            opacity="0.4"
          />
          <path
            d="M56 58 Q90 62 124 58 L124 65 Q90 68 56 65 Z"
            fill="#FFF0C4"
            opacity="0.35"
          />
          <path
            d="M56 70 Q90 67 124 70 L124 77 Q90 80 56 77 Z"
            fill="#9B7330"
            opacity="0.45"
          />
          <circle cx="90" cy="60" r="30" fill="url(#saturn-shadow)" />
        </g>

        {/* Front half of Saturn's tilted rings crossing in front of the sphere */}
        <g transform="rotate(-18 90 60)">
          <path
            d="M 16 60 A 74 18 0 0 0 164 60"
            stroke="url(#saturn-ring-grad)"
            strokeWidth="10"
            strokeLinecap="round"
          />
          <path
            d="M 27 60 A 63 14 0 0 0 153 60"
            stroke="#FFF7D6"
            strokeWidth="2.4"
            opacity="0.65"
          />
        </g>
      </svg>
    </div>
  );
}
