from __future__ import annotations

import csv
import io
import json
import re
import urllib.error
import urllib.request
from collections import Counter, defaultdict
from dataclasses import asdict, dataclass
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse


ROOT = Path(__file__).resolve().parents[1]
STATIC_DIR = Path(__file__).resolve().parent / "static"
SAMPLE_CSV = ROOT.parents[1] / "data" / "player_feedback_sample.csv"


@dataclass
class Feedback:
    feedback_id: str
    source: str
    text: str
    context: str = ""


@dataclass
class AnalysisResult:
    feedback_id: str
    source: str
    text: str
    context: str
    category: str
    secondary_category: str
    sentiment: str
    urgency: str
    key_issue: str
    evidence: str
    suggested_action: str
    confidence: float


CATEGORY_RULES = [
    ("性能Bug", ["发热", "掉帧", "闪退", "卡死", "崩溃", "加载", "黑屏", "下载", "网络", "bug", "Bug"]),
    ("抽卡付费", ["抽卡", "保底", "歪", "充值", "礼包", "付费", "概率", "648", "月卡"]),
    ("活动福利", ["活动", "福利", "奖励", "签到", "兑换", "回坑", "回归", "任务链", "肝"]),
    ("新手体验", ["新手", "教程", "不知道", "体力", "养谁", "引导", "前期", "入坑"]),
    ("剧情角色", ["剧情", "角色", "人设", "配音", "演出", "台词", "NPC", "主线"]),
    ("玩法战斗", ["战斗", "副本", "Boss", "关卡", "匹配", "联机", "技能", "手感", "难度", "养成"]),
    ("社区内容", ["攻略", "社区", "二创", "同人", "话题", "转发", "评论区", "视频"]),
]

SECONDARY_RULES = {
    "性能Bug": "性能稳定性",
    "抽卡付费": "付费挫败",
    "活动福利": "活动负担",
    "新手体验": "新手引导",
    "剧情角色": "角色剧情",
    "玩法战斗": "玩法体验",
    "社区内容": "社区内容",
    "其他": "泛反馈",
}

NEGATIVE_WORDS = ["太肝", "挫败", "掉帧", "发热", "闪退", "少", "压力", "不知道", "打不过", "等太久", "不能", "难受", "劝退", "崩"]
STRONG_NEGATIVE_WORDS = ["闪退", "崩溃", "充了", "扣款", "劝退", "退坑", "进不去", "黑屏", "严重", "歪"]
POSITIVE_WORDS = ["好看", "舒服", "完整", "感染力", "期待", "喜欢", "在线", "顺", "认可", "很戳"]


def parse_csv_bytes(raw: bytes) -> list[Feedback]:
    text = raw.decode("utf-8-sig")
    rows = csv.DictReader(io.StringIO(text))
    feedback: list[Feedback] = []
    for index, row in enumerate(rows, start=1):
        body = (row.get("text") or row.get("反馈") or row.get("content") or "").strip()
        if not body:
            continue
        feedback.append(
            Feedback(
                feedback_id=(row.get("feedback_id") or row.get("id") or f"F{index:03d}").strip(),
                source=(row.get("source") or row.get("来源") or "未标注").strip(),
                text=body,
                context=(row.get("context") or row.get("场景") or "").strip(),
            )
        )
    return feedback


def load_sample_feedback() -> list[Feedback]:
    return parse_csv_bytes(SAMPLE_CSV.read_bytes())


def pick_category(text: str, context: str) -> tuple[str, int]:
    combined = f"{context} {text}"
    scores = []
    for category, keywords in CATEGORY_RULES:
        score = sum(1 for keyword in keywords if keyword in combined)
        scores.append((score, category))
    score, category = max(scores)
    return (category if score > 0 else "其他", score)


def pick_sentiment(text: str) -> str:
    strong = sum(1 for word in STRONG_NEGATIVE_WORDS if word in text)
    negative = sum(1 for word in NEGATIVE_WORDS if word in text)
    positive = sum(1 for word in POSITIVE_WORDS if word in text)
    if strong >= 1 or negative >= 2:
        return "强烈负向" if strong >= 1 else "负向"
    if negative == 1:
        return "负向"
    if positive >= 1:
        return "正向"
    return "中性"


def pick_urgency(category: str, sentiment: str, text: str) -> str:
    if category == "性能Bug" and sentiment in {"负向", "强烈负向"}:
        return "高"
    if category == "抽卡付费" and sentiment == "强烈负向":
        return "高"
    if any(word in text for word in ["闪退", "扣款", "进不去", "黑屏"]):
        return "高"
    if sentiment in {"负向", "强烈负向"}:
        return "中"
    return "低"


def evidence(text: str) -> str:
    clauses = re.split(r"[，。！？；,.!?;]", text)
    ranked = sorted(clauses, key=lambda c: any(word in c for word in NEGATIVE_WORDS + STRONG_NEGATIVE_WORDS), reverse=True)
    return (ranked[0] if ranked and ranked[0] else text)[:24]


def key_issue(category: str, sentiment: str, text: str) -> str:
    if category == "性能Bug":
        return "技术稳定性影响核心体验"
    if category == "抽卡付费":
        return "抽卡或付费机制带来挫败感"
    if category == "活动福利":
        return "活动负担或奖励感知需要评估"
    if category == "新手体验":
        return "新手阶段目标和资源分配不清晰"
    if category == "剧情角色":
        return "角色剧情体验需要沉淀或优化"
    if category == "玩法战斗":
        return "玩法战斗节奏和难度需要评估"
    if category == "社区内容":
        return "社区内容获取和分发体验需优化"
    return "反馈信息不足，需要补充样本"


def suggested_action(category: str, urgency: str) -> str:
    actions = {
        "性能Bug": "研发按机型和场景收集日志，验证崩溃率、帧率和发热反馈。",
        "抽卡付费": "产品复核付费规则说明，运营监控付费负反馈和客服咨询量。",
        "活动福利": "产品评估任务耗时和奖励路径，运营对比完成率与回流留存。",
        "新手体验": "产品补充首周培养路线，数据验证新手任务完成率和流失点。",
        "剧情角色": "内容团队沉淀高口碑桥段，观察剧情完成率和社区正向传播。",
        "玩法战斗": "策划核查关卡通关率和匹配耗时，区分难度问题与性能问题。",
        "社区内容": "运营优化攻略索引和精选机制，验证搜索点击率和收藏率。",
        "其他": "运营补充样本来源和上下文，再进入下一轮人工复核。",
    }
    prefix = "高优先级：" if urgency == "高" else ""
    return prefix + actions[category]


def analyze_feedback(item: Feedback) -> AnalysisResult:
    category, score = pick_category(item.text, item.context)
    sentiment = pick_sentiment(item.text)
    urgency = pick_urgency(category, sentiment, item.text)
    confidence = min(0.95, 0.55 + score * 0.1)
    if category == "其他":
        confidence = 0.45
    if len(item.text) < 8:
        confidence = min(confidence, 0.5)
    return AnalysisResult(
        feedback_id=item.feedback_id,
        source=item.source,
        text=item.text,
        context=item.context,
        category=category,
        secondary_category=SECONDARY_RULES[category],
        sentiment=sentiment,
        urgency=urgency,
        key_issue=key_issue(category, sentiment, item.text),
        evidence=evidence(item.text),
        suggested_action=suggested_action(category, urgency),
        confidence=round(confidence, 2),
    )


def aggregate(results: list[AnalysisResult]) -> dict:
    category_counts = Counter(result.category for result in results)
    sentiment_counts = Counter(result.sentiment for result in results)
    urgency_counts = Counter(result.urgency for result in results)
    by_category: dict[str, list[AnalysisResult]] = defaultdict(list)
    for result in results:
        by_category[result.category].append(result)
    top_issues = []
    for category, rows in by_category.items():
        negative = sum(1 for row in rows if "负向" in row.sentiment)
        high = sum(1 for row in rows if row.urgency == "高")
        top_issues.append(
            {
                "category": category,
                "samples": len(rows),
                "negative_count": negative,
                "high_count": high,
                "representative_evidence": rows[0].evidence,
                "suggested_action": rows[0].suggested_action,
                "priority": "高" if high > 0 else ("中" if negative > 0 else "低"),
            }
        )
    top_issues.sort(key=lambda item: (item["priority"] == "高", item["negative_count"], item["samples"]), reverse=True)
    return {
        "category_counts": category_counts,
        "sentiment_counts": sentiment_counts,
        "urgency_counts": urgency_counts,
        "top_issues": top_issues,
    }


def weekly_report(results: list[AnalysisResult], summary: dict) -> str:
    total = len(results)
    negative = sum(1 for row in results if "负向" in row.sentiment)
    high = sum(1 for row in results if row.urgency == "高")
    top_lines = []
    for index, issue in enumerate(summary["top_issues"][:5], start=1):
        top_lines.append(
            f"| {index} | {issue['category']} | {issue['samples']} | {issue['negative_count']} | {issue['priority']} | {issue['suggested_action']} |"
        )
    return "\n".join(
        [
            "# 玩家反馈分析周报",
            "",
            "## 一句话结论",
            "",
            f"样本内共分析 {total} 条反馈，其中负向反馈 {negative} 条，高优先级反馈 {high} 条；优先关注性能、付费和活动负担类问题。",
            "",
            "## 高频问题 Top 5",
            "",
            "| 排名 | 分类 | 样本数 | 负向数 | 优先级 | 建议动作 |",
            "| --- | --- | --- | --- | --- | --- |",
            *top_lines,
            "",
            "## 风险说明",
            "",
            "- 当前结果由本地规则 Agent 生成，用于产品原型展示。",
            "- 接入真实 LLM 后，应使用人工 gold label 计算分类一致率、情绪一致率和证据命中率。",
            "- 所有结论仅代表样本内反馈，不应直接外推到全量玩家。",
        ]
    )


def analyze(items: list[Feedback]) -> dict:
    results = [analyze_feedback(item) for item in items]
    summary = aggregate(results)
    return {
        "results": [asdict(result) for result in results],
        "summary": {
            "category_counts": dict(summary["category_counts"]),
            "sentiment_counts": dict(summary["sentiment_counts"]),
            "urgency_counts": dict(summary["urgency_counts"]),
            "top_issues": summary["top_issues"],
        },
        "weekly_report": weekly_report(results, summary),
    }


def csv_from_results(results: list[dict]) -> str:
    output = io.StringIO()
    fields = ["feedback_id", "source", "category", "sentiment", "urgency", "key_issue", "evidence", "suggested_action", "confidence"]
    writer = csv.DictWriter(output, fieldnames=fields)
    writer.writeheader()
    for result in results:
        writer.writerow({field: result.get(field, "") for field in fields})
    return output.getvalue()


def fallback_ad_copy(payload: dict) -> dict:
    platform = payload.get("platform", "B站")
    selling_point = payload.get("sellingPoint", "角色剧情、美术表现和探索体验")
    target_user = payload.get("targetUser", "二次元游戏用户")
    version = payload.get("version", "V6")
    if platform == "抖音":
        title = "这套体验，有点上头"
        cta = "关注测试消息"
    elif platform == "TapTap":
        title = "想慢慢体验剧情和探索，可以看看它"
        cta = "查看详情，预约后续测试"
    else:
        title = "这次，是为角色留下来的"
        cta = "预约关注，等下一次测试"
    return {
        "provider": "fallback-rule",
        "version": version,
        "title": title,
        "body": f"围绕{selling_point}，面向{target_user}，用稳妥表达讲清预约理由。",
        "cta": cta,
        "platform_strategy": f"根据{platform}语境调整文案节奏，避免夸大承诺。",
        "risk_level": "低",
        "score": 4.2,
        "notes": "未连接本地 Ollama，已使用规则兜底生成。",
    }


def ollama_ad_copy(payload: dict) -> dict:
    model = payload.get("model") or "qwen2.5:7b"
    prompt = f"""
你是游戏广告投放文案策划。请基于以下 brief 生成一条中文广告文案，并输出 JSON。

Prompt 版本：{payload.get("version", "V6")}
游戏类型：{payload.get("gameType", "")}
目标用户：{payload.get("targetUser", "")}
核心卖点：{payload.get("sellingPoint", "")}
投放平台：{payload.get("platform", "")}
文案风格：{payload.get("tone", "")}
限制条件：{payload.get("constraints", "")}

JSON 字段：
- title
- body
- cta
- platform_strategy
- risk_level
- score，1 到 5 的数字
- notes，简短说明评分原因

要求：
1. 不承诺抽卡结果、福利、概率或强度。
2. 避免低俗、擦边、夸张和误导。
3. 文案要适配投放平台语境。
4. 只输出 JSON，不输出 Markdown。
""".strip()
    request_body = json.dumps(
        {
            "model": model,
            "prompt": prompt,
            "stream": False,
            "options": {
                "temperature": float(payload.get("temperatureValue", 0.85)),
                "top_p": 0.95,
            },
        },
        ensure_ascii=False,
    ).encode("utf-8")
    request = urllib.request.Request(
        "http://127.0.0.1:11434/api/generate",
        data=request_body,
        headers={"Content-Type": "application/json"},
        method="POST",
    )
    with urllib.request.urlopen(request, timeout=30) as response:
        raw = json.loads(response.read().decode("utf-8"))
    text = raw.get("response", "").strip()
    match = re.search(r"\{[\s\S]*\}", text)
    if not match:
        raise ValueError("Ollama response did not contain JSON")
    parsed = json.loads(match.group(0))
    return {
        "provider": f"ollama:{model}",
        "version": payload.get("version", "V6"),
        "title": parsed.get("title", ""),
        "body": parsed.get("body", ""),
        "cta": parsed.get("cta", ""),
        "platform_strategy": parsed.get("platform_strategy", ""),
        "risk_level": parsed.get("risk_level", "待复核"),
        "score": parsed.get("score", ""),
        "notes": parsed.get("notes", ""),
    }


def generate_ad_copy(payload: dict) -> dict:
    provider = payload.get("provider", "rule")
    if provider == "ollama":
        try:
            return ollama_ad_copy(payload)
        except (urllib.error.URLError, TimeoutError, ValueError, json.JSONDecodeError, OSError) as exc:
            result = fallback_ad_copy(payload)
            result["error"] = f"Ollama unavailable: {exc}"
            return result
    return fallback_ad_copy(payload)


class AgentHandler(BaseHTTPRequestHandler):
    def send_json(self, payload: dict, status: int = 200) -> None:
        body = json.dumps(payload, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_OPTIONS(self) -> None:
        self.send_response(204)
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
        self.end_headers()

    def do_GET(self) -> None:
        path = urlparse(self.path).path
        if path == "/api/sample":
            self.send_json({"items": [asdict(item) for item in load_sample_feedback()]})
            return
        if path == "/":
            path = "/index.html"
        file_path = STATIC_DIR / path.lstrip("/")
        if file_path.is_file():
            content = file_path.read_bytes()
            content_type = "text/html; charset=utf-8"
            if file_path.suffix == ".css":
                content_type = "text/css; charset=utf-8"
            if file_path.suffix == ".js":
                content_type = "text/javascript; charset=utf-8"
            self.send_response(200)
            self.send_header("Content-Type", content_type)
            self.send_header("Content-Length", str(len(content)))
            self.end_headers()
            self.wfile.write(content)
            return
        self.send_json({"error": "not found"}, status=404)

    def do_POST(self) -> None:
        path = urlparse(self.path).path
        length = int(self.headers.get("Content-Length", "0"))
        raw = self.rfile.read(length)
        if path == "/api/analyze":
            payload = json.loads(raw.decode("utf-8"))
            items = [Feedback(**item) for item in payload.get("items", [])]
            self.send_json(analyze(items))
            return
        if path == "/api/analyze-csv":
            items = parse_csv_bytes(raw)
            self.send_json(analyze(items))
            return
        if path == "/api/export-csv":
            payload = json.loads(raw.decode("utf-8"))
            body = csv_from_results(payload.get("results", [])).encode("utf-8-sig")
            self.send_response(200)
            self.send_header("Content-Type", "text/csv; charset=utf-8")
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Content-Disposition", "attachment; filename=agent-results.csv")
            self.send_header("Content-Length", str(len(body)))
            self.end_headers()
            self.wfile.write(body)
            return
        if path == "/api/generate-copy":
            payload = json.loads(raw.decode("utf-8"))
            self.send_json(generate_ad_copy(payload))
            return
        self.send_json({"error": "not found"}, status=404)


def main() -> None:
    server = ThreadingHTTPServer(("127.0.0.1", 8765), AgentHandler)
    print("Player Feedback Agent running at http://127.0.0.1:8765")
    server.serve_forever()


if __name__ == "__main__":
    main()
