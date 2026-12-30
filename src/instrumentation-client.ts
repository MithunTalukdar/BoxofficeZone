// Notify the loader synchronously, inside the same React transition as Next's
// Link, router.push/replace or history traversal.
export function onRouterTransitionStart() {
  window.dispatchEvent(new Event("boz:route-start"));
}
