const TOOL_HTML_TRACKING_PARAM = /^(?:utm_[a-z0-9_]+|gclid|dclid|gbraid|wbraid|msclkid|fbclid|ttclid)$/i;

export function hasOnlyToolHtmlTrackingParams(url) {
  const parsed = url instanceof URL ? url : new URL(url);
  return [...parsed.searchParams.keys()].every((key) => TOOL_HTML_TRACKING_PARAM.test(key));
}

export function normalizeToolHtmlCacheKeyUrl(url) {
  const parsed = url instanceof URL ? new URL(url) : new URL(url);
  for (const key of new Set(parsed.searchParams.keys())) {
    if (TOOL_HTML_TRACKING_PARAM.test(key)) parsed.searchParams.delete(key);
  }
  return parsed;
}
