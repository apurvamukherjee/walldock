import type { SVGProps } from "react";

const Icon = ({ children, ...rest }: SVGProps<SVGSVGElement>) => (
  <svg
    viewBox="0 0 20 20"
    width="1em"
    height="1em"
    fill="none"
    stroke="currentColor"
    strokeWidth="1.5"
    strokeLinecap="round"
    strokeLinejoin="round"
    aria-hidden="true"
    {...rest}
  >
    {children}
  </svg>
);

/** A screen with a dock in it. */
export const Mark = () => (
  <Icon strokeWidth="1.6">
    <rect x="1.8" y="3" width="16.4" height="14" rx="3.6" />
    <path d="M6.6 13.4h6.8" strokeWidth="2.6" />
  </Icon>
);
export const DownloadIcon = () => (
  <Icon>
    <path d="M10 3v9.2M6.4 8.8 10 12.4l3.6-3.6M3.6 13.4v1.4A2.2 2.2 0 0 0 5.8 17h8.4a2.2 2.2 0 0 0 2.2-2.2v-1.4" />
  </Icon>
);
export const LaptopIcon = () => (
  <Icon>
    <path d="M4 13.6V6.4A1.9 1.9 0 0 1 5.9 4.5h8.2A1.9 1.9 0 0 1 16 6.4v7.2M1.8 15.6h16.4" />
  </Icon>
);
export const PhoneIcon = () => (
  <Icon>
    <rect x="5.6" y="2.4" width="8.8" height="15.2" rx="2.4" />
    <path d="M8.8 4.9h2.4" />
  </Icon>
);
export const GridIcon = () => (
  <Icon fill="currentColor" stroke="none">
    {[3.4, 8.4, 13.4].flatMap((x) => [3.4, 8.4, 13.4].map((y) => <rect key={`${x}${y}`} x={x} y={y} width="3.2" height="3.2" rx="1" />))}
  </Icon>
);
export const AppearanceIcon = () => (
  <Icon>
    <circle cx="10" cy="10" r="6.6" />
    <path d="M10 3.4a6.6 6.6 0 0 1 0 13.2z" fill="currentColor" stroke="none" />
  </Icon>
);
export const EyeIcon = () => (
  <Icon>
    <path d="M2.2 10S5 5 10 5s7.8 5 7.8 5-2.8 5-7.8 5-7.8-5-7.8-5Z" />
    <circle cx="10" cy="10" r="2.3" />
  </Icon>
);
export const CheckIcon = () => (
  <Icon strokeWidth="1.9">
    <path d="m4.6 10.6 3.6 3.6 7.2-8" />
  </Icon>
);
