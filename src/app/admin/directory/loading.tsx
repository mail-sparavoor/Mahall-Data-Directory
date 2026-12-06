export default function AdminDirectoryLoading() {
  return (
    <div className="space-y-4 animate-pulse">
      <div className="h-8 w-64 rounded-lg bg-slate-200" />
      <div className="h-14 rounded-xl border border-slate-200 bg-white" />
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div
            key={i}
            className="h-40 rounded-xl border border-slate-200 bg-white"
          />
        ))}
      </div>
    </div>
  );
}
