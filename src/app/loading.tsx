export default function Loading() {
  // Keep the layout's ticket visible while the new page is streaming.
  return <main data-route-loading="" className="min-h-dvh" aria-busy="true" />;
}
