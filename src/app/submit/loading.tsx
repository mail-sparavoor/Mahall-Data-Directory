export default function PublicSubmitLoading() {
  return (
    <div className="min-h-screen bg-slate-50 px-4 py-10">
      <div className="max-w-2xl mx-auto space-y-4 animate-pulse">
        <div className="h-10 w-64 mx-auto rounded-lg bg-slate-200" />
        <div className="h-64 rounded-xl border border-slate-200 bg-white" />
      </div>
    </div>
  );
}
