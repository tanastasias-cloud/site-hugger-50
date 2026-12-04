// Merges two TanStack `head()` results (meta / links / scripts). Nothing is dropped except base meta tags that extra overrides (same name / property).
// Used to add canonical links and JSON-LD (src/seo-schema.ts) to the existing per-route head() data.
type Tag = Record<string, unknown>;
type Head = { meta?: Tag[]; links?: Tag[]; scripts?: Tag[] };

const metaKey = (t: Tag) => (typeof t.name === "string" ? `name:${t.name}` : typeof t.property === "string" ? `property:${t.property}` : undefined);

export function mergeHead(base: Head, extra: Head): Required<Head> {
  // meta из extra перекрывает meta из base с тем же name / property (например description из seo-descriptions.ts)
  const overridden = new Set((extra.meta ?? []).map(metaKey).filter(Boolean));
  const baseMeta = (base.meta ?? []).filter((t) => !overridden.has(metaKey(t)));
  return {
    meta: [...baseMeta, ...(extra.meta ?? [])],
    links: [...(base.links ?? []), ...(extra.links ?? [])],
    scripts: [...(base.scripts ?? []), ...(extra.scripts ?? [])],
  };
}
