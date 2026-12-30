import { CloudOff } from "lucide-react";

export default function CatalogError({ retry }: { retry: () => void }) {
  return (
    <div className="glass rounded-xl p-8 text-center" role="alert">
      <CloudOff className="text-accent mx-auto" size={32} />
      <h2 className="text-xl font-bold my-3">The catalog is unavailable</h2>
      <p className="text-sm text-slate-600">Your filters are still here. Check your connection and try again.</p>
      <button type="button" onClick={retry} className="btn-red px-5 py-3 mt-5">Try again</button>
    </div>
  );
}
