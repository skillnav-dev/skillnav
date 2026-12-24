// OpenNext cannot load the edge ImageResponse modules on this deployment.
// Serve a public brand image without rendering React or querying Supabase.
export function previewAsset(request, assets) {
  if (!["GET", "HEAD"].includes(request.method)) return;
  const url = new URL(request.url);
  if (!/^\/(?:(?:skills|mcp|articles)\/[^/]+\/)?opengraph-image$/.test(url.pathname)) return;
  return assets.fetch(new URL("/brand/avatar-dark.png", url).href, {
    method: request.method,
  });
}
