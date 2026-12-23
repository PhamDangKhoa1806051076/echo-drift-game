interface GearButtonProps {
  label: string;
  onClick: () => void;
}

/** The one way into the settings, on the title screen and during a run. */
export function GearButton({ label, onClick }: GearButtonProps) {
  return (
    <button
      className="gear-btn"
      aria-label={label}
      title={label}
      onClick={onClick}
    >
      <svg viewBox="0 0 24 24" aria-hidden="true">
        <path d="M9.9 4.6L10.2 1.7L13.8 1.7L14.1 4.6L15.8 5.3L18 3.5L20.5 6L18.7 8.2L19.4 9.9L22.3 10.2L22.3 13.8L19.4 14.1L18.7 15.8L20.5 18L18 20.5L15.8 18.7L14.1 19.4L13.8 22.3L10.2 22.3L9.9 19.4L8.2 18.7L6 20.5L3.5 18L5.3 15.8L4.6 14.1L1.7 13.8L1.7 10.2L4.6 9.9L5.3 8.2L3.5 6L6 3.5L8.2 5.3ZM12 8.2a3.8 3.8 0 1 0 0 7.6a3.8 3.8 0 1 0 0-7.6Z" />
      </svg>
    </button>
  );
}
