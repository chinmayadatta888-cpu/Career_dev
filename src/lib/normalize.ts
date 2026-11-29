export function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === "object" && !Array.isArray(value) ? value as Record<string, unknown> : {};
}

export function firstDefined(record: Record<string, unknown>, keys: string[]) {
  for (const key of keys) if (record[key] !== undefined && record[key] !== null) return record[key];
  return undefined;
}

export function textValue(value: unknown, fallback = "") {
  if (typeof value === "string") return value.trim() || fallback;
  return typeof value === "number" ? String(value) : fallback;
}

export function numberValue(value: unknown, fallback: number, min = 0, max = 100) {
  const number = typeof value === "number" ? value : typeof value === "string" ? Number(value) : Number.NaN;
  return Number.isFinite(number) ? Math.max(min, Math.min(max, number)) : fallback;
}

export function stringArray(value: unknown, limit = 24) {
  const source = Array.isArray(value) ? value : typeof value === "string" ? value.split(/[,;\n]/) : [];
  const normalized = source.map((item) => {
    if (typeof item === "string" || typeof item === "number") return textValue(item);
    const record = asRecord(item);
    return textValue(firstDefined(record, ["skill", "name", "title", "topic", "label", "value"]));
  }).filter(Boolean);
  return [...new Map(normalized.map((item) => [item.toLowerCase(), item])).values()].slice(0, limit);
}

export function enumValue<T extends string>(value: unknown, allowed: readonly T[], fallback: T): T {
  const candidate = textValue(value);
  return allowed.find((item) => item.toLowerCase() === candidate.toLowerCase()) ?? fallback;
}
