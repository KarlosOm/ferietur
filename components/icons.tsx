/** Tynne strek-ikoner (1.25 px) i stedet for emoji, for et roligere uttrykk. */
const paths: Record<string, React.ReactNode> = {
  home: <path d="M3.5 10.5 12 4l8.5 6.5M5.5 9v10.5h13V9M10 19.5v-5h4v5" />,
  calendar: (
    <>
      <rect x="3.5" y="5" width="17" height="15" rx="1" />
      <path d="M3.5 9.5h17M8 3v4M16 3v4" />
    </>
  ),
  house: <path d="M4 20V10.5L12 5l8 5.5V20M2.5 20h19M9.5 20v-5.5h5V20M15.5 7.4V4.5h2v4.3" />,
  chat: <path d="M4.5 5.5h15v10h-9l-4 3.5v-3.5h-2z" />,
  scale: <path d="M12 4v16M7 20h10M5 7h14M5 7l-2.5 6a2.8 2.8 0 0 0 5 0zM19 7l-2.5 6a2.8 2.8 0 0 0 5 0z" />,
  wallet: (
    <>
      <rect x="3.5" y="6" width="17" height="13" rx="1" />
      <path d="M3.5 9.5h17M15.5 14h2" />
    </>
  ),
  plane: <path d="M10.5 13.5 3 11l1.2-1.2 8 .8 4.6-4.6a1.6 1.6 0 0 1 2.2 2.2l-4.6 4.6.8 8L14 21l-2.5-7.5-3 3V19l-1 1-1.2-3.3L3 15.5l1-1h2.5z" />,
  glass: <path d="M8 3.5h8l-.5 6a3.5 3.5 0 0 1-7 0zM12 13v7M8.5 20.5h7" />,
  check: (
    <>
      <rect x="4" y="4" width="16" height="16" rx="1" />
      <path d="m8 12 3 3 5-6" />
    </>
  ),
  user: (
    <>
      <circle cx="12" cy="8.5" r="3.5" />
      <path d="M5 20c.8-3.6 3.6-5.5 7-5.5s6.2 1.9 7 5.5" />
    </>
  ),
  key: (
    <>
      <circle cx="8" cy="12" r="3.5" />
      <path d="M11.5 12H20M17 12v3M20 12v2" />
    </>
  ),
  menu: <path d="M4 7h16M4 12h16M4 17h16" />,
};

export type IconName = keyof typeof paths;

export function Icon({ name, className = "h-5 w-5" }: { name: IconName; className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={1.25} strokeLinecap="round" strokeLinejoin="round" aria-hidden className={className}>
      {paths[name]}
    </svg>
  );
}
