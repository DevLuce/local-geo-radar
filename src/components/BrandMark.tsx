interface BrandMarkProps {
  className?: string;
}

export function BrandMark({ className = "h-8 w-8" }: BrandMarkProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="32" height="32" rx="7" fill="#14161A" />
      <circle
        cx="16"
        cy="15"
        r="11"
        stroke="#64748B"
        strokeWidth="1.2"
        strokeDasharray="2.4 2"
      />
      <circle cx="16" cy="15" r="7.2" stroke="#0F6E66" strokeWidth="1.5" />
      <path
        d="M16 15L23.5 9.2"
        stroke="#0F6E66"
        strokeWidth="1.5"
        strokeLinecap="round"
      />
      <path
        d="M16 7.4C12.7 7.4 10 10 10 13.3C10 17.6 16 24.4 16 24.4C16 24.4 22 17.6 22 13.3C22 10 19.3 7.4 16 7.4Z"
        fill="#FFFFFF"
      />
      <circle cx="16" cy="13.3" r="2.6" fill="#C4342D" />
      <circle
        cx="24"
        cy="8.5"
        r="2.1"
        fill="#C4342D"
        stroke="#14161A"
        strokeWidth="0.9"
      />
    </svg>
  );
}
