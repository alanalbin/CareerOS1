interface BrandLogoProps {
  className?: string;
}

export default function BrandLogo({ className = "h-8 w-auto" }: BrandLogoProps) {
  const maskId = "careeros-c-cutout";

  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 185 100"
      fill="none"
      className={className}
      aria-label="Career OS logo"
      role="img"
    >
      <defs>
        <mask id={maskId}>
          <rect x="0" y="0" width="185" height="100" fill="white" />
          <circle cx="58" cy="50" r="24" fill="black" />
          <rect x="58" y="28" width="35" height="44" fill="black" />
        </mask>
      </defs>

      {/* Transparent cutout C mark — adapts seamlessly to light & dark backgrounds */}
      <circle
        cx="46"
        cy="50"
        r="44"
        fill="var(--logo-mark, #2c3532)"
        mask={`url(#${maskId})`}
      />

      <text
        x="90"
        y="72"
        fontFamily="Arial Black, 'Arial Bold', Gadget, sans-serif"
        fontSize="52"
        fontWeight="900"
        fill="var(--logo-accent, #135f52)"
        letterSpacing="-1"
      >
        os.
      </text>

      <text
        x="92"
        y="87"
        fontFamily="Arial, Helvetica, sans-serif"
        fontSize="11.5"
        fontWeight="600"
        fill="var(--logo-sub, #3a3a3a)"
        letterSpacing="0.5"
      >
        career OS
      </text>
    </svg>
  );
}
