import { CardSkeleton } from '@/components/ui/Skeleton';

export default function Loading() {
  return (
    <div className="animate-pulse space-y-5" aria-label="Chargement de la page" aria-busy="true">
      <div className="h-16 rounded-2xl border border-slate-200 bg-white" />
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <CardSkeleton />
        <CardSkeleton />
        <CardSkeleton />
      </div>
      <div className="h-52 rounded-3xl border border-slate-200 bg-white" />
    </div>
  );
}
