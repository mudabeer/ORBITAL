import type { ReactNode } from 'react'

interface NavbarProps {
  onBrandClick?: () => void
  rightSlot?: ReactNode
}

export function Navbar({ onBrandClick, rightSlot }: NavbarProps) {

  return (
    <header className="pointer-events-none fixed inset-x-0 top-0 z-10 w-full px-4 pt-3.5 md:px-10">
      <nav className="pointer-events-auto flex h-14 items-center justify-between rounded-xl border border-white/15 bg-[#05090d]/90 px-5 backdrop-blur-md md:px-7">
        {/* Brand */}
        <button
          type="button"
          onClick={onBrandClick}
          className="flex cursor-pointer items-center gap-3 rounded-md focus-visible:outline-2 focus-visible:outline-sky-300"
        >
          <svg
            viewBox="0 0 80 80"
            className="h-9 w-9 shrink-0"
            fill="none"
            aria-hidden="true"
          >
            <path
              d="M14 52C8.5 44.5 15.5 31 31 21C44.5 12.2 59.2 10 65.5 15.2"
              stroke="#287BFF"
              strokeWidth="2.6"
              strokeLinecap="round"
            />
            <circle cx="40" cy="40" r="16" fill="#F4F7FB" />
            <path
              d="M31 27.5C36.8 24.8 43.8 25.2 49.2 29"
              stroke="#287BFF"
              strokeWidth="2.2"
              strokeLinecap="round"
            />
            <path
              d="M68.5 22.5C72.5 30.8 63.5 45.2 48.2 55C33 64.8 18 66.2 12.2 59.5"
              stroke="#050B14"
              strokeWidth="8"
              strokeLinecap="round"
            />
            <path
              d="M68.8 22.2C73.5 30.8 64.5 46.2 49.2 56.2C33.8 66.2 17.5 67 11.8 59.8C16.8 63.6 31.2 61.5 46.2 51.8C61.2 42 69.2 29.2 68.8 22.2Z"
              fill="#28D7F2"
            />
            <circle cx="66" cy="18.5" r="3.8" fill="#28D7F2" />
          </svg>

          <span className="text-lg font-medium tracking-[0.22em] text-white md:text-xl">
            ORBITAL
          </span>
        </button>

        {rightSlot ? (
          <div className="flex items-center">{rightSlot}</div>
        ) : null}
      </nav>
    </header>
  )
}

export default Navbar

