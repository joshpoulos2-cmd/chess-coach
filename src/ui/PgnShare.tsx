import { useState } from 'preact/hooks';
import { Button, Sheet } from './common';

/** Share sheet on iPhone, plain download elsewhere. */
async function send(name: string, pgn: string) {
  const file = new File([pgn], `${name.replace(/[^\p{L}\p{N}]+/gu, '-').slice(0, 40) || 'study'}.pgn`, { type: 'text/plain' });
  if (navigator.canShare?.({ files: [file] })) {
    try { await navigator.share({ files: [file] }); return; } catch (e) { if ((e as Error).name === 'AbortError') return; }
  }
  const url = URL.createObjectURL(file);
  const a = Object.assign(document.createElement('a'), { href: url, download: file.name });
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
}

export function PgnShare({ name, pgn, onClose }: { name: string; pgn: () => string; onClose: () => void }) {
  const [text] = useState(pgn);
  const [copied, setCopied] = useState<boolean | null>(null);
  const copy = () => navigator.clipboard.writeText(text).then(() => setCopied(true), () => setCopied(false));
  return (
    <Sheet title="Export PGN" onClose={onClose}>
      <Button variant="primary" onClick={() => void send(name, text).then(onClose)}>Save or share the file</Button>
      <Button onClick={() => void copy()}>{copied ? 'Copied' : 'Copy the text'}</Button>
      {copied === false && <textarea rows={6} readOnly value={text} aria-label="PGN" />}
    </Sheet>
  );
}
