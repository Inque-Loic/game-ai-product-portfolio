# 玩家反馈分析 Agent 本地产品原型

## 定位

这是一个可运行的本地 Agent 产品原型，用于证明“做过 AI 产品/Agent/自动化工具”。

当前版本使用本地规则 Agent 跑通完整链路：

1. 导入玩家反馈 CSV。
2. 自动分类、情绪判断、紧急度判断。
3. 提取证据短语和关键问题。
4. 生成建议动作。
5. 聚合高频问题。
6. 生成运营周报。
7. 导出分析结果 CSV。

后续可把 `server.py` 中的 `analyze_feedback` 替换为 Dify、Coze、OpenAI API 或 OpenClaw 工作流调用。

## 运行

在项目根目录执行：

```powershell
python projects/player-feedback-agent/app/server.py
```

浏览器打开：

```text
http://127.0.0.1:8765
```

## 直接双击 HTML 的离线模式

如果直接打开：

```text
projects/player-feedback-agent/app/static/index.html
```

页面会自动进入 `file://` 离线模式：

- 可以加载内置 46 条示范反馈。
- 可以运行前端规则分析。
- 可以生成看板、表格和周报。
- 可以导出离线 CSV。

但离线模式不能调用后端接口，因此不支持真正的后端上传处理链路。正式展示“落地 Agent 产品”时，建议使用 `python projects/player-feedback-agent/app/server.py` 启动服务后访问 `http://127.0.0.1:8765`。

## 输入 CSV 格式

```csv
feedback_id,source,text,context
F001,TapTap,新活动美术很好看但是任务太肝了,版本活动
```

字段说明：

- `feedback_id`：反馈编号。
- `source`：来源平台。
- `text`：玩家原文。
- `context`：版本、活动、角色、渠道等可选上下文。

## 可展示能力

- Agent 产品设计：输入、处理链路、输出、导出。
- Prompt/规则设计：标签体系、情绪判断、紧急度判断。
- 评测意识：可接人工 gold label 计算一致率。
- 业务落地：面向产品、运营、研发同步周报。

## 待接入真实 LLM 的位置

- `server.py/analyze_feedback`
- `server.py/aggregate`
- `server.py/weekly_report`

推荐接入方式：

- Dify Workflow：CSV 切分后逐条调用工作流，再做聚合。
- Coze Bot：用于交互式问答和运营周报生成。
- OpenAI API：用于结构化 JSON 输出和高频问题聚合。
- OpenClaw/自动化工具：用于自动拉取社区评论、定时生成报告。

## 广告文案 Demo 的 Ollama 接入

当前后端还提供广告文案生成接口：

```text
POST /api/generate-copy
```

它支持两种模式：

- `provider=rule`：规则兜底生成。
- `provider=ollama`：调用本机 Ollama 的 `http://127.0.0.1:11434/api/generate`。

如果没有安装或启动 Ollama，接口会自动返回 `fallback-rule`，前端不会崩溃。

推荐模型：

```powershell
ollama pull qwen2.5:7b
```
