# GitHub 开源上传计划

## 可行性结论

当前项目可以作为 GitHub 开源项目上传，但不建议直接以“投递包”形态公开。更适合包装成一个通用的 AI 产品作品集与 Agent Demo 项目。

推荐仓库名：

- `game-ai-product-portfolio`
- `ai-product-agent-demo`
- `player-feedback-agent-portfolio`

## 当前状态

- 已是 Git 仓库。
- 当前没有任何提交。
- 当前没有 GitHub remote。
- 未发现明显 API key、密码、token。
- 主要风险是投递语境较强，包括“米哈游、面试、简历、投递包”等表述。
- 公网页面和本地 Agent Demo 已能静态运行。

## 开源前必须处理

1. 增加根目录 `README.md`，说明项目是什么、能运行什么、如何预览。
2. 选择 License。若希望别人可学习和复用，建议 MIT；若只展示作品、不希望复用，可先不加 License。
3. 将仓库描述从“投递包”调整为“AI 产品作品集 / 游戏玩家反馈 Agent Demo”。
4. 保留示范数据，但明确所有数据为模拟数据，不包含真实玩家隐私。
5. 如公开给招聘方和技术社区，建议弱化或移除 `resume/` 和部分面试稿，避免仓库看起来像私人求职资料。

## 建议公开范围

建议保留：

- `portfolio/site/`
- `projects/player-feedback-agent/`
- `projects/ad-copy-prompt-eval/`
- `projects/ai-product-analysis/`
- `data/`
- `docs/05-投递包说明.md` 可改名为项目说明后保留

建议谨慎公开或移除：

- `resume/`
- `docs/00-总控计划.md`
- `docs/02-多线程执行看板.md`
- `docs/03-面试讲述稿.md`
- `docs/04-子线程任务总控.md`

原因：这些文件更像个人求职准备过程，不是开源项目本体。

## 推荐上传流程

1. 创建公开仓库，例如 `game-ai-product-portfolio`。
2. 本地新建开源整理分支：
   ```bash
   git switch -c codex/open-source-ready
   ```
3. 增加或完善：
   ```text
   README.md
   .gitignore
   LICENSE
   ```
4. 清理私人求职过程文件，或移动到不公开分支。
5. 本地运行验证：
   ```bash
   python -m http.server 4301 --directory portfolio/site
   ```
   访问：
   ```text
   http://127.0.0.1:4301/
   ```
6. 验证 Agent 后端：
   ```bash
   cd projects/player-feedback-agent/app
   python server.py
   ```
   访问：
   ```text
   http://127.0.0.1:8765/
   ```
7. 首次提交：
   ```bash
   git add .
   git commit -m "Initial open-source AI product portfolio"
   ```
8. 关联 GitHub 远程：
   ```bash
   git remote add origin https://github.com/<your-name>/<repo-name>.git
   ```
9. 推送：
   ```bash
   git push -u origin codex/open-source-ready
   ```
10. 在 GitHub 上检查 README、页面路径、CSV 文件预览是否正常。

## 推荐 GitHub 仓库简介

> AI product portfolio and local Agent demo for game player feedback analysis, ad-copy prompt evaluation, and AI product opportunity research.

## 推荐 README 结构

1. Project Overview
2. Demo Pages
3. Features
4. Repository Structure
5. Local Run
6. Deployment
7. Data Disclaimer
8. License

