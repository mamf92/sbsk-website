// Stand-in for the `virtual:pwa-register` module the PWA plugin generates at build time.
export function registerSW(): () => Promise<void> {
  return async () => {};
}
