interface Props {
  id: string;
}

// Ground Patterns

export function SandPattern({ id }: Props) {
  return (
    <pattern id={id} width="8" height="8" patternUnits="userSpaceOnUse">
      <rect width="8" height="8" fill="#e8d8cd" />
      <circle cx="2" cy="2" r="1" fill="#a8704a" />
      <circle cx="6" cy="4" r="1" fill="#a8704a" />
    </pattern>
  );
}

export function GravelPattern({ id }: Props) {
  return (
    <pattern id={id} width="12" height="12" patternUnits="userSpaceOnUse">
      <rect width="12" height="12" fill="#d8c7b8" />

      {/* gravel stones */}
      <circle cx="2" cy="2" r="1.4" fill="#6f6f6f" />
      <circle cx="7" cy="3" r="1.8" fill="#8a8178" />
      <circle cx="10" cy="8" r="1.3" fill="#5f5f5f" />
      <circle cx="4" cy="9" r="1.6" fill="#9b8f83" />
      <circle cx="1" cy="7" r="0.9" fill="#77716c" />

      {/* small highlights/shadows */}
      <circle cx="7.5" cy="2.5" r="0.4" fill="#b8afa6" opacity="0.8" />
      <circle cx="4.5" cy="9.5" r="0.4" fill="#5a5652" opacity="0.45" />
    </pattern>
  );
}

export function ClayPattern({ id }: Props) {
  return (
    <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="14" height="14" fill="#b98762" />

      {/* clay layers / smooth streaks */}
      <path
        d="M-2 4 C2 2, 5 6, 9 4 S15 3, 17 5"
        fill="none"
        stroke="#8f5f42"
        strokeWidth="1"
        opacity="0.55"
      />
      <path
        d="M-2 10 C2 8, 6 12, 10 10 S15 8, 17 11"
        fill="none"
        stroke="#d2a07a"
        strokeWidth="1"
        opacity="0.65"
      />

      {/* small clay grains */}
      <circle cx="3" cy="3" r="0.5" fill="#6f4935" opacity="0.45" />
      <circle cx="11" cy="7" r="0.5" fill="#6f4935" opacity="0.4" />
      <circle cx="6" cy="12" r="0.45" fill="#e0b58e" opacity="0.6" />
    </pattern>
  );
}

export function CementPattern({ id }: Props) {
  return (
    <pattern id={id} width="10" height="10" patternUnits="userSpaceOnUse">
      <rect width="10" height="10" fill="#c9c9c9" />

      {/* fine cement speckles */}
      <circle cx="2" cy="2" r="0.55" fill="#8f8f8f" opacity="0.7" />
      <circle cx="6" cy="3" r="0.45" fill="#f1f1f1" opacity="0.85" />
      <circle cx="8" cy="7" r="0.6" fill="#9a9a9a" opacity="0.65" />
      <circle cx="3" cy="8" r="0.4" fill="#eeeeee" opacity="0.75" />
      <circle cx="1" cy="6" r="0.35" fill="#777777" opacity="0.5" />

      {/* subtle aggregate lines */}
      <path
        d="M0 9 L4 6 L7 7 L10 4"
        fill="none"
        stroke="#aaaaaa"
        strokeWidth="0.5"
        opacity="0.45"
      />
    </pattern>
  );
}

export function GelCementPattern({ id }: Props) {
  return (
    <pattern id={id} width="14" height="14" patternUnits="userSpaceOnUse">
      <rect width="14" height="14" fill="#c8c8c8" />

      {/* cement speckles underneath */}
      <circle cx="2" cy="2" r="0.45" fill="#8d8d8d" opacity="0.55" />
      <circle cx="9" cy="3" r="0.4" fill="#eeeeee" opacity="0.75" />
      <circle cx="5" cy="10" r="0.5" fill="#888888" opacity="0.45" />
      <circle cx="12" cy="11" r="0.4" fill="#f2f2f2" opacity="0.7" />

      {/* gel-like transparent waves */}
      <path
        d="M-2 5 C2 2, 5 8, 9 5 S15 3, 17 6"
        fill="none"
        stroke="#7dd3fc"
        strokeWidth="1.4"
        opacity="0.55"
      />
      <path
        d="M-2 11 C2 8, 6 13, 10 10 S15 8, 17 11"
        fill="none"
        stroke="#bae6fd"
        strokeWidth="1"
        opacity="0.6"
      />

      {/* gel bubbles */}
      <circle
        cx="4"
        cy="4"
        r="1.1"
        fill="#e0f2fe"
        stroke="#38bdf8"
        strokeWidth="0.4"
        opacity="0.6"
      />
      <circle
        cx="11"
        cy="8"
        r="0.9"
        fill="#e0f2fe"
        stroke="#38bdf8"
        strokeWidth="0.35"
        opacity="0.55"
      />
    </pattern>
  );
}

// Equipment Patterns

export function BottomCapPattern({ id }: Props) {
  return (
    <pattern id={id} width="18" height="10" patternUnits="userSpaceOnUse">
      <rect width="18" height="10" fill="#00a9e8" />

      <line x1="0" y1="1" x2="18" y2="1" stroke="#060606" strokeWidth="2" />

      {[2, 5, 8, 11, 14, 17].map((x) => (
        <line
          key={x}
          x1={x}
          y1="0"
          x2={x}
          y2="10"
          stroke="#060606"
          strokeWidth="1.3"
        />
      ))}
    </pattern>
  );
}

export function PvcPattern({ id }: Props) {
  return (
    <pattern id={id} width="18" height="10" patternUnits="userSpaceOnUse">
      <rect width="18" height="10" fill="#00a9e8" />
      <line x1="0" y1="2" x2="18" y2="5" stroke="#0284c7" strokeWidth="0.7" />
    </pattern>
  );
}

export function FilterPattern({ id }: Props) {
  return (
    <pattern id={id} width="18" height="10" patternUnits="userSpaceOnUse">
      <rect width="18" height="10" fill="#ccc" />
      <line x1="0" y1="1" x2="18" y2="1" stroke="#060606" strokeWidth="1" />
      <line x1="0" y1="4" x2="18" y2="4" stroke="#060606" strokeWidth="1" />
      <line x1="0" y1="7" x2="18" y2="7" stroke="#060606" strokeWidth="1" />
    </pattern>
  );
}

export function WellHeadCapPattern({ id }: Props) {
  return (
    <pattern id={id} width="18" height="10" patternUnits="userSpaceOnUse">
      <rect width="18" height="10" fill="#00a9e8" />
      {[2, 5, 8, 11, 14, 17].map((y) => (
        <line
          key={y}
          x1="0"
          y1={y}
          x2="18"
          y2={y}
          stroke="#060606"
          strokeWidth="1.3"
        />
      ))}
    </pattern>
  );
}
