export default function PaymentMethodBadge({ method }: { method: string }) {
  const cls =
    method === "Cash"
      ? "bg-slate-200/60 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
      : method === "Online" || method === "Card" || method === "PayPal"
      ? "bg-primary/10 text-accent"
      : method === "Free"
      ? "bg-[#1cac78]/10 text-[#1cac78]"
      : "bg-slate-200/60 dark:bg-slate-800 text-slate-500 dark:text-slate-400";
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${cls}`}>{method}</span>;
}
