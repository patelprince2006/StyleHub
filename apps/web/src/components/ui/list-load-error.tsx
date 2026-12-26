import { Button } from './button';

export function ListLoadError({ label, onRetry }: { label: string; onRetry: () => void }) {
  return (
    <div className="space-y-3 rounded-2xl border border-line bg-surface p-5 text-center">
      <p role="status">Couldn’t load {label}. Check your connection and try again.</p>
      <Button variant="outline" onClick={onRetry}>Try again</Button>
    </div>
  );
}
