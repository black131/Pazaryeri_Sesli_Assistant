import tr from "@/locales/tr.json";

type NestedRecord = { [key: string]: string | NestedRecord };

function getByPath(obj: NestedRecord, path: string): string | undefined {
  const parts = path.split(".");
  let current: string | NestedRecord | undefined = obj;
  for (const part of parts) {
    if (typeof current !== "object" || current === null || !(part in current)) {
      return undefined;
    }
    current = current[part];
  }
  return typeof current === "string" ? current : undefined;
}

export function t(key: string, params?: Record<string, string | number>): string {
  const raw = getByPath(tr as NestedRecord, key) ?? key;
  if (!params) return raw;
  return raw.replace(/\{\{(\w+)\}\}/g, (_, k: string) =>
    params[k] !== undefined ? String(params[k]) : `{{${k}}}`,
  );
}
