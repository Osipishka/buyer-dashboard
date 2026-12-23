export function Cargo() {
  return (
    <svg className="cargo" viewBox="0 0 250 155" aria-hidden="true">
      <defs>
        <linearGradient id="face" x2="1" y2="1">
          <stop stopColor="#92bbff" />
          <stop offset="1" stopColor="#427af3" />
        </linearGradient>
        <g id="box">
          <path fill="#cee1ff" d="M0 22 46 0l46 22-46 23z" />
          <path fill="url(#face)" d="M0 22l46 23v49L0 71z" />
          <path fill="#285ed6" d="M46 45 92 22v49L46 94z" />
          <path fill="#fff" opacity=".8" d="m18 13 10-5 46 23-10 5z" />
          <path fill="#a9c8ff" d="m64 36 10-5v17l-10 5z" />
          <path fill="white" d="m7 48 22 11v16L7 64z" />
          <path stroke="#477ade" strokeWidth="2" d="m11 54 14 7m-14-2 9 4.5" />
        </g>
      </defs>
      <path d="m10 103 105 50 129-63-100-50z" fill="#eaf1ff" />
      <path
        d="m0 80 135 66 109-53M46 130l148-74m-77-30 130 63"
        fill="none"
        stroke="#bfd6fd"
        strokeDasharray="4 4"
      />
      <use href="#box" transform="translate(103 6) scale(1.13)" />
      <use href="#box" transform="translate(43 53) scale(.87)" />
      <use href="#box" transform="translate(125 83) scale(.73)" />
      <circle
        cx="181"
        cy="111"
        r="20"
        fill="#0ba681"
        stroke="white"
        strokeWidth="4"
      />
      <path
        d="m173 111 6 6 10-12"
        fill="none"
        stroke="white"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
