const state = {
  items: [],
  results: [],
  summary: null,
  weeklyReport: "",
  offline: location.protocol === "file:"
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
  if (els.inputSummary) {
    els.inputSummary.innerHTML = [
      [items.length, "待分析反馈"],
      [sources.size || "-", "来源渠道"],
      [contexts.size || "-", "上下文类型"]
    ].map(([value, label]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join("");
  }
  if (els.inputPreviewRows) {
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
  }
  if (els.inputPreview) {
    els.inputPreview.value = previewItems(items);
  }
}

function renderKpis() {
  const high = state.results.filter(item => item.urgency === "高").length;
  const negative = state.results.filter(item => item.sentiment.includes("负向")).length;
  const categories = new Set(state.results.map(item => item.category)).size;
  els.kpis.innerHTML = [
    ["输入反馈", state.items.length],
    ["分析结果", state.results.length],
    ["高优先级", high],
    ["覆盖分类", categories || 0]
  ].map(([label, value]) => `<div class="kpi"><strong>${value}</strong><span>${label}</span></div>`).join("");
}

const offlineItems = [
  ["F001","TapTap","新活动美术和音乐都很在线，但是每日任务链太长，每天刷完要四十分钟","版本活动"],
  ["F002","B站评论","这个角色剧情塑造挺完整的，最后一段演出很有感染力","角色剧情"],
  ["F003","微博","抽卡保底太远了，攒了两个版本还是歪，体验很挫败","抽卡"],
  ["F004","TapTap","手机发热明显，打副本十分钟就开始掉帧","性能"],
  ["F005","小红书","新手教程信息太多，一开始不知道该先养谁，也不知道体力怎么分配","新手"],
  ["F006","B站评论","战斗手感比上个版本顺了，技能衔接舒服很多","战斗"],
  ["F007","TapTap","福利感觉少了，回坑玩家追进度压力有点大","活动福利"],
  ["F008","微博","剧情文本有点长，日常任务还不能快速跳过","日常体验"],
  ["F009","TapTap","联机匹配等太久，希望能优化一下","玩法"],
  ["F010","B站评论","角色人设很戳我，已经开始期待后续剧情了","角色剧情"],
  ["F011","NGA","攻略太分散了，想找配队和材料路线要翻很多帖子","社区内容"],
  ["F012","TapTap","更新后偶尔闪退，打到一半直接没了","性能"],
  ["F013","小红书","抽卡规则没看懂，新池子和常驻保底到底怎么算","抽卡"],
  ["F014","微博","这次活动奖励挺舒服，不用每天卡点上线","活动福利"],
  ["F015","TapTap","Boss 二阶段伤害太高，新手练度低根本打不过","玩法"],
  ["F016","B站评论","剧情里角色动机有点突然，没看懂为什么转变这么快","剧情角色"],
  ["F017","TapTap","加载资源反复失败，重新进也不行","性能"],
  ["F018","微博","兑换商店东西太多，不知道优先换什么","活动福利"],
  ["F019","小红书","这个角色建模很好看，拍照党很满意","剧情角色"],
  ["F020","TapTap","每日体力不够用，养成材料卡得很难受","新手"],
  ["F021","B站评论","动作反馈很爽，但是锁定目标偶尔飘","玩法"],
  ["F022","TapTap","充值后到账慢，客服入口也不明显","抽卡"],
  ["F023","微博","二创活动规则写得不清楚，不知道能不能用素材","社区内容"],
  ["F024","TapTap","低配手机开最低画质还是烫手","性能"],
  ["F025","B站评论","新地图探索奖励不错，愿意慢慢逛","玩法"],
  ["F026","小红书","回归任务给的东西还行，但流程有点绕","活动福利"],
  ["F027","TapTap","新手池推荐说明太少，怕抽错浪费资源","新手"],
  ["F028","微博","配音很贴脸，角色好感度直接上来了","剧情角色"],
  ["F029","TapTap","多人副本匹配成功后有人掉线就卡住","性能"],
  ["F030","NGA","高难关卡机制有意思，但教学提示不够","玩法"],
  ["F031","TapTap","礼包弹窗有点频繁，刚进游戏就连续跳","抽卡"],
  ["F032","B站评论","官方攻略视频节奏太慢，希望有一分钟速览","社区内容"],
  ["F033","微博","活动剧情挺甜，但战斗插得太密了","活动福利"],
  ["F034","TapTap","任务追踪偶尔指错位置，绕了很久","性能"],
  ["F035","小红书","新手送的角色不知道怎么搭队","新手"],
  ["F036","B站评论","这次角色 PV 很有记忆点，适合传播","剧情角色"],
  ["F037","TapTap","抽卡动画很好看，但是歪了之后落差更大","抽卡"],
  ["F038","微博","社区话题太散，希望官方能做合集","社区内容"],
  ["F039","TapTap","活动小游戏规则复杂，第一遍完全没懂","活动福利"],
  ["F040","NGA","战斗数值不是问题，主要是镜头遮挡","玩法"],
  ["F041","TapTap","进游戏黑屏，清缓存也没用","性能"],
  ["F042","小红书","角色语音互动很可爱，希望多加几句","剧情角色"],
  ["F043","微博","回坑后系统太多，有点不知道从哪开始","新手"],
  ["F044","TapTap","充值按钮误触风险有点高","抽卡"],
  ["F045","B站评论","二创征集主题不错，但投稿入口藏得深","社区内容"],
  ["F046","TapTap","活动最后一天提醒不明显，差点漏领奖励","活动福利"]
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

const negativeWords = ["太肝", "挫败", "掉帧", "发热", "少", "压力", "不知道", "打不过", "等太久", "不能", "难受", "失败", "不清楚", "复杂", "藏得深"];
const strongWords = ["闪退", "黑屏", "充值", "到账慢", "误触", "进游戏"];
const positiveWords = ["好看", "舒服", "完整", "感染力", "期待", "满意", "不错", "爽", "可爱", "有记忆点"];

function offlineCategory(item) {
  const combined = `${item.context} ${item.text}`;
  let best = ["其他", 0];
  categoryRules.forEach(([category, words]) => {
    const score = words.filter(word => combined.includes(word)).length;
    if (score > best[1]) best = [category, score];
  });
  return best[1] > 0 ? best[0] : "其他";
}

function offlineSentiment(text) {
  const strong = strongWords.some(word => text.includes(word));
  const negative = negativeWords.filter(word => text.includes(word)).length;
  const positive = positiveWords.some(word => text.includes(word));
  if (strong) return "强烈负向";
  if (negative > 0) return "负向";
  if (positive) return "正向";
  return "中性";
}

function offlineAnalyze(items) {
  const results = items.map(item => {
    const category = offlineCategory(item);
    const sentiment = offlineSentiment(item.text);
    const urgency = category === "性能Bug" && sentiment.includes("负向") || sentiment === "强烈负向" ? "高" : (sentiment.includes("负向") ? "中" : "低");
    const evidence = item.text.split(/[，。！？]/).find(Boolean) || item.text;
    return {
      ...item,
      category,
      secondary_category: category,
      sentiment,
      urgency,
      key_issue: `${category}相关反馈需要跟进`,
      evidence: evidence.slice(0, 24),
      suggested_action: `${category === "性能Bug" ? "研发" : "产品/运营"}复核该类反馈，补充样本并观察相关指标。`,
      confidence: category === "其他" ? 0.45 : 0.78
    };
  });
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
      priority: high_count > 0 ? "高" : (negative_count > 0 ? "中" : "低")
    };
  }).sort((a, b) => b.negative_count - a.negative_count || b.samples - a.samples);
  const weekly_report = `# 玩家反馈分析周报\n\n## 一句话结论\n\n离线模式共分析 ${results.length} 条反馈，识别 ${top_issues.length} 类问题；优先关注性能、付费和活动负担类反馈。\n\n## 高频问题 Top 5\n\n${top_issues.slice(0, 5).map((item, index) => `${index + 1}. ${item.category}：样本 ${item.samples}，负向 ${item.negative_count}，优先级 ${item.priority}`).join("\n")}\n\n## 说明\n\n当前为 file:// 离线模式，可直接展示交互；如需后端 Agent、上传 CSV 和导出功能，请运行 server.py 后访问 http://127.0.0.1:8765。`;
  return {results, summary: {category_counts, sentiment_counts, urgency_counts, top_issues}, weekly_report};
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

function countBy(rows, key) {
  return rows.reduce((acc, row) => {
    acc[row[key]] = (acc[row[key]] || 0) + 1;
    return acc;
  }, {});
}

function smoothJump(selector) {
  document.querySelector(selector)?.scrollIntoView({behavior: "smooth", block: "start"});
}

function flashButton(button, text) {
  const original = button.textContent;
  button.textContent = text;
  button.classList.add("success");
  window.setTimeout(() => {
    button.textContent = original;
    button.classList.remove("success");
  }, 1200);
}

async function loadSample() {
  if (state.offline) {
    state.items = offlineItems;
  } else {
    try {
      const response = await fetch("/api/sample");
      const data = await response.json();
      state.items = data.items;
    } catch {
      state.offline = true;
      state.items = offlineItems;
    }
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
  if (state.offline) {
    data = offlineAnalyze(state.items);
  } else {
    try {
      const response = await fetch("/api/analyze", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify({items: state.items})
      });
      data = await response.json();
    } catch {
      state.offline = true;
      data = offlineAnalyze(state.items);
    }
  }
  state.results = data.results;
  state.summary = data.summary;
  state.weeklyReport = data.weekly_report;
  renderAll();
  flashButton(els.runAgent, "分析完成");
  smoothJump("#dashboard");
}

async function analyzeCsv(file) {
  if (state.offline) {
    alert("当前为 file:// 离线模式。上传 CSV 和导出请运行 server.py 后访问 http://127.0.0.1:8765。");
    return;
  }
  const response = await fetch("/api/analyze-csv", {
    method: "POST",
    body: await file.arrayBuffer()
  });
  const data = await response.json();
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
  if (state.offline) {
    const fields = ["feedback_id", "source", "category", "sentiment", "urgency", "key_issue", "evidence", "suggested_action", "confidence"];
    const csv = [fields.join(","), ...state.results.map(row => fields.map(field => `"${String(row[field] || "").replaceAll('"', '""')}"`).join(","))].join("\n");
    const blob = new Blob(["\ufeff" + csv], {type: "text/csv;charset=utf-8"});
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "agent-results-offline.csv";
    link.click();
    URL.revokeObjectURL(url);
    flashButton(els.exportCsv, "已导出");
    return;
  }
  const response = await fetch("/api/export-csv", {
    method: "POST",
    headers: {"Content-Type": "application/json"},
    body: JSON.stringify({results: state.results})
  });
  const blob = await response.blob();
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
els.quickRun?.addEventListener("click", async () => {
  await loadSample();
  await analyzeItems();
});
els.goRun?.addEventListener("click", () => smoothJump("#run"));
els.goReport?.addEventListener("click", () => smoothJump("#report"));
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
