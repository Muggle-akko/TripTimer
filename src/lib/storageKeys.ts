const QA_STORAGE_SUFFIX = ".qa";

export function resolveStorageKey(key: string, search = currentSearch()) {
  const suffix = qaStorageSuffix(search);
  return suffix ? `${key}${suffix}` : key;
}

export function usesQaStorageSearch(search: string) {
  return Boolean(qaStorageSuffix(search));
}

function qaStorageSuffix(search: string) {
  const params = new URLSearchParams(search);

  if (params.has("qa")) {
    const namespace = normalizeQaNamespace(params.get("qa"));
    return namespace ? `${QA_STORAGE_SUFFIX}.${namespace}` : QA_STORAGE_SUFFIX;
  }

  return params.get("qaStorage") === "1" || params.get("storage") === "qa" ? QA_STORAGE_SUFFIX : "";
}

function normalizeQaNamespace(value: string | null) {
  const text = value?.trim();

  if (!text || text === "1" || text.toLowerCase() === "true") {
    return "";
  }

  return text.replace(/[^a-z0-9_-]+/gi, "-").replace(/^-+|-+$/g, "").slice(0, 32);
}

function currentSearch() {
  return typeof window === "undefined" ? "" : window.location.search;
}
