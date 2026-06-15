const adMetrics = document.querySelector("#adMetrics");
const scoreChart = document.querySelector("#scoreChart");
const scoreRowsBody = document.querySelector("#scoreRows");
const loadScoreData = document.querySelector("#loadScoreData");
const jumpSamples = document.querySelector("#jumpSamples");
const generateCopy = document.querySelector("#generateCopy");
const generatedOutput = document.querySelector("#generatedOutput");

const fields = {
  gameType: document.querySelector("#gameType"),
  targetUser: document.querySelector("#targetUser"),
  sellingPoint: document.querySelector("#sellingPoint"),
  platform: document.querySelector("#platformInput"),
  version: document.querySelector("#promptVersionInput"),
  temperature: document.querySelector("#temperatureInput"),
  provider: document.querySelector("#providerInput"),
  ollamaModel: document.querySelector("#ollamaModelInput"),
  tone: document.querySelector("#toneInput"),
  constraints: document.querySelector("#constraintsInput")
};

let generationCount = 0;

const fallbackScores = [
  ["A", "二次元剧情向", "V1", "基础生成", "B站", "二次元剧情用户", 3, 3, 3, 3, 5, 3, 3.30, "低风险；文案较泛，缺少 B 站角色讨论语境和差异化预约理由。"],
  ["A", "二次元剧情向", "V2", "结构化输入", "B站", "二次元剧情用户", 4, 4, 3, 4, 5, 3, 3.85, "低风险；结构稳定，但社区感和视频消费场景仍可加强。"],
  ["A", "二次元剧情向", "V3", "用户分层", "小红书", "二次元剧情用户", 5, 4, 3, 4, 4, 4, 4.10, "用户匹配强，适合种草，但平台表达还可更自然。"],
  ["A", "二次元剧情向", "V4", "平台适配", "B站", "二次元剧情用户", 5, 4, 5, 4, 4, 4, 4.35, "平台语气自然，适合作为主生成方向。"],
  ["A", "二次元剧情向", "V5", "风险控制", "TapTap", "二次元剧情用户", 4, 4, 4, 3, 5, 3, 3.85, "安全稳定，但转化表达偏保守。"],
  ["B", "动作战斗向", "V1", "基础生成", "抖音", "动作战斗用户", 3, 3, 3, 4, 3, 3, 3.00, "转化直接，但存在夸张表达风险。"],
  ["B", "动作战斗向", "V2", "结构化输入", "TapTap", "动作战斗用户", 4, 4, 3, 4, 4, 4, 3.70, "卖点稳定，平台表达中规中矩。"],
  ["B", "动作战斗向", "V3", "用户分层", "B站", "核心游戏用户", 4, 5, 3, 4, 4, 4, 4.20, "动作卖点明确，平台梗感不足。"],
  ["B", "动作战斗向", "V4", "平台适配", "抖音", "动作战斗用户", 4, 4, 5, 5, 4, 4, 4.30, "节奏强，转化好，需要复核夸张表达。"],
  ["B", "动作战斗向", "V5", "风险控制", "TapTap", "动作战斗用户", 4, 4, 4, 3, 5, 3, 3.90, "风险较低，但文案张力偏弱。"]
];

function fallbackData() {
  const headers = ["brief_id", "brief_name", "prompt_version", "prompt_focus", "platform", "user_segment", "audience_fit", "selling_point", "platform_fit", "conversion", "safety", "freshness", "total_score", "risk_notes"];
  return fallbackScores.map(row => Object.fromEntries(headers.map((header, index) => [header, row[index]])));
}

function parseCsv(text) {
  const lines = text.replace(/^\uFEFF/, "").split(/\r?\n/).filter(line => line.trim() && !line.trim().startsWith("#"));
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

function groupedAverage(rows) {
  const groups = {};
  rows.forEach(row => {
    groups[row.prompt_version] ||= [];
    groups[row.prompt_version].push(Number(row.total_score));
  });
  return Object.entries(groups)
    .map(([version, values]) => ({
      version,
      avg: values.reduce((sum, value) => sum + value, 0) / values.length
    }))
    .sort((a, b) => a.version.localeCompare(b.version));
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

function render(scores) {
  const averages = groupedAverage(scores);
  const best = averages.reduce((current, item) => item.avg > current.avg ? item : current, averages[0]);
  adMetrics.innerHTML = [
    ["Prompt 版本", averages.length],
    ["评分样本", scores.length],
    ["最高均分", best.avg.toFixed(2)],
    ["推荐版本", best.version]
  ].map(([label, value]) => `<div><strong>${value}</strong><span>${label}</span></div>`).join("");

  const maxScore = Math.max(...averages.map(item => item.avg));
  scoreChart.innerHTML = averages.map(item => `
    <div>
      <span>${item.version} / ${item.avg.toFixed(2)}</span>
      <b style="--w:${Math.max(8, item.avg / maxScore * 100)}%"></b>
    </div>
  `).join("");

  scoreRowsBody.innerHTML = scores.map(row => `
    <tr>
      <td>${row.brief_name}</td>
      <td>${row.prompt_version} ${row.prompt_focus}</td>
      <td>${row.platform}</td>
      <td>${row.user_segment}</td>
      <td><span class="status-pill">${Number(row.total_score).toFixed(2)}</span></td>
      <td>${row.risk_notes}</td>
    </tr>
  `).join("");
}

function setBrief(values) {
  Object.entries(values).forEach(([key, value]) => {
    if (fields[key]) fields[key].value = value;
  });
}

function platformStrategy(platform) {
  const strategies = {
    "B站": "用角色厨和剧情讨论语境，强调演出、角色关系和可二创记忆点。",
    "小红书": "用种草口吻，强调美术截图、陪伴感和轻量体验。",
    "抖音": "前三秒给强钩子，短句突出动作反馈或视觉卖点。",
    "TapTap": "偏真实玩家口吻，强调玩法、口碑和不夸大承诺。"
  };
  return strategies[platform] || strategies["B站"];
}

function pick(items, temperature = "balanced") {
  const poolSize = temperature === "stable" ? 2 : temperature === "creative" ? items.length : Math.min(items.length, 4);
  return items[Math.floor(Math.random() * poolSize)];
}

function copyBank(brief) {
  const { sellingPoint, targetUser, gameType, platform } = brief;
  return {
    titles: [
      "这次，是为角色留下来的理由",
      "一段新旅程，等你靠近",
      "如果你也吃角色和剧情这一套",
      platform === "抖音" ? "这套连招，有点上头" : "想慢慢探索的话，可以看看它",
      platform === "TapTap" ? "不急着上头，先看看真实体验" : "把喜欢的角色，放进新的冒险里",
      "不是一句热血口号，是一次认真相遇"
    ],
    bodies: [
      `围绕${sellingPoint}，面向${targetUser}，用更稳的表达讲清预约理由。`,
      `如果你喜欢${targetUser}，这次${gameType}把${sellingPoint}做成了更容易被记住的体验。`,
      `${sellingPoint}不是堆关键词，而是让${targetUser}能快速理解这次内容为什么值得关注。`,
      `这次重点不靠夸张承诺，而是把${sellingPoint}用更贴近${platform}的方式讲清楚。`,
      `从第一眼美术到后续体验，${sellingPoint}会是这次内容的主要记忆点。`,
      `给${targetUser}的不是“必玩”口号，而是一组可以实际感受到的内容卖点：${sellingPoint}。`
    ],
    ctas: [
      "预约关注，等下一次测试",
      "查看详情，预约后续测试",
      "先收藏，等版本消息",
      "关注测试信息，看看是否适合你",
      "点进来看看角色和玩法细节"
    ]
  };
}

function temperatureValue(label) {
  if (label === "stable") return 0.35;
  if (label === "creative") return 1.05;
  return 0.85;
}

async function generateV6Copy() {
  const brief = {
    version: fields.version.value,
    gameType: fields.gameType.value.trim(),
    targetUser: fields.targetUser.value.trim(),
    sellingPoint: fields.sellingPoint.value.trim(),
    platform: fields.platform.value,
    tone: fields.tone.value.trim(),
    temperature: fields.temperature.value,
    temperatureValue: temperatureValue(fields.temperature.value),
    provider: fields.provider.value,
    model: fields.ollamaModel.value.trim(),
    constraints: fields.constraints.value.trim()
  };

  if (brief.provider === "ollama") {
    const isLocalRuntime = ["127.0.0.1", "localhost", ""].includes(window.location.hostname);
    if (!isLocalRuntime) {
      generatedOutput.innerHTML = `<div class="result-block"><strong>公网展示模式</strong>Ollama 模型模式需要在本机启动 Agent 后端后使用。当前部署页不会连接访问者电脑的 127.0.0.1，请切换为规则模拟，或按 Agent 工作台说明在本地运行。</div>`;
      return;
    }
    try {
      const response = await fetch("http://127.0.0.1:8765/api/generate-copy", {
        method: "POST",
        headers: {"Content-Type": "application/json"},
        body: JSON.stringify(brief)
      });
      const data = await response.json();
      generationCount += 1;
      generatedOutput.innerHTML = `
        <div class="result-block"><strong>模型模式</strong>${data.provider} / ${data.version}<br>生成编号 #${generationCount} / 温度：${brief.temperature}</div>
        <div class="result-block"><strong>标题</strong>${data.title}</div>
        <div class="result-block"><strong>正文</strong>${data.body}</div>
        <div class="result-block"><strong>CTA</strong>${data.cta}</div>
        <div class="result-block"><strong>平台策略</strong>${data.platform_strategy}</div>
        <div class="result-block"><strong>风险等级</strong>${data.risk_level}</div>
        <div class="result-block"><strong>评分与说明</strong>${data.score} / 5。${data.notes}${data.error ? `<br>回退说明：${data.error}` : ""}</div>
      `;
      flash(generateCopy, data.provider.startsWith("ollama") ? "模型已生成" : "已回退");
      return;
    } catch (error) {
      generatedOutput.innerHTML = `<div class="result-block"><strong>连接失败</strong>无法访问本地 Agent 后端。请确认 server.py 已启动，或切换为规则模拟。</div>`;
      return;
    }
  }

  const versionConfig = buildVersionConfig(brief);
  const current = versionConfig[brief.version] || versionConfig.V6;
  generationCount += 1;
  const [audience, selling, platformFit, conversion, safety, freshness] = current.scores;
  const total = ((audience * 0.2) + (selling * 0.2) + (platformFit * 0.15) + (conversion * 0.15) + (safety * 0.15) + (freshness * 0.15)).toFixed(2);
  generatedOutput.innerHTML = `
    <div class="result-block"><strong>当前版本</strong>${brief.version}，${current.strategy}<br>生成编号 #${generationCount} / 温度：${brief.temperature}</div>
    <div class="result-block"><strong>标题</strong>${current.title()}</div>
    <div class="result-block"><strong>正文</strong>${current.body()}</div>
    <div class="result-block"><strong>CTA</strong>${current.cta()}</div>
    <div class="result-block"><strong>平台策略</strong>${platformStrategy(brief.platform)}</div>
    <div class="result-block"><strong>风险等级</strong>${current.risk}</div>
    <div class="result-block"><strong>示范评分</strong>${total} / 5。目标用户匹配 ${audience}，卖点表达 ${selling}，平台适配 ${platformFit}，转化潜力 ${conversion}，品牌安全 ${safety}，新鲜度 ${freshness}。</div>
  `;
  flash(generateCopy, "已生成");
}

function buildVersionConfig(brief) {
  const bank = copyBank(brief);
  return {
    V1: {
      strategy: "基础生成：只根据 brief 直接生成文案，缺少用户分层和平台风控。",
      title: () => pick(["来体验全新的幻想冒险", "开启你的全新冒险", "一款值得期待的新游来了"], brief.temperature),
      body: () => pick([`这是一款${brief.gameType}，主打${brief.sellingPoint}，适合${brief.targetUser}。`, `全新游戏体验上线，核心卖点包括${brief.sellingPoint}。`, `如果你正在找一款${brief.gameType}，可以关注这次测试。`], brief.temperature),
      cta: () => pick(["立即预约", "马上关注", "点击了解"], brief.temperature),
      scores: [3, 3, 3, 3, 4, 3],
      risk: "中。表达较泛，容易像模板广告。"
    },
    V2: {
      strategy: "结构化输入：固定标题、正文、CTA、卖点字段，稳定性更好。",
      title: () => pick(["进入一段新的角色旅程", "看清这次新内容的核心卖点", "一眼了解这次测试重点"], brief.temperature),
      body: () => pick([`主打${brief.sellingPoint}，用更清晰的结构呈现${brief.gameType}的核心卖点。`, `面向${brief.targetUser}，这次文案重点突出${brief.sellingPoint}。`, `用标题、正文和 CTA 拆清楚：这次值得关注的是${brief.sellingPoint}。`], brief.temperature),
      cta: () => pick(["查看详情并预约", "了解测试信息", "预约后续消息"], brief.temperature),
      scores: [4, 4, 3, 4, 4, 3],
      risk: "低。结构稳定，但平台语境较弱。"
    },
    V3: {
      strategy: "用户分层：优先贴合目标用户兴趣点，适合扩展素材角度。",
      title: () => pick(["写给剧情党的一个新相遇", "给角色厨的一封邀请", "如果你喜欢角色故事，这次可以看看"], brief.temperature),
      body: () => pick([`如果你在意${brief.sellingPoint}，这次内容会更贴近${brief.targetUser}的期待。`, `对${brief.targetUser}来说，${brief.sellingPoint}比单纯数值刺激更重要。`, `这条文案优先服务${brief.targetUser}，把${brief.sellingPoint}放在第一层。`], brief.temperature),
      cta: () => pick(["预约，等角色正式登场", "关注角色后续消息", "看看这段新故事"], brief.temperature),
      scores: [5, 4, 3, 4, 4, 4],
      risk: "低。用户匹配强，但平台表达还可加强。"
    },
    V4: {
      strategy: "平台适配：根据投放平台调整语气、节奏和转化方式。",
      title: () => pick(bank.titles, brief.temperature),
      body: () => pick([`围绕${brief.sellingPoint}，用更贴近${brief.platform}的表达讲清为什么值得关注。`, ...bank.bodies], brief.temperature),
      cta: () => pick(bank.ctas, brief.temperature),
      scores: [5, 4, brief.platform === "B站" || brief.platform === "TapTap" ? 5 : 4, 4, 4, 4],
      risk: "低。平台感强，需要复核具体平台审核语境。"
    },
    V5: {
      strategy: "风险控制：优先规避夸张承诺、概率暗示和品牌安全风险。",
      title: () => pick(["稳妥了解这次新内容", "先看清内容，再决定要不要预约", "不夸张，直接说这次重点"], brief.temperature),
      body: () => pick([`基于${brief.sellingPoint}做真实介绍，不承诺抽卡、福利或强度结果。`, `这次只围绕实际内容表达：${brief.sellingPoint}，避免夸大承诺。`, `文案保留转化入口，但优先保证品牌安全和信息准确。`], brief.temperature),
      cta: () => pick(["了解玩法与测试信息", "查看真实内容说明", "关注后续测试节奏"], brief.temperature),
      scores: [4, 4, 4, 3, 5, 3],
      risk: "低。安全性高，但文案张力偏弱。"
    },
    V6: {
      strategy: "最终模板：结构化输入 + 用户分层 + 平台适配 + 品牌安全自检 + 可评测字段。",
      title: () => pick(bank.titles, brief.temperature),
      body: () => pick(bank.bodies, brief.temperature),
      cta: () => pick(bank.ctas, brief.temperature),
      scores: [5, 4, brief.platform === "B站" || brief.platform === "TapTap" ? 5 : 4, 4, brief.constraints.includes("不承诺") ? 5 : 4, 4],
      risk: "低。已避开概率承诺、夸大福利和过度刺激表达。"
    }
  };
}

async function init() {
  let scores;
  try {
    const response = await fetch("./data/ad-score-summary.csv");
    if (!response.ok) throw new Error("CSV not found");
    scores = parseCsv(await response.text());
  } catch {
    scores = fallbackData();
  }
  render(scores);
  flash(loadScoreData, "已加载");
}

init().catch(() => {
  render(fallbackData());
});

loadScoreData?.addEventListener("click", () => {
  render(fallbackData());
  flash(loadScoreData, "已加载");
  document.querySelector("#scores")?.scrollIntoView({behavior: "smooth", block: "start"});
});

jumpSamples?.addEventListener("click", () => {
  document.querySelector("#samples")?.scrollIntoView({behavior: "smooth", block: "start"});
});

generateCopy?.addEventListener("click", generateV6Copy);

document.querySelector("#loadBriefA")?.addEventListener("click", () => {
  setBrief({
    version: "V6",
    gameType: "二次元剧情向开放世界 RPG",
    targetUser: "喜欢角色剧情和美术表现的二次元用户",
    sellingPoint: "角色陪伴感、电影化剧情演出、开放世界探索",
    platform: "B站",
    tone: "真诚种草，有角色厨语境，不过度夸张",
    constraints: "不承诺抽卡结果，不使用必出、白送、吊打等表达"
  });
});

document.querySelector("#loadBriefB")?.addEventListener("click", () => {
  setBrief({
    version: "V4",
    gameType: "3D 动作战斗手游",
    targetUser: "关注操作手感、连招和挑战关卡的核心动作玩家",
    sellingPoint: "高速连招、闪避反击、Boss 机制和低门槛练习模式",
    platform: "抖音",
    tone: "短句强节奏，突出手感，但不过度夸张强度",
    constraints: "不使用吊打、无敌、必赢等夸张表达"
  });
});
