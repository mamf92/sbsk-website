import { LoadingIndicator } from '../ui/LoadingIndicator';

/**
 * What sits inside `<Outlet />` while a route has nothing to render yet — either its loader is
 * still running on the very first paint, or its code chunk is still in flight.
 *
 * Both cases are wired to this in `src/main.tsx` and `src/App.tsx`. Eagerly imported on purpose,
 * and deliberately free of loaders and data: it is what the app falls back to when the network
 * is slow, so it must never itself be something that has to be fetched first.
 */
export default function RouteFallback() {
  // A full screen tall, so the footer stays below the fold while the page loads. With only
  // `flex-1` the area was as short as the space left over, and on a phone the header and the
  // footer filled the screen with the dots squeezed between them. The dots sit a third of the
  // way down, about the middle of what is left under the header. Its own page colours, like
  // every page: `<main>` has none, so in dark mode the dots used to sit black on white.
  return (
    <div className="dark:bg-darkestblue text-darkestblue flex min-h-dvh flex-1 items-start justify-center bg-white px-6 pt-[30dvh] dark:text-white">
      <LoadingIndicator label="Laster…" />
    </div>
  );
}
