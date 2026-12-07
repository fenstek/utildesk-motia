export const TOOL_EDITORIAL_PARALLAX_POSTERS = Object.freeze({
  "anthropic-api": Object.freeze({
    posterHash: "b40efb0586746c5729e971ce95145dceac524a827a6afb66e802e508834d7e33",
    depthMap: "/runtime-assets/depth-maps/tool-editorial/anthropic-api.png",
  }),
  nextcloud: Object.freeze({
    posterHash: "aace8ddf103bf39e761705afe6286070de6fd329fafd2b631697c2508d30d41e",
    depthMap: "/runtime-assets/depth-maps/tool-editorial/nextcloud.png",
  }),
  obsidian: Object.freeze({
    posterHash: "bc50e33797f2eb43c905e6fe772ebe68762ce90d01da8dac546c04a575a48e95",
    depthMap: "/runtime-assets/depth-maps/tool-editorial/obsidian.png",
  }),
  tynker: Object.freeze({
    posterHash: "37bff88c0c3b92089e97648e186a85963b381fcfb703e3d64372f29eb0653f8f",
    depthMap: "/runtime-assets/depth-maps/tool-editorial/tynker.png",
  }),
});

export function getToolEditorialParallax(slug, posterHash) {
  const config = TOOL_EDITORIAL_PARALLAX_POSTERS[slug];
  if (!config || typeof posterHash !== "string" || posterHash !== config.posterHash) return null;
  return { slug, ...config };
}
