export default function Loading() {
  return (
    <div className="space-y-4 animate-pulse" aria-busy="true" aria-label="Loading">
      <div className="h-9 w-40 rounded-xl bg-neutral-800" />
      <div className="h-12 rounded-xl bg-neutral-900" />
      <div className="h-40 rounded-2xl bg-neutral-900" />
      <div className="h-24 rounded-2xl bg-neutral-900" />
      <div className="h-24 rounded-2xl bg-neutral-900" />
    </div>
  );
}
