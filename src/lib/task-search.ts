// Only public, reviewed destinations. Match the goal before the implementation.
export type Task = {
  title: string;
  hint: string;
  done: string;
  action: string;
  href: string;
  other?: [string, string];
};

export const tasks = {
  token: {
    title: "Token 是模型处理文本的单位", action: "了解上下文窗口", href: "/learn/what-is-context-window",
    hint: "模型把文字切成小段，每段算一个 Token。一个词可能拆成多段。输入的问题和输出的回答通常分开计费。",
    done: "在一次对话的用量记录里，分别找到输入和输出的 Token 数。",
    other: ["估算调用费用", "/tools/cost-calculator"],
  },
  key: {
    title: "API Key 是调用接口的凭据", action: "看免密钥调用示例", href: "/agent",
    hint: "服务商用它识别调用方、核对权限和用量。请像保管密码一样保管它，别粘贴到搜索框、聊天或公开代码里。",
    done: "能分清接口地址和密钥。可以先看本站的公开接口示例，无需提交任何密钥。",
  },
  copy: {
    title: "检查网页文案", action: "学习写校对提示词", href: "/learn/what-is-prompt-engineering",
    hint: "把公开文案发给助手，请它按「原句、问题、建议」列出错字、歧义和前后不一致的用词，保留原始数字与事实。",
    done: "逐条核对修改理由，确认标题、正文和按钮传达的意思一致。",
  },
  seo: {
    title: "检查网页的搜索优化", action: "查看 SEO 审查工具", href: "/skills/agricidaniel--claude-seo",
    hint: "先选一个公开页面，核对标题和摘要能否准确描述内容，再检查页面是否允许搜索引擎收录。",
    done: "列出具体页面、问题和修改建议，改后复查。通过检查不保证排名提升。",
  },
  ppt: {
    title: "做一份可编辑的 PPT", action: "看三页周报示例", href: "/skills/anthropic--pptx",
    hint: "先用一页样稿确认手头的聊天产品能否免费导出。已有本地助手？打开示例，选择「新建」。免费 API 不保证免费导出。",
    done: "打开另存的周报，能单独修改标题和数字。",
    other: ["查 API 条件", "/models/free"],
  },
  files: {
    title: "让 AI 读写本地文件", action: "配置演示文件夹", href: "/mcp/filesystem#install",
    hint: "只授权空的演示目录，用虚构内容练习。手机上可以先选客户端，复制链接到电脑继续。",
    done: "能读到样本、另存并回读，目录外访问被拒绝。练习后撤销授权。",
  },
  organize: {
    title: "先列整理清单，保留原文件", action: "需要操作时，先练习限定目录", href: "/mcp/filesystem#install",
    hint: "先核对清单，避免误删。用几个虚构文件名试问助手：「按用途列出分类、建议文件名和重名冲突，只给清单，不移动或删除文件。」",
    done: "拿到可核对的清单就可以停。确需改动时先备份，再用副本练习。",
  },
  coding: {
    title: "给编程任务选模型", action: "比较编程模型", href: "/models/best/coding",
    hint: "按 API 用量付费，先比较编程评测和输入输出价格。按月订阅助手，先看编程套餐限制。",
    done: "用同一段代码和测试比较两个候选，能说明通过情况与费用差别。",
    other: ["看编程套餐", "/models/coding-plans"],
  },
  free: {
    title: "找能试用的免费 API", action: "筛选免费额度", href: "/models/free",
    hint: "先按地区筛选，再看绑卡、实名和试用期限。限期赠金和持续免费层分开看。",
    done: "核对厂商条款，确认目标模型可用，并能说明何时开始收费。",
    other: ["估算超额费用", "/tools/cost-calculator"],
  },
  quota: {
    title: "你用的是聊天套餐，还是 API？", action: "看 Claude 使用资料", href: "/topics/claude",
    hint: "个人剩余次数和恢复时间要在当前产品的用量页核对。API 余额单独查开发者控制台，本站无法读取个人账户。",
    done: "确认当前账户、限制类型和恢复提示。不要提供密钥或验证码。",
    other: ["比较编程套餐", "/models/coding-plans"],
  },
  cost: {
    title: "估算模型调用成本", action: "打开费用计算器", href: "/tools/cost-calculator",
    hint: "用相同的日请求数和每次输入、输出 Token 数比较候选模型。",
    done: "能说出预计月费和最影响费用的用量假设。",
    other: ["看模型单价", "/models"],
  },
  test: {
    title: "用 Playwright 测试网页", action: "查看浏览器接入步骤", href: "/mcp/microsoft--playwright-mcp",
    hint: "在测试环境选一条只读路径，例如搜索关键词，打开结果并核对页面标题。不要提交真实订单。",
    done: "能复现步骤，拿到截图和实际结果与预期的差异。",
  },
  docs: {
    title: "用 Context7 查开发文档", action: "查看文档查询工具", href: "/mcp/context7",
    hint: "告诉助手你使用的库、版本和要解决的问题，要求附原始文档链接。",
    done: "确认引用适用当前版本，最小示例可以运行。",
  },
  excel: {
    title: "处理 Excel 表格", action: "看表格处理工具", href: "/skills/anthropic--xlsx",
    hint: "用去掉个人信息的表格副本，先说明列名、目标公式和一行预期结果。",
    done: "另存表格，抽查公式和合计，原文件保持不变。",
  },
  pdf: {
    title: "合并或提取 PDF", action: "看 PDF 处理工具", href: "/skills/anthropic--pdf",
    hint: "在副本上指定文件顺序或页码范围，要求输出到新文件。",
    done: "打开输出文件，核对总页数、首尾页和顺序。",
  },
  daily: {
    title: "了解最近的 AI 动态", action: "读最近一期日报", href: "/daily",
    hint: "先看出刊日期，再看与你使用的工具或模型有关的内容。没有新一期时可直接看资讯。",
    done: "能从原文确认变化时间、适用范围和是否需要采取行动。",
    other: ["看最新资讯", "/articles"],
  },
  models: {
    title: "按用途挑模型", action: "按任务选模型", href: "/models/best",
    hint: "先选实际场景，再核对候选的价格、可用地区和能力限制。",
    done: "用同一份样本比较，选出达到要求、费用可接受的方案。",
    other: ["对比两款模型", "/models/compare"],
  },
  plan: {
    title: "对比 AI 编程套餐", action: "查看编程套餐", href: "/models/coding-plans",
    hint: "先看支持的客户端和限额周期，再比较月费，留意试用到期条件。",
    done: "确认工具可用、计费方式与用量限制都合适。",
  },
} as const satisfies Record<string, Task>;

export type TaskId = keyof typeof tasks;

// Only a complete definition question may bypass the assignment guard.
// Extra text (including a second sentence or a secret) must still be checked.
function definition(text: string): "key" | "token" | undefined {
  const q = text.normalize("NFKC").toLowerCase().replace(/\s+/g, "").replace(/[?。!]+$/, "");
  const match = /^(?:请问|想知道|我想知道)?(?:(?:什么是|啥是)(token|api[-_]?key|api密钥)|(token|api[-_]?key|api密钥)(?:是(?:什么|啥)(?:意思|含义|东西)?|什么意思|怎么理解))$/.exec(q);
  if (match) return (match[1] ?? match[2]) === "token" ? "token" : "key";
}

export function sensitive(text: string) {
  if (definition(text)) return false;
  return /(?:\bsk-|gh[pousr]_|AKIA|bearer\s|(?:password|api[_ -]?key|token|密码|密钥|验证码)\s*(?:[:=]|是|为)|(?:\+?86[- ]?)?1[3-9]\d[- ]?\d{4}[- ]?\d{4}|[a-z]:[\\/]|\/(?:users|home|private|var|etc)\/|\S+@\S+\.\S+)/i.test(text.normalize("NFKC"));
}

export function matchingTasks(text: string): TaskId[] {
  const concept = definition(text);
  if (concept) return [concept];
  if (sensitive(text)) return [];
  const q = text.normalize("NFKC").toLowerCase().replace(/\s+/g, "");
  // Offer a choice before querying the catalog for underspecified requests.
  const goal = q.replace(/[?。!]+$/, "");
  if (/^(?:帮我|请|我想|如何|怎么)?(?:处理|弄|搞|操作|管理)?(?:一下|我的|本地|电脑上的)?文件夹?$/.test(goal)) return ["files", "organize"];
  if (/^(?:有无|有没有|想要|找)?免费(?:的|的吗|吗)?$/.test(goal)) return ["free", "plan"];
  if (/^(?:ai|人工智能|怎么用ai|ai能做什么)$/.test(goal)) return ["models", "ppt", "daily"];

  const hits: TaskId[] = [];
  if (/claude|克劳德/.test(q) && /额度|限额|上限|剩|余额|次数|用量|几次|多少次|还能用(?:吗|多久|多少|[?。!]|$)|恢复|重置|用完|用光/.test(q)) hits.push("quota");
  if (/整理|清理|归类|分类|重命名|批量移动|删除文件/.test(q) && /文件|目录|下载|桌面|磁盘/.test(q)) hits.push("organize");
  if (/ppt|powerpoint|幻灯片|演示文稿|演示稿|汇报演示/.test(q.replace(/(?:不要|不用|无需|不需要)(?:做|生成)?(?:ppt|powerpoint|幻灯片)/g, ""))) hits.push("ppt");
  if (/(?:^|[^a-z])xls(?:x|$)|excel|表格|电子表/.test(q)) hits.push("excel");
  if (/pdf/.test(q)) hits.push("pdf");
  // Allow intervening words in either order without treating any mention of a site as a test.
  const webTest = /(?:测(?:试)?|检查|验证|试试).{0,12}(?:网页|网站|页面|站点)|(?:网页|网站|页面|站点)(?:的?按钮|链接|功能|能否|怎么|如何|帮忙|帮我|自动化|做|进行){0,4}(?:测(?:试)?|检查|验证|能不能点)/;
  // Evaluate separate requests independently ("检查网站 SEO，再测试网页按钮").
  for (const part of q.split(/[,;。!?、\n]|然后|并且/)) {
    const page = /网页|网站|页面|站点/.test(part);
    const seo = page && /seo|搜索引擎优化|收录情况/.test(part);
    const copy = page && /文案|错别字|错字|措辞|语病/.test(part);
    if (seo && !hits.includes("seo")) hits.push("seo");
    if (copy && !hits.includes("copy")) hits.push("copy");
    const explicit = /playwright|浏览器自动化|网页自动化|自动化测试|操作浏览器|按钮.{0,6}(?:点击|能不能点)/.test(part);
    if ((explicit || (!copy && !seo && webTest.test(part))) && !hits.includes("test")) hits.push("test");
  }
  if (/context7|查.{0,4}文档|开发文档/.test(q)) hits.push("docs");
  if (!hits.includes("organize") && /filesystem|文件系统|读写.{0,5}文件|文件.{0,4}读写|(?:读取|修改|写入|访问|打开|帮我改).{0,8}文件/.test(q)) hits.push("files");
  if (!hits.includes("quota") && /免费|试用|赠金|免绑卡|不花钱/.test(q) && /api|接口|额度|模型|token/.test(q)) hits.push("free");
  if (/计算器|token价格|费用估算/.test(q) || (/估算|预算|成本|多少钱|费用|花费/.test(q) && /模型|token|api|调用|大模型|推理/.test(q))) hits.push("cost");
  if (/编程套餐|codingplan|编程订阅/.test(q)) hits.push("plan");
  else if (/写代码|编程|写程序|coding|代码生成/.test(q)) hits.push("coding");
  if (/^(?:ai)?(?:日报|新闻|资讯|最新资讯)$|新消息|新动态|新鲜事|今日ai|今天.{0,5}变化/.test(q)) hits.push("daily");
  if (!hits.length && /选模型|模型.{0,5}(好|比较|对比|排行|推荐|选择|选型|价格|便宜)|什么模型|哪个模型|模型$/.test(q)) hits.push("models");
  return hits;
}
