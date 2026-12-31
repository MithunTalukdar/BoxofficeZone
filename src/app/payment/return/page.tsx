import { Suspense } from "react";
import PaymentReturnClient from "@/components/payments/PaymentReturnClient";

export const metadata = {
  title: "Payment Status | BoxOfficeZone",
  robots: { index: false, follow: false },
};

export default function PaymentReturnPage() {
  return (
    <Suspense fallback={<div className="min-h-[60vh] flex items-center justify-center text-sm text-slate-400">Checking payment status…</div>}>
      <PaymentReturnClient />
    </Suspense>
  );
}
