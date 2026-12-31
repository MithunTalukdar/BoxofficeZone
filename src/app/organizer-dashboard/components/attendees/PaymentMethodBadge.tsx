export default function PaymentMethodBadge({ method }: { method: string }) {
  const normalized = method.toLowerCase();
  const cls =
    normalized === "cash"
      ? "bg-slate-200/60 dark:bg-slate-800 text-slate-500 dark:text-slate-400"
      : normalized === "stripe"
      ? "bg-[#635BFF]/15 text-[#635BFF] dark:text-indigo-300"
      : normalized === "cashfree"
      ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300"
      : normalized === "online" || normalized === "card" || normalized === "credit/debit card" || normalized === "paypal" || normalized === "razorpay"
      ? "bg-primary/10 text-accent"
      : normalized === "free"
      ? "bg-[#1cac78]/10 text-[#1cac78]"
      : "bg-slate-200/60 dark:bg-slate-800 text-slate-500 dark:text-slate-400";
  return <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full whitespace-nowrap ${cls}`}>{method}</span>;
}
