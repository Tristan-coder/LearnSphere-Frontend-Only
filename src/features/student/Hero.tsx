export function HeroArt() {
  return (
    <svg
      aria-hidden="true"
      className="hero-art"
      viewBox="0 0 470 200"
      fill="none"
    >
      <defs>
        <linearGradient
          id="page-lg"
          x1="111"
          y1="72"
          x2="400"
          y2="169"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#F2EFFF" />
          <stop offset="1" stopColor="#BEB5FF" />
        </linearGradient>
        <linearGradient
          id="globe-lg"
          x1="210"
          y1="32"
          x2="330"
          y2="150"
          gradientUnits="userSpaceOnUse"
        >
          <stop stopColor="#AE9AFF" />
          <stop offset="1" stopColor="#6459D9" />
        </linearGradient>
      </defs>
      <g opacity=".36" stroke="#B3A1FF">
        <circle cx="300" cy="105" r="116" />
        <circle cx="300" cy="105" r="150" />
        <ellipse
          cx="300"
          cy="105"
          rx="173"
          ry="68"
          transform="rotate(-16 300 105)"
        />
      </g>
      <circle cx="286" cy="91" r="53" fill="url(#globe-lg)" />
      <g stroke="#D8CFFF" opacity=".7">
        <circle cx="286" cy="91" r="52" />
        <ellipse cx="286" cy="91" rx="24" ry="52" />
        <ellipse cx="286" cy="91" rx="53" ry="17" />
        <path d="M236 76h100m-100 31h100" />
      </g>
      <path
        d="M154 116c48-27 91-12 134 13 42-25 87-42 125-13l-6 53c-45-12-78 1-119 19-53-18-80-32-126-20Z"
        fill="#342691"
        opacity=".7"
      />
      <path
        d="M146 107c43-19 88-14 142 16 45-28 88-38 128-17l-16 49c-42-8-80 6-112 23-47-18-81-33-128-23Z"
        fill="url(#page-lg)"
        stroke="#EFE9FF"
        strokeWidth="2"
      />
      <path
        d="M288 124v52M171 123c40-7 67 3 95 16m-90 0c38-2 61 8 89 16m43-16c29-14 55-22 86-18m-86 34c29-12 52-19 79-18"
        stroke="#6B57C2"
        strokeOpacity=".55"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <g stroke="#F1DBFF" strokeWidth="2" strokeLinecap="round">
        <path d="M379 43v20m-10-10h20M197 44v19m-9-9h18m219 21v12m-6-6h12" />
      </g>
      <circle cx="223" cy="33" r="3" fill="#D0F5EE" />
      <circle cx="356" cy="74" r="3" fill="#CFF4E9" />
      <circle cx="435" cy="122" r="3" fill="#E9DAFF" />
    </svg>
  );
}
