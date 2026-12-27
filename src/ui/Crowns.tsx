/** Up to three crowns: learned, recalled, fast and clean. */
export function Crowns({ n, big, had = n }: { n: number; big?: boolean; /** Crowns held before: the ones since pop in. */ had?: number }) {
  return (
    <span class={`crowns${big ? ' big' : ''}`} role="img" aria-label={`${n} of 3 crowns`}>
      {[1, 2, 3].map((i) => (
        <svg key={i} viewBox="0 0 24 20" class={i > n ? '' : i > had ? 'on new' : 'on'}>
          <path d="M3 6l5 4 4-7 4 7 5-4-2 11H5z" />
        </svg>
      ))}
    </span>
  );
}
