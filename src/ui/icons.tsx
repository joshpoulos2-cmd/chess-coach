const PATHS = {
  home: 'M4 11l8-7 8 7M6 9.500V20h12V9.500M10 20v-5h4v5',
  today: 'M5 5h14a1 1 0 0 1 1 1v13a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1zM8 3v4M16 3v4M4 10h16M9 15l2 2 4-4',
  puzzle: 'M9 4a2 2 0 0 1 4 0v2h5v5h-2a2 2 0 0 0 0 4h2v5h-5v-2a2 2 0 0 0-4 0v2H4v-5h2a2 2 0 0 0 0-4H4V6h5z',
  learn: 'M12 6c-2-1.500-4.500-2-8-2v14c3.500 0 6 .500 8 2 2-1.500 4.500-2 8-2V4c-3.500 0-6 .500-8 2zM12 6v14',
  play: 'M8 20h10M9 17h8c-.5-3 2-4 2-8 0-4-3-6-7-6l-1-1v3L5 11l1.5 2.5L11 12c0 2-2 3-2 5zM14 8h.01',
  you: 'M12 12a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c1-4 4-6 8-6s7 2 8 6',
  back: 'M15 5l-7 7 7 7',
  next: 'M9 5l7 7-7 7',
  first: 'M18 5l-7 7 7 7M7 5v14',
  last: 'M6 5l7 7-7 7M17 5v14',
  arrow: 'M5 12h14M13 6l6 6-6 6',
  check: 'M5 12.5l4.500 4.500L19 7',
  close: 'M6 6l12 12M18 6L6 18',
  hint: 'M9 18h6M10 21h4M12 3a6 6 0 0 0-3.500 11c.500.5 1 1.500 1 2h5c0-.5.5-1.500 1-2A6 6 0 0 0 12 3z',
  eye: 'M2 12s3.500-7 10-7 10 7 10 7-3.500 7-10 7S2 12 2 12zM12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z',
  undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 0 1 6 6',
  flag: 'M5 21V4M5 4h13l-3 4.500 3 4.500H5',
  bolt: 'M13 3L5 14h6l-1 7 9-12h-6z',
  flame: 'M12 3c1 4 6 6 6 11a6 6 0 0 1-12 0c0-3 2-4 2-6 2 1 2.500 2.500 2.500 3.500C12 9 13 6 12 3z',
  clock: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 7v5l3 3',
  target: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8z',
  settings: 'M4 7h10M18 7h2M4 17h2M10 17h10M16 9a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM8 19a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  share: 'M12 15V3M7 8l5-5 5 5M5 13v7h14v-7',
  import: 'M12 3v12M7 10l5 5 5-5M5 15v5h14v-5',
  info: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM12 11v5M12 8h.01',
  plus: 'M12 5v14M5 12h14',
  aids: 'M12 4l9 5-9 5-9-5zM3 14l9 5 9-5',
  flip: 'M7 4v16M3 8l4-4 4 4M17 20V4M13 16l4 4 4-4',
  search: 'M10.500 17a6.500 6.500 0 1 0 0-13 6.500 6.500 0 0 0 0 13zM15.500 15.500L21 21',
  menu: 'M4 7h16M4 12h16M4 17h16',
  draw: 'M4 20l1-4L16 5l3 3L8 19zM14 7l3 3',
  lines: 'M4 7h3M10 7h10M4 12h3M10 12h8M4 17h3M10 17h6',
  run: 'M8 5l11 7-11 7z',
  pause: 'M9 5v14M15 5v14',
  speaker: 'M4 9h4l5-4v14l-5-4H4zM16.500 9a4 4 0 0 1 0 6M19 6.500a8 8 0 0 1 0 11',
  mute: 'M4 9h4l5-4v14l-5-4H4zM17 9.500l5 5M22 9.500l-5 5',
  chat: 'M4 5h16v11H10l-5 4v-4H4z',
  refresh: 'M20 11a8 8 0 1 0-2 6.500M20 5v6h-6',
};
export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 22 }: { name: IconName; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"
      stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
      <path d={PATHS[name]} />
    </svg>
  );
}
