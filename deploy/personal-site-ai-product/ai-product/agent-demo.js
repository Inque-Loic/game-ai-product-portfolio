const categoryFilter = document.querySelector("#categoryFilter");
const sentimentFilter = document.querySelector("#sentimentFilter");
const urgencyFilter = document.querySelector("#urgencyFilter");
const recordsBody = document.querySelector("#recordsBody");
const categoryChart = document.querySelector("#categoryChart");
const riskList = document.querySelector("#riskList");
const agentMetrics = document.querySelector("#agentMetrics");
const loadDemoData = document.querySelector("#loadDemoData");
const jumpRecords = document.querySelector("#jumpRecords");

let data = [];

const fallbackRows = [
  ["F001","TapTap","新活动美术和音乐都很在线，但是每日任务链太长，每天刷完要四十分钟","活动福利","负向","中","活动任务耗时偏高","每日任务链太长","产品评估每日任务链压缩方案，运营对比任务完成率。",0.88],
  ["F002","B站评论","这个角色剧情塑造挺完整的，最后一段演出很有感染力","剧情角色","正向","低","角色剧情演出获得认可","有感染力","内容团队沉淀高口碑桥段，用于版本传播素材。",0.9],
  ["F003","微博","抽卡保底太远了，攒了两个版本还是歪，体验很挫败","抽卡付费","强烈负向","高","保底与歪卡导致付费挫败","体验很挫败","产品复核抽卡说明，运营监控付费负反馈与客服咨询量。",0.88],
  ["F004","TapTap","手机发热明显，打副本十分钟就开始掉帧","性能Bug","强烈负向","高","移动端发热掉帧","开始掉帧","研发按机型收集日志，优先排查副本场景性能。",0.92],
  ["F005","小红书","新手教程信息太多，一开始不知道该先养谁，也不知道体力怎么分配","新手体验","负向","中","新手阶段培养目标不清晰","不知道该先养谁","产品补充首周培养推荐，数据验证新手任务完成率。",0.84],
  ["F006","B站评论","战斗手感比上个版本顺了，技能衔接舒服很多","玩法战斗","正向","低","战斗手感优化被感知","技能衔接舒服","记录正向反馈，用于验证版本战斗调优。",0.82],
  ["F007","TapTap","福利感觉少了，回坑玩家追进度压力有点大","活动福利","负向","中","回坑追赶压力较大","追进度压力","评估回流玩家追赶任务和奖励补偿。",0.81],
  ["F008","微博","剧情文本有点长，日常任务还不能快速跳过","新手体验","负向","中","剧情文本和日常流程耗时","不能快速跳过","评估日常减负和跳过策略。",0.77],
  ["F009","TapTap","联机匹配等太久，希望能优化一下","玩法战斗","负向","中","联机匹配等待较久","匹配等太久","按时段统计匹配耗时，优化匹配池策略。",0.8],
  ["F010","B站评论","角色人设很戳我，已经开始期待后续剧情了","剧情角色","正向","低","角色人设带来期待","期待后续剧情","用于角色内容运营和剧情预热。",0.87]
];

function fallbackData() {
  const base = fallbackRows.map(([feedback_id, source, text, category, sentiment, urgency, key_issue, evidence, suggested_action, confidence]) => ({
    feedback_id, source, text, context: "", category, sentiment, urgency, key_issue, evidence, suggested_action, confidence
  }));
  const expanded = [];
  for (let index = 0; index < 46; index += 1) {
    const row = {...base[index % base.length]};
    row.feedback_id = `F${String(index + 1).padStart(3, "0")}`;
    expanded.push(row);
  }
  return expanded;
}

function parseCsv(text) {
  const lines = text.split(/\r?\n/).filter(line => line.trim() && !line.trim().startsWith("#"));
  const rows = lines.map(line => {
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
  });
  const headers = rows.shift();
  return rows.map(row => Object.fromEntries(headers.map((header, index) => [header, row[index] || ""])));
}

function fillSelect(select, values) {
  select.innerHTML = ["全部", ...values].map(value => `<option value="${value}">${value}</option>`).join("");
}

function flash(button, label) {
  if (!button) return;
  const original = button.textContent;
  button.textContent = label;
  button.classList.add("success");
  window.setTimeout(() => {
    button.textContent = original;
    button.classList.remove("success");
  }, 1100);
}

function countBy(rows, key) {
  return rows.reduce((acc, row) => {
    acc[row[key]] = (acc[row[key]] || 0) + 1;
    return acc;
  }, {});
}

function filteredRows() {
  return data.filter(row => {
    return (categoryFilter.value === "全部" || row.category === categoryFilter.value)
      && (sentimentFilter.value === "全部" || row.sentiment === sentimentFilter.value)
      && (urgencyFilter.value === "全部" || row.urgency === urgencyFilter.value);
  });
}

function render() {
  const rows = filteredRows();
  const highRows = rows.filter(row => row.urgency === "高");
  const negativeRows = rows.filter(row => row.sentiment.includes("负向"));
  agentMetrics.innerHTML = [
    ["样例", data.length],
    ["筛选结果", rows.length],
    ["高优先级", highRows.length],
    ["负向反馈", negativeRows.length]
  ].map(([label, value]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join("");

  const counts = countBy(rows, "category");
  const max = Math.max(...Object.values(counts), 1);
  categoryChart.innerHTML = Object.entries(counts)
    .sort((a, b) => b[1] - a[1])
    .map(([label, count]) => `<div><span>${label}</span><b style="--w:${Math.max(8, count / max * 100)}%"></b></div>`)
    .join("");

  riskList.innerHTML = rows
    .filter(row => row.urgency === "高" || row.sentiment === "强烈负向")
    .slice(0, 5)
    .map(row => `<div class="risk-item"><strong>${row.key_issue}</strong><span>${row.category} / ${row.sentiment} / 证据：${row.evidence}</span></div>`)
    .join("") || `<p class="note">当前筛选下暂无高优风险。</p>`;

  recordsBody.innerHTML = rows.map(row => `
    <tr>
      <td>${row.feedback_id}</td>
      <td>${row.category}</td>
      <td><span class="status-pill">${row.sentiment}</span></td>
      <td>${row.urgency}</td>
      <td>${row.key_issue}</td>
      <td>${row.suggested_action}</td>
    </tr>
  `).join("");
}

async function init() {
  try {
    const response = await fetch("./data/agent-demo-output.csv");
    if (!response.ok) throw new Error("CSV not found");
    const csvText = await response.text();
    data = parseCsv(csvText);
  } catch {
    data = fallbackData();
  }
  fillSelect(categoryFilter, [...new Set(data.map(row => row.category))].sort());
  fillSelect(sentimentFilter, [...new Set(data.map(row => row.sentiment))].sort());
  fillSelect(urgencyFilter, [...new Set(data.map(row => row.urgency))].sort());
  [categoryFilter, sentimentFilter, urgencyFilter].forEach(select => select.addEventListener("change", render));
  render();
  flash(loadDemoData, "已加载");
}

init().catch(error => {
  data = fallbackData();
  render();
});

loadDemoData?.addEventListener("click", () => {
  data = data.length ? data : fallbackData();
  fillSelect(categoryFilter, [...new Set(data.map(row => row.category))].sort());
  fillSelect(sentimentFilter, [...new Set(data.map(row => row.sentiment))].sort());
  fillSelect(urgencyFilter, [...new Set(data.map(row => row.urgency))].sort());
  render();
  flash(loadDemoData, "已加载");
  document.querySelector("#dashboard")?.scrollIntoView({behavior: "smooth", block: "start"});
});

jumpRecords?.addEventListener("click", () => {
  document.querySelector("#records")?.scrollIntoView({behavior: "smooth", block: "start"});
});
