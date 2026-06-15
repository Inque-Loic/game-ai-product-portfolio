const state = {
  items: [],
  results: [],
  summary: null,
  weeklyReport: ""
};

const els = {
  kpis: document.querySelector("#kpis"),
  inputPreview: document.querySelector("#inputPreview"),
  loadSample: document.querySelector("#loadSample"),
  csvInput: document.querySelector("#csvInput"),
  runAgent: document.querySelector("#runAgent"),
  exportCsv: document.querySelector("#exportCsv"),
  quickRun: document.querySelector("#quickRun"),
  goRun: document.querySelector("#goRun"),
  goReport: document.querySelector("#goReport"),
  categoryBars: document.querySelector("#categoryBars"),
  topIssues: document.querySelector("#topIssues"),
  resultRows: document.querySelector("#resultRows"),
  inputSummary: document.querySelector("#inputSummary"),
  inputPreviewRows: document.querySelector("#inputPreviewRows"),
  categoryFilter: document.querySelector("#categoryFilter"),
  weeklyReport: document.querySelector("#weeklyReport"),
  copyReport: document.querySelector("#copyReport")
};

const fallbackItems = [
  ["F001", "TapTap", "新活动美术和音乐都很在线，但是每日任务链太长，每天刷完要四十分钟", "版本活动"],
  ["F002", "B站评论", "这个角色剧情塑造挺完整的，最后一段演出很有感染力", "角色剧情"],
  ["F003", "微博", "抽卡保底太远了，攒了两个版本还是歪，体验很挫败", "抽卡"],
  ["F004", "TapTap", "手机发热明显，打副本十分钟就开始掉帧", "性能"],
  ["F005", "小红书", "新手教程信息太多，一开始不知道该先养谁，也不知道体力怎么分配", "新手"],
  ["F006", "B站评论", "战斗手感比上个版本顺了，技能衔接舒服很多", "战斗"],
  ["F007", "TapTap", "福利感觉少了，回坑玩家追进度压力有点大", "活动福利"],
  ["F008", "微博", "剧情文本有点长，日常任务还不能快速跳过", "日常体验"],
  ["F009", "TapTap", "联机匹配等太久，希望能优化一下", "玩法"],
  ["F010", "B站评论", "角色人设很戳我，已经开始期待后续剧情了", "角色剧情"],
  ["F011", "NGA", "攻略太分散了，想找配队和材料路线要翻很多帖子", "社区内容"],
  ["F012", "TapTap", "更新后偶尔闪退，打到一半直接没了", "性能"],
  ["F013", "小红书", "抽卡规则没看懂，新池子和常驻保底到底怎么算", "抽卡"],
  ["F014", "微博", "这次活动奖励挺舒服，不用每天卡点上线", "活动福利"],
  ["F015", "TapTap", "Boss 二阶段伤害太高，新手练度低根本打不过", "玩法"],
  ["F016", "B站评论", "剧情里角色动机有点突然，没看懂为什么转变这么快", "剧情角色"],
  ["F017", "TapTap", "加载资源反复失败，重新进也不行", "性能"],
  ["F018", "微博", "兑换商店东西太多，不知道优先换什么", "活动福利"],
  ["F019", "小红书", "这个角色建模很好看，拍照党很满意", "剧情角色"],
  ["F020", "TapTap", "每日体力不够用，养成材料卡得很难受", "新手"]
].map(([feedback_id, source, text, context]) => ({feedback_id, source, text, context}));

const categoryRules = [
  ["性能Bug", ["发热", "掉帧", "闪退", "加载", "黑屏", "卡住", "失败", "烫手", "指错"]],
  ["抽卡付费", ["抽卡", "保底", "歪", "充值", "礼包", "付费", "弹窗", "误触"]],
  ["活动福利", ["活动", "福利", "奖励", "兑换", "回坑", "回归", "任务链", "领奖"]],
  ["新手体验", ["新手", "教程", "不知道", "体力", "养谁", "回坑", "系统太多"]],
  ["剧情角色", ["剧情", "角色", "人设", "配音", "PV", "语音", "建模"]],
  ["玩法战斗", ["战斗", "Boss", "关卡", "匹配", "联机", "技能", "手感", "镜头", "高难"]],
  ["社区内容", ["攻略", "社区", "二创", "投稿", "话题", "视频", "合集"]]
];

const negativeWords = ["太肝", "挫败", "掉帧", "发热", "少了", "压力", "不知道", "打不过", "等太久", "不能", "难受", "失败", "不清楚", "复杂", "藏得深"];
const strongNegativeWords = ["闪退", "黑屏", "充值", "到账慢", "误触", "进游戏"];
const positiveWords = ["好看", "舒服", "完整", "感染力", "期待", "满意", "不错", "爽", "可爱", "有记忆点"];

function smoothJump(selector) {
  document.querySelector(selector)?.scrollIntoView({behavior: "smooth", block: "start"});
}

function flashButton(button, text) {
  if (!button) return;
  const original = button.textContent;
  button.textContent = text;
  button.classList.add("success");
  window.setTimeout(() => {
    button.textContent = original;
    button.classList.remove("success");
  }, 1200);
}

function countBy(rows, key) {
  return rows.reduce((acc, row) => {
    acc[row[key]] = (acc[row[key]] || 0) + 1;
    return acc;
  }, {});
}

function localAnalyze(items) {
  const results = items.map(item => {
    const [category, score] = pickCategory(item);
    const sentiment = pickSentiment(item.text);
    const urgency = pickUrgency(category, sentiment, item.text);
    return {
      ...item,
      context: item.context || "",
      category,
      secondary_category: category,
      sentiment,
      urgency,
      key_issue: keyIssue(category),
      evidence: evidence(item.text),
      suggested_action: suggestedAction(category, urgency),
      confidence: category === "其他" ? 0.45 : Math.min(0.95, 0.6 + score * 0.1)
    };
  });
  const summary = aggregate(results);
  return {
    results,
    summary,
    weekly_report: weeklyReport(results, summary)
  };
}

function pickCategory(item) {
  const combined = `${item.context || ""} ${item.text}`;
  let best = ["其他", 0];
  categoryRules.forEach(([category, keywords]) => {
    const score = keywords.filter(keyword => combined.includes(keyword)).length;
    if (score > best[1]) best = [category, score];
  });
  return best;
}

function pickSentiment(text) {
  if (strongNegativeWords.some(word => text.includes(word))) return "强烈负向";
  if (negativeWords.some(word => text.includes(word))) return "负向";
  if (positiveWords.some(word => text.includes(word))) return "正向";
  return "中性";
}

function pickUrgency(category, sentiment, text) {
  if (category === "性能Bug" && sentiment.includes("负向")) return "高";
  if (sentiment === "强烈负向") return "高";
  if (["充值", "误触", "黑屏", "闪退"].some(word => text.includes(word))) return "高";
  if (sentiment.includes("负向")) return "中";
  return "低";
}

function evidence(text) {
  const clauses = text.split(/[，。！？；,.!?;]/).filter(Boolean);
  return (clauses.find(clause => [...negativeWords, ...strongNegativeWords].some(word => clause.includes(word))) || clauses[0] || text).slice(0, 28);
}

function keyIssue(category) {
  return {
    "性能Bug": "技术稳定性影响核心体验",
    "抽卡付费": "付费或抽卡机制带来挫败感",
    "活动福利": "活动负担与奖励感需要平衡",
    "新手体验": "新手目标和资源分配不清晰",
    "剧情角色": "角色剧情体验需要沉淀或优化",
    "玩法战斗": "玩法节奏、难度或战斗反馈需评估",
    "社区内容": "社区内容获取和分发路径需优化",
    "其他": "反馈信息不足，需要补充样本"
  }[category] || "反馈信息不足，需要补充样本";
}

function suggestedAction(category, urgency) {
  const action = {
    "性能Bug": "研发按机型和场景收集日志，验证崩溃率、帧率和发热反馈。",
    "抽卡付费": "产品复核付费规则说明，运营监控付费负反馈和客服咨询量。",
    "活动福利": "产品评估任务耗时和奖励路径，运营对比完成率与回流留存。",
    "新手体验": "产品补充首周培养路线，数据验证新手任务完成率和流失点。",
    "剧情角色": "内容团队沉淀高口碑桥段，观察剧情完成率和社区正向传播。",
    "玩法战斗": "策划核查关卡通过率和匹配耗时，区分难度问题与性能问题。",
    "社区内容": "运营优化攻略索引和精选机制，验证搜索点击率和收藏率。",
    "其他": "运营补充样本来源和上下文，再进入下一轮人工复核。"
  }[category] || "运营补充样本来源和上下文，再进入下一轮人工复核。";
  return `${urgency === "高" ? "高优先级：" : ""}${action}`;
}

function aggregate(results) {
  const category_counts = countBy(results, "category");
  const sentiment_counts = countBy(results, "sentiment");
  const urgency_counts = countBy(results, "urgency");
  const top_issues = Object.entries(category_counts).map(([category, samples]) => {
    const rows = results.filter(row => row.category === category);
    const negative_count = rows.filter(row => row.sentiment.includes("负向")).length;
    const high_count = rows.filter(row => row.urgency === "高").length;
    return {
      category,
      samples,
      negative_count,
      high_count,
      representative_evidence: rows[0]?.evidence || "",
      suggested_action: rows[0]?.suggested_action || "",
      priority: high_count > 0 ? "高" : negative_count > 0 ? "中" : "低"
    };
  }).sort((a, b) => b.high_count - a.high_count || b.negative_count - a.negative_count || b.samples - a.samples);
  return {category_counts, sentiment_counts, urgency_counts, top_issues};
}

function weeklyReport(results, summary) {
  const negative = results.filter(row => row.sentiment.includes("负向")).length;
  const high = results.filter(row => row.urgency === "高").length;
  const topLines = summary.top_issues.slice(0, 5).map((issue, index) =>
    `| ${index + 1} | ${issue.category} | ${issue.samples} | ${issue.negative_count} | ${issue.priority} | ${issue.suggested_action} |`
  );
  return [
    "# 玩家反馈分析周报",
    "",
    "## 一句话结论",
    "",
    `样本内共分析 ${results.length} 条反馈，其中负向反馈 ${negative} 条，高优先级反馈 ${high} 条；优先关注性能、付费和活动负担类问题。`,
    "",
    "## 高频问题 Top 5",
    "",
    "| 排名 | 分类 | 样本数 | 负向数 | 优先级 | 建议动作 |",
    "| --- | --- | --- | --- | --- | --- |",
    ...topLines,
    "",
    "## 风险说明",
    "",
    "- 当前结果由规则 Agent 生成，用于产品原型展示。",
    "- 接入真实 LLM 后，应使用人工 gold label 计算分类一致率、情绪一致率和证据命中率。",
    "- 所有结论只代表样本内反馈，不应直接外推到全量玩家。"
  ].join("\n");
}

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const rows = lines.map(parseCsvLine);
  const headers = rows.shift().map(cell => cell.trim());
  return rows.map((row, index) => {
    const record = Object.fromEntries(headers.map((header, headerIndex) => [header, row[headerIndex] || ""]));
    return {
      feedback_id: record.feedback_id || record.id || `F${String(index + 1).padStart(3, "0")}`,
      source: record.source || record["来源"] || "未标注",
      text: record.text || record.content || record["反馈"] || "",
      context: record.context || record["场景"] || ""
    };
  }).filter(item => item.text.trim());
}

function parseCsvLine(line) {
  const cells = [];
  let cell = "";
  let quoted = false;
  for (let index = 0; index < line.length; index += 1) {
    const char = line[index];
    const next = line[index + 1];
    if (char === '"' && quoted && next === '"') {
      cell += '"';
      index += 1;
    } else if (char === '"') {
      quoted = !quoted;
    } else if (char === "," && !quoted) {
      cells.push(cell);
      cell = "";
    } else {
      cell += char;
    }
  }
  cells.push(cell);
  return cells;
}

function csvFromResults(results) {
  const fields = ["feedback_id", "source", "category", "sentiment", "urgency", "key_issue", "evidence", "suggested_action", "confidence"];
  return [fields.join(","), ...results.map(row => fields.map(field => `"${String(row[field] || "").replaceAll('"', '""')}"`).join(","))].join("\n");
}

function previewItems(items) {
  const headers = "feedback_id,source,text,context";
  const rows = items
    .slice(0, 8)
    .map(item => [item.feedback_id, item.source, item.text, item.context || ""].map(value => `"${String(value).replaceAll('"', '""')}"`).join(","));
  return [headers, ...rows].join("\n");
}

function renderInputPreview() {
  const items = state.items;
  const sources = new Set(items.map(item => item.source).filter(Boolean));
  const contexts = new Set(items.map(item => item.context).filter(Boolean));
  els.inputSummary.innerHTML = [
    [items.length, "待分析反馈"],
    [sources.size || "-", "来源渠道"],
    [contexts.size || "-", "上下文类型"]
  ].map(([value, label]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join("");
  els.inputPreviewRows.innerHTML = items.length
    ? items.slice(0, 8).map(item => `
      <tr>
        <td>${item.feedback_id}</td>
        <td>${item.source}</td>
        <td>${item.text}</td>
        <td>${item.context || ""}</td>
      </tr>
    `).join("")
    : `<tr><td colspan="4">加载样例或上传 CSV 后，这里会显示结构化输入预览。</td></tr>`;
  els.inputPreview.value = previewItems(items);
}

function renderKpis() {
  const high = state.results.filter(item => item.urgency === "高").length;
  const categories = new Set(state.results.map(item => item.category)).size;
  els.kpis.innerHTML = [
    ["输入反馈", state.items.length],
    ["分析结果", state.results.length],
    ["高优先级", high],
    ["覆盖分类", categories || 0]
  ].map(([label, value]) => `<div class="kpi"><strong>${value}</strong><span>${label}</span></div>`).join("");
}

function renderBars() {
  const counts = state.summary?.category_counts || {};
  const max = Math.max(...Object.values(counts), 1);
  els.categoryBars.innerHTML = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => `<div class="bar"><span>${label}</span><b style="--w:${Math.max(8, count / max * 100)}%"></b><span>${count}</span></div>`)
    .join("");
}

function renderIssues() {
  const issues = state.summary?.top_issues || [];
  els.topIssues.innerHTML = issues.slice(0, 5).map(issue => `
    <div class="issue">
      <strong>${issue.category} / ${issue.priority}</strong>
      <span>样本 ${issue.samples}，负向 ${issue.negative_count}，证据：${issue.representative_evidence}</span>
    </div>
  `).join("");
}

function renderFilter() {
  const categories = [...new Set(state.results.map(item => item.category))].sort();
  els.categoryFilter.innerHTML = ["全部", ...categories].map(category => `<option value="${category}">${category}</option>`).join("");
}

function renderRows() {
  const category = els.categoryFilter.value || "全部";
  const rows = state.results.filter(item => category === "全部" || item.category === category);
  els.resultRows.innerHTML = rows.map(item => `
    <tr>
      <td>${item.feedback_id}</td>
      <td>${item.source}</td>
      <td>${item.category}</td>
      <td><span class="pill">${item.sentiment}</span></td>
      <td><span class="pill ${item.urgency === "高" ? "high" : ""}">${item.urgency}</span></td>
      <td>${item.key_issue}<br><small>证据：${item.evidence}</small></td>
      <td>${item.suggested_action}</td>
    </tr>
  `).join("");
}

function renderAll() {
  renderKpis();
  renderBars();
  renderIssues();
  renderFilter();
  renderRows();
  els.weeklyReport.textContent = state.weeklyReport || "运行 Agent 后生成周报。";
}

async function api(path, options = {}) {
  const response = await fetch(path, options);
  if (!response.ok) throw new Error(`${path} failed`);
  return response;
}

async function loadSample() {
  try {
    const response = await api("/api/sample");
    const data = await response.json();
    state.items = data.items;
  } catch {
    state.items = fallbackItems;
  }
  renderInputPreview();
  renderKpis();
  flashButton(els.loadSample, "已加载");
  smoothJump("#run");
}

async function analyzeItems() {
  if (!state.items.length) {
    await loadSample();
  }
  let data;
  try {
    const response = await api("/api/analyze", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({items: state.items})
    });
    data = await response.json();
  } catch {
    data = localAnalyze(state.items);
  }
  state.results = data.results;
  state.summary = data.summary;
  state.weeklyReport = data.weekly_report;
  renderAll();
  flashButton(els.runAgent, "分析完成");
  smoothJump("#dashboard");
}

async function analyzeCsv(file) {
  let data;
  try {
    const response = await api("/api/analyze-csv", {
      method: "POST",
      body: await file.arrayBuffer()
    });
    data = await response.json();
  } catch {
    data = localAnalyze(parseCsv(await file.text()));
  }
  state.items = data.results.map(result => ({
    feedback_id: result.feedback_id,
    source: result.source,
    text: result.text,
    context: result.context
  }));
  state.results = data.results;
  state.summary = data.summary;
  state.weeklyReport = data.weekly_report;
  renderInputPreview();
  renderAll();
  smoothJump("#dashboard");
}

async function exportCsv() {
  if (!state.results.length) return;
  let blob;
  try {
    const response = await api("/api/export-csv", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({results: state.results})
    });
    blob = await response.blob();
  } catch {
    blob = new Blob(["\uFEFF" + csvFromResults(state.results)], {type: "text/csv;charset=utf-8"});
  }
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = "agent-results.csv";
  link.click();
  URL.revokeObjectURL(url);
  flashButton(els.exportCsv, "已导出");
}

els.loadSample.addEventListener("click", loadSample);
els.runAgent.addEventListener("click", analyzeItems);
els.quickRun.addEventListener("click", async () => {
  await loadSample();
  await analyzeItems();
});
els.goRun.addEventListener("click", () => smoothJump("#run"));
els.goReport.addEventListener("click", () => smoothJump("#report"));
els.exportCsv.addEventListener("click", exportCsv);
els.categoryFilter.addEventListener("change", renderRows);
els.copyReport.addEventListener("click", async () => {
  await navigator.clipboard.writeText(state.weeklyReport || "");
  flashButton(els.copyReport, "已复制");
  smoothJump("#report");
});
els.csvInput.addEventListener("change", event => {
  const file = event.target.files?.[0];
  if (file) analyzeCsv(file);
});

renderInputPreview();
renderKpis();
