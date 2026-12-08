import type { SVGProps } from "react";

/** A deliberately small icon set, thin strokes, used only where an icon earns its place. */
type IconProps = SVGProps<SVGSVGElement>;

const stroke = { fill: "none", stroke: "currentColor", strokeWidth: 1.4, strokeLinecap: "square" as const };

/** A banknote, for cash on delivery. */
export const CashIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <rect x="2.5" y="6" width="19" height="12" {...stroke} />
    <circle cx="12" cy="12" r="2.6" {...stroke} />
    <path d="M5.5 9v0M18.5 15v0" {...stroke} strokeWidth={2} strokeLinecap="round" />
  </svg>
);

export const CloseIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M5 5l14 14M19 5L5 19" {...stroke} />
  </svg>
);

export const MenuIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M3 7h18M3 12h18M3 17h18" {...stroke} />
  </svg>
);

export const SearchIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <circle cx="10.5" cy="10.5" r="6.5" {...stroke} />
    <path d="M15.5 15.5L21 21" {...stroke} />
  </svg>
);

export const BagIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M4 8h16l-1 13H5L4 8z" {...stroke} />
    <path d="M8.5 8V6a3.5 3.5 0 017 0v2" {...stroke} />
  </svg>
);

export const HeartIcon = ({ filled, ...p }: IconProps & { filled?: boolean }) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path
      d="M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0112 7.4a4.3 4.3 0 017.5 2.4C19.5 15.4 12 20 12 20z"
      {...stroke}
      fill={filled ? "currentColor" : "none"}
    />
  </svg>
);

export const ArrowRightIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M4 12h15M13 6l6 6-6 6" {...stroke} />
  </svg>
);

export const ArrowLeftIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M20 12H5M11 6l-6 6 6 6" {...stroke} />
  </svg>
);

export const ChevronDownIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M6 9l6 6 6-6" {...stroke} />
  </svg>
);

export const PlusIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M12 5v14M5 12h14" {...stroke} />
  </svg>
);

export const MinusIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M5 12h14" {...stroke} />
  </svg>
);

export const DragIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" {...stroke} strokeWidth={2.6} />
  </svg>
);

export const WhatsAppIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path
      fill="currentColor"
      d="M12.04 2a9.9 9.9 0 00-8.5 15l-1.4 5 5.2-1.4A9.9 9.9 0 1012.04 2zm0 18.1a8.2 8.2 0 01-4.2-1.1l-.3-.2-3.1.8.8-3-.2-.3a8.2 8.2 0 117 3.8zm4.5-6.1c-.2-.1-1.5-.7-1.7-.8-.2-.1-.4-.1-.6.1l-.8 1c-.1.2-.3.2-.5.1a6.7 6.7 0 01-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.2 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.6-.4h-.5a1 1 0 00-.7.3 3 3 0 00-.9 2.2 5.2 5.2 0 001.1 2.7 11.8 11.8 0 004.5 4c1.7.7 2.3.8 3.2.6.5-.1 1.5-.6 1.7-1.2.2-.6.2-1.1.2-1.2-.1-.1-.3-.2-.5-.3z"
    />
  </svg>
);

export const InstagramIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <rect x="3.5" y="3.5" width="17" height="17" {...stroke} />
    <circle cx="12" cy="12" r="4" {...stroke} />
    <path d="M17.2 6.8h.01" {...stroke} strokeWidth={2.4} />
  </svg>
);

export const UploadIcon = (p: IconProps) => (
  <svg viewBox="0 0 24 24" aria-hidden {...p}>
    <path d="M12 16V4M7 9l5-5 5 5M4 20h16" {...stroke} />
  </svg>
);

/** A delivery van with a location pin, for delivery. */
export const DeliveryIcon = (p: IconProps) => (
  <svg viewBox="0 0 32 32" aria-hidden {...p}>
    <path d="M6 3.5a3.5 3.5 0 013.5 3.5c0 2.6-3.5 6-3.5 6S2.5 9.6 2.5 7A3.5 3.5 0 016 3.5z" {...stroke} strokeLinejoin="round" />
    <circle cx="6" cy="7" r="1.1" {...stroke} />
    <path d="M4 16v8h2M12 24h7M25 24h3v-6l-3-5h-6v11M19 13V11H9" {...stroke} strokeLinejoin="round" />
    <circle cx="9" cy="24.5" r="2.5" {...stroke} />
    <circle cx="22" cy="24.5" r="2.5" {...stroke} />
    <path d="M22 13v5h6" {...stroke} />
  </svg>
);

/** A wallet with a note tucked in, for payment. */
export const WalletIcon = (p: IconProps) => (
  <svg viewBox="0 0 32 32" aria-hidden {...p}>
    <path d="M7 9l11-5 4 5" {...stroke} strokeLinejoin="round" />
    <path d="M12 9l6-2.6" {...stroke} />
    <rect x="3.5" y="9" width="24" height="18" rx="2" {...stroke} />
    <path d="M27.5 15h-6a2.5 2.5 0 000 5h6" {...stroke} strokeLinejoin="round" />
    <circle cx="22" cy="17.5" r="0.9" fill="currentColor" />
  </svg>
);

/** A wrapped present, for gift wrapping. */
export const GiftIcon = (p: IconProps) => (
  <svg viewBox="0 0 32 32" aria-hidden {...p}>
    <rect x="4" y="11" width="24" height="5" rx="1" {...stroke} />
    <path d="M6 16v11h20V16M16 11v16M12.5 16v11M19.5 16v11" {...stroke} />
    <path d="M16 11c-2-4-6-5.5-7-3.5S11 11 16 11zM16 11c2-4 6-5.5 7-3.5S21 11 16 11z" {...stroke} strokeLinejoin="round" />
  </svg>
);

/** A parcel inside turning arrows, for exchanges. */
export const ExchangeIcon = (p: IconProps) => (
  <svg viewBox="0 0 32 32" aria-hidden {...p}>
    <path d="M5.5 13A11 11 0 0125 8.5M26.5 19A11 11 0 017 23.5" {...stroke} />
    <path d="M25.5 4v5h-5M6.5 28v-5h5" {...stroke} />
    <path d="M16 10.5l5 2.5v6l-5 2.5-5-2.5v-6zM11 13l5 2.5 5-2.5M16 15.5v6" {...stroke} strokeLinejoin="round" />
  </svg>
);
