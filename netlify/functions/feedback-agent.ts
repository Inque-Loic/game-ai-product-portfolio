import type { Config, Context } from "@netlify/functions";

type Feedback = {
  feedback_id: string;
  source: string;
  text: string;
  context?: string;
};

type AnalysisResult = Feedback & {
  context: string;
  category: string;
  secondary_category: string;
  sentiment: string;
  urgency: string;
  key_issue: string;
  evidence: string;
  suggested_action: string;
  confidence: number;
};

const sampleItems: Feedback[] = [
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
  ["F020", "TapTap", "每日体力不够用，养成材料卡得很难受", "新手"],
  ["F021", "B站评论", "动作反馈很爽，但是锁定目标偶尔飘", "玩法"],
  ["F022", "TapTap", "充值后到账慢，客服入口也不明显", "抽卡"],
  ["F023", "微博", "二创活动规则写得不清楚，不知道能不能用素材", "社区内容"],
  ["F024", "TapTap", "低配手机开最低画质还是烫手", "性能"],
  ["F025", "B站评论", "新地图探索奖励不错，愿意慢慢逛", "玩法"],
  ["F026", "小红书", "回归任务给的东西还行，但流程有点绕", "活动福利"],
  ["F027", "TapTap", "新手池推荐说明太少，怕抽错浪费资源", "新手"],
  ["F028", "微博", "配音很贴脸，角色好感度直接上来了", "剧情角色"],
  ["F029", "TapTap", "多人副本匹配成功后有人掉线就卡住", "性能"],
  ["F030", "NGA", "高难关卡机制有意思，但教学提示不够", "玩法"],
  ["F031", "TapTap", "礼包弹窗有点频繁，刚进游戏就连续跳", "抽卡"],
  ["F032", "B站评论", "官方攻略视频节奏太慢，希望有一分钟速览", "社区内容"],
  ["F033", "微博", "活动剧情挺甜，但战斗插得太密了", "活动福利"],
  ["F034", "TapTap", "任务追踪偶尔指错位置，绕了很久", "性能"],
  ["F035", "小红书", "新手送的角色不知道怎么搭队", "新手"],
  ["F036", "B站评论", "这次角色 PV 很有记忆点，适合传播", "剧情角色"],
  ["F037", "TapTap", "抽卡动画很好看，但是歪了之后落差更大", "抽卡"],
  ["F038", "微博", "社区话题太散，希望官方能做合集", "社区内容"],
  ["F039", "TapTap", "活动小游戏规则复杂，第一遍完全没懂", "活动福利"],
  ["F040", "NGA", "战斗数值不是问题，主要是镜头遮挡", "玩法"],
  ["F041", "TapTap", "进游戏黑屏，清缓存也没用", "性能"],
  ["F042", "小红书", "角色语音互动很可爱，希望多加几句", "剧情角色"],
  ["F043", "微博", "回坑后系统太多，有点不知道从哪开始", "新手"],
  ["F044", "TapTap", "充值按钮误触风险有点高", "抽卡"],
  ["F045", "B站评论", "二创征集主题不错，但投稿入口藏得深", "社区内容"],
  ["F046", "TapTap", "活动最后一天提醒不明显，差点漏领奖励", "活动福利"]
].map(([feedback_id, source, text, context]) => ({feedback_id, source, text, context}));

const categoryRules: Array<[string, string[]]> = [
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

function json(data: unknown, status = 200): Response {
  return new Response(JSON.stringify(data), {
    status,
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Headers": "Content-Type",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS"
    }
  });
}

function parseCsv(text: string): Feedback[] {
  const clean = text.replace(/^\uFEFF/, "");
  const lines = clean.split(/\r?\n/).filter(Boolean);
  if (!lines.length) return [];
  const rows = lines.map(parseCsvLine);
  const headers = rows.shift()!.map(cell => cell.trim());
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

function parseCsvLine(line: string): string[] {
  const cells: string[] = [];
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

function pickCategory(item: Feedback): [string, number] {
  const combined = `${item.context || ""} ${item.text}`;
  let best: [string, number] = ["其他", 0];
  for (const [category, keywords] of categoryRules) {
    const score = keywords.filter(keyword => combined.includes(keyword)).length;
    if (score > best[1]) best = [category, score];
  }
  return best;
}

function pickSentiment(text: string): string {
  const strong = strongNegativeWords.some(word => text.includes(word));
  const negative = negativeWords.filter(word => text.includes(word)).length;
  const positive = positiveWords.some(word => text.includes(word));
  if (strong) return "强烈负向";
  if (negative > 0) return "负向";
  if (positive) return "正向";
  return "中性";
}

function pickUrgency(category: string, sentiment: string, text: string): string {
  if (category === "性能Bug" && sentiment.includes("负向")) return "高";
  if (sentiment === "强烈负向") return "高";
  if (["充值", "误触", "黑屏", "闪退"].some(word => text.includes(word))) return "高";
  if (sentiment.includes("负向")) return "中";
  return "低";
}

function getEvidence(text: string): string {
  const clauses = text.split(/[，。！？；,.!?;]/).filter(Boolean);
  const sorted = clauses.sort((a, b) => scoreEvidence(b) - scoreEvidence(a));
  return (sorted[0] || text).slice(0, 28);
}

function scoreEvidence(text: string): number {
  return [...negativeWords, ...strongNegativeWords].filter(word => text.includes(word)).length;
}

function keyIssue(category: string): string {
  const map: Record<string, string> = {
    "性能Bug": "技术稳定性影响核心体验",
    "抽卡付费": "付费或抽卡机制带来挫败感",
    "活动福利": "活动负担与奖励感需要平衡",
    "新手体验": "新手目标和资源分配不清晰",
    "剧情角色": "角色剧情体验需要沉淀或优化",
    "玩法战斗": "玩法节奏、难度或战斗反馈需评估",
    "社区内容": "社区内容获取和分发路径需优化",
    "其他": "反馈信息不足，需要补充样本"
  };
  return map[category] || map["其他"];
}

function suggestedAction(category: string, urgency: string): string {
  const actions: Record<string, string> = {
    "性能Bug": "研发按机型和场景收集日志，验证崩溃率、帧率和发热反馈。",
    "抽卡付费": "产品复核付费规则说明，运营监控付费负反馈和客服咨询量。",
    "活动福利": "产品评估任务耗时和奖励路径，运营对比完成率与回流留存。",
    "新手体验": "产品补充首周培养路线，数据验证新手任务完成率和流失点。",
    "剧情角色": "内容团队沉淀高口碑桥段，观察剧情完成率和社区正向传播。",
    "玩法战斗": "策划核查关卡通过率和匹配耗时，区分难度问题与性能问题。",
    "社区内容": "运营优化攻略索引和精选机制，验证搜索点击率和收藏率。",
    "其他": "运营补充样本来源和上下文，再进入下一轮人工复核。"
  };
  return `${urgency === "高" ? "高优先级：" : ""}${actions[category] || actions["其他"]}`;
}

function analyzeItems(items: Feedback[]) {
  const results: AnalysisResult[] = items.map(item => {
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
      evidence: getEvidence(item.text),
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

function aggregate(results: AnalysisResult[]) {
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

function countBy<T extends Record<string, unknown>>(rows: T[], key: keyof T): Record<string, number> {
  return rows.reduce<Record<string, number>>((acc, row) => {
    const value = String(row[key]);
    acc[value] = (acc[value] || 0) + 1;
    return acc;
  }, {});
}

function weeklyReport(results: AnalysisResult[], summary: ReturnType<typeof aggregate>): string {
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

function csvFromResults(results: AnalysisResult[]): string {
  const fields = ["feedback_id", "source", "category", "sentiment", "urgency", "key_issue", "evidence", "suggested_action", "confidence"];
  const lines = [
    fields.join(","),
    ...results.map(row => fields.map(field => csvEscape(String(row[field as keyof AnalysisResult] ?? ""))).join(","))
  ];
  return `\uFEFF${lines.join("\n")}`;
}

function csvEscape(value: string): string {
  return `"${value.replaceAll('"', '""')}"`;
}

export default async (req: Request, context: Context) => {
  if (req.method === "OPTIONS") return new Response(null, {status: 204});
  const path = new URL(req.url).pathname;

  if (path === "/api/sample" && req.method === "GET") {
    return json({items: sampleItems});
  }

  if (path === "/api/analyze" && req.method === "POST") {
    const payload = await req.json();
    return json(analyzeItems(payload.items || []));
  }

  if (path === "/api/analyze-csv" && req.method === "POST") {
    const items = parseCsv(await req.text());
    return json(analyzeItems(items));
  }

  if (path === "/api/export-csv" && req.method === "POST") {
    const payload = await req.json();
    const body = csvFromResults(payload.results || []);
    return new Response(body, {
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": "attachment; filename=agent-results.csv"
      }
    });
  }

  return json({error: "not found"}, 404);
};

export const config: Config = {
  path: ["/api/sample", "/api/analyze", "/api/analyze-csv", "/api/export-csv"],
  method: ["GET", "POST", "OPTIONS"]
};

