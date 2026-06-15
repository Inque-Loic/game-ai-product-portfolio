# 项目一：游戏玩家反馈分析 Agent

## 项目定位

面向游戏产品/运营团队的 AI 辅助工具：输入玩家评论、社区帖子、问卷反馈，输出问题分类、情绪倾向、代表性原文、优先级和运营/产品建议。

## 为什么适合米哈游 AI 产品实习

- 对应“AI 在实际业务中的落地”。
- 对应“结合数据与用户反馈持续优化”。
- 对应“跨产品、算法、数据、运营协作”。
- 强化游戏用户理解。

## 目标用户

- 游戏运营：需要快速了解玩家集中反馈。
- 产品策划：需要判断功能、活动、剧情、角色、付费点的玩家反应。
- 社区/客服团队：需要识别高频问题和潜在舆情。

## 核心功能

1. 批量导入评论文本
2. 自动分类
   - 剧情/角色
   - 玩法/战斗
   - 抽卡/付费
   - 活动/福利
   - 性能/Bug
   - 新手体验
   - 社区情绪
3. 情绪判断
   - 正向
   - 中性
   - 负向
   - 强烈负向/舆情风险
4. 提取关键问题
5. 输出行动建议
6. 生成周报摘要

## 最小可用版本

- 数据：200 条游戏评论。
- 工具：Dify/Coze 或 Python + Streamlit。
- 输出：CSV/表格 + 页面展示。
- 展示：一页 Demo 截图 + 一份 case study。

## 当前落地版本

已实现一个本地可运行 Agent 产品，位于：

- `projects/player-feedback-agent/app/server.py`
- `projects/player-feedback-agent/app/static/`

能力范围：

- 样例数据加载。
- CSV 上传分析。
- 反馈分类、情绪判断、紧急度判断。
- 关键证据提取和建议动作生成。
- 高频问题聚合。
- 产品/运营周报生成。
- 分析结果 CSV 导出。

运行方式：

```powershell
python projects/player-feedback-agent/app/server.py
```

访问：

```text
http://127.0.0.1:8765
```

当前版本采用本地规则 Agent 跑通产品闭环；后续可将分析节点替换为 Dify Workflow、Coze Bot、OpenAI API 或 OpenClaw 自动化工作流。

## 评测标准

| 维度 | 评分标准 |
| --- | --- |
| 分类准确性 | AI 分类是否与人工标注一致 |
| 情绪判断 | 是否正确识别正负向和强烈情绪 |
| 问题提炼 | 是否能合并相似问题，避免碎片化 |
| 建议可执行性 | 建议是否具体到产品/运营动作 |
| 稳定性 | 相似输入是否输出一致结果 |

## 简历表达

可写为：

> 设计并实现游戏玩家反馈分析 Agent，基于 200+ 条玩家评论构建分类与情绪分析流程，覆盖剧情角色、玩法战斗、抽卡付费、活动福利、Bug 性能等标签；制定人工评测 Rubric，对 Prompt 进行多轮迭代，输出高频问题、舆情风险和运营建议，沉淀周报模板与产品优化建议。

## 需要产出的文件

- `data/player_feedback_sample.csv`
- `projects/player-feedback-agent/prompt.md`
- `projects/player-feedback-agent/evaluation.md`
- `projects/player-feedback-agent/demo-plan.md`
- `portfolio/case-studies/player-feedback-agent.md`
