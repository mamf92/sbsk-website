/** Which build this page runs, e.g. «a1b2c3d · 2026-12-14 12:45 UTC». «dev» outside a build. */
export const BUILD_ID: string = typeof __BUILD_ID__ === 'string' ? __BUILD_ID__ : 'dev';
