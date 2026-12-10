export function Logo({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 140 48"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M29 3L14.5 28.5C11.5 34 6.5 37 3 33.5C-0.5 30 5.5 20.5 10 14L29 3ZM29 3L33 37M15.5 26L27 23.5"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <text
        x="35"
        y="37"
        fill="currentColor"
        fontFamily="Cormorant Garamond, Georgia, serif"
        fontSize="43"
        fontWeight="500"
        letterSpacing="-1.4"
      >
        lorii
      </text>
    </svg>
  );
}
