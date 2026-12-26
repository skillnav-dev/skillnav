export const PPTX_SLUG = "anthropic--pptx";
export const PPTX_SOURCE =
  "https://github.com/anthropics/skills/tree/main/skills/pptx";

const formats = ["ppt", "pptx", "powerpoint", "幻灯片", "演示文稿"];
const actions = ["做", "制作", "新建", "创建", "生成", "编辑", "修改", "改"];

// Exact aliases in both word orders, without matching longer conversion queries.
export function matchesPptxTask(query: string) {
  const term = query.normalize("NFKC").replace(/\s+/gu, "").toLowerCase();
  return formats.some(
    (format) =>
      term === format ||
      actions.some(
        (action) => term === action + format || term === format + action,
      ),
  );
}
