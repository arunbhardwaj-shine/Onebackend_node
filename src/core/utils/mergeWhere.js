function mergeWhere(base = {}, extra = {}) {
  const merged = { ...base };

  for (const key in extra) {
    if (merged[key] === undefined) {
      merged[key] = extra[key];
    } else if (Array.isArray(merged[key]) && Array.isArray(extra[key])) {
      merged[key] = [...merged[key], ...extra[key]];
    } else if (
      typeof merged[key] === "object" &&
      typeof extra[key] === "object"
    ) {
      merged[key] = mergeWhere(merged[key], extra[key]);
    } else {
      merged[key] = extra[key];
    }
  }

  return merged;
}

export default mergeWhere;
