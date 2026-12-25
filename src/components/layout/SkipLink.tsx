export function SkipLink({ label }: { label: string }) {
  return (
    <a
      href="#main"
      className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[300] focus:rounded focus:bg-magenta focus:px-4 focus:py-2 focus:text-sm focus:font-bold focus:text-white"
    >
      {label}
    </a>
  );
}
