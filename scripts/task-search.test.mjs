import { test } from "node:test";
import assert from "node:assert/strict";
import { matchingTasks, tasks, sensitive } from "../src/lib/task-search.ts";

const samples = {
  free: ["免费 API", "有免费的大模型接口吗"],
  coding: ["编程用哪个模型", "哪个模型适合写代码"],
  ppt: ["做PPT", "我想免费做一份可编辑的周报PPT", "我想做一份幻灯片"],
  files: ["读写文件"],
  organize: ["整理文件", "帮我归类下载目录里的文件"],
  test: ["Playwright", "网页测试", "怎么测试网页按钮"],
  quota: ["Claude 额度", "我的 Claude 还剩几次"],
  cost: ["给我估算 token 费用"],
  pdf: ["合并两个PDF"],
  excel: ["处理Excel表格"],
  daily: ["今天AI有什么新消息"],
};
for (const [id, examples] of Object.entries(samples)) {
  for (const q of examples) test(q, () => assert.equal(matchingTasks(q)[0], id));
}
test("ambiguous goals, safe boundaries and ordinary catalog queries", () => {
  assert.deepEqual(matchingTasks("PDF 转为 PPT"), ["ppt", "pdf"]);
  assert.deepEqual(matchingTasks("整理文件，读写文件"), ["organize"]);
  assert.match(tasks.organize.hint, /不移动或删除/);
  assert.match(tasks.quota.hint, /无法读取个人账户/);
  assert.match(tasks.ppt.hint, /不保证免费/);
  for (const q of ["GitHub", "RAG", "无匹配样本", "DeepSeek", "差旅费用"]) assert.deepEqual(matchingTasks(q), []);
  for (const q of ["sk-sample", "邮箱 demo@example.org", "/Users/demo", "C:\\demo", "密钥：example"]) assert.ok(sensitive(q));
  for (const task of Object.values(tasks)) {
    assert.match(task.href, /^\/[a-z]/);
    assert.ok(task.done && task.hint);
  }
});
test("match actions and objects even with intervening words", () => {
  for (const q of ["测试我的网页能不能正常用", "测试一下我的网站", "帮我测网页", "怎么自动测试我的网站",
    "帮我检查网页按钮能不能点", "用AI测试我做的网页", "我的网站怎么做自动化测试", "这个网页帮忙测一下"]) {
    assert.deepEqual(matchingTasks(q), ["test"], q);
  }
  for (const q of ["网页设计", "推荐一个网站", "不要PPT，只要文字大纲"]) {
    assert.deepEqual(matchingTasks(q), [], q);
  }
  for (const [q, id] of [["网页上怎么测试模型", "models"], ["不花钱能用的API", "free"], ["做个三页的汇报演示", "ppt"],
    ["桌面太乱了帮我分类", "organize"], ["Claude用完了怎么办", "quota"], ["让AI帮我改电脑里的文件", "files"]]) {
    assert.deepEqual(matchingTasks(q), [id], q);
  }
});
test("vague requests have local choices", () => {
  assert.deepEqual(matchingTasks("帮我弄一下文件"), ["files", "organize"]);
  assert.deepEqual(matchingTasks("免费"), ["free", "plan"]);
  assert.deepEqual(matchingTasks("ＡＩ？"), ["models", "ppt", "daily"]);
});
test("avoid sending pasted credentials and phone numbers", () => {
  for (const q of ["我的密码是abc", "token是abcdef", "手机号 138 0000 0000", "电话：+86-139-0000-0000"]) assert.ok(sensitive(q), q);
  assert.equal(sensitive("帮我估算100000个token的费用"), false);
});
