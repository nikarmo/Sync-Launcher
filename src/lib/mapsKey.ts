/** Google Maps key baked in at build time; empty means Google maps cannot work in this build. */
export const GOOGLE_MAPS_API_KEY =
  (import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined)?.trim() || '';
