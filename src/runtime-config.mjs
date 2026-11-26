/** No secret values leave this helper; local storage is never a production fallback. */
export function storageMode(env) {
  if (env.DATABASE_URL) return 'neon';
  if (env.CAMPUSFEST_LOCAL_PREVIEW === 'true' && env.NODE_ENV === 'development' && !env.VERCEL) return 'local';
  return 'unconfigured';
}
