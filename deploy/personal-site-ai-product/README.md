# AI 产品作品集接入个人网站说明

目标个人站：`https://jiang-kaizhe-portfolio.netlify.app/`

推荐接入方式：把本目录下的 `ai-product/` 整个文件夹放进个人网站项目的静态资源目录，让作品集通过 `/ai-product/` 访问，而不是替换个人站首页。

## 方案 A：个人站是 Vite / React / Vue / Next / Astro

1. 打开你的个人网站源码仓库。
2. 将 `deploy/personal-site-ai-product/ai-product/` 复制到个人站的 `public/ai-product/`。
3. 在个人站首页或项目列表增加入口链接：
   ```html
   <a href="/ai-product/">AI 产品实习作品集</a>
   ```
4. 提交并让 Netlify 重新部署。
5. 部署后访问：
   ```text
   https://jiang-kaizhe-portfolio.netlify.app/ai-product/
   ```

## 方案 B：个人站是纯静态 HTML

1. 将 `deploy/personal-site-ai-product/ai-product/` 复制到个人站根目录。
2. 确保最终结构为：
   ```text
   your-site/
     index.html
     ai-product/
       index.html
       styles.css
       agent-demo.html
       ad-eval-demo.html
       ...
   ```
3. 在个人站首页加入入口链接：
   ```html
   <a href="./ai-product/">AI 产品实习作品集</a>
   ```

## 不建议的方式

不要直接把 `portfolio/site` 作为 Netlify 的 publish 目录部署到现有个人站，否则会把你的个人网站首页替换成 AI 产品作品集首页。

## 公网可用范围

公网可直接使用：

- 作品集首页
- 玩家反馈 Agent 静态看板
- 广告文案 Prompt 评测看板
- AI 产品分析 Case Study
- 机会优先级表和 5 个机会详情页
- CSV 样例和静态导出文件下载

公网完整工作台：

- `/ai-product/workbench/` 可以作为完整 Agent 工作台入口。
- CSV 上传、规则 Agent 分析、周报生成和 CSV 导出已迁移为 Netlify Functions。
- 需要把 `deploy/personal-site-ai-product/netlify/functions/` 合并到个人网站项目的 `netlify/functions/`。
- 如果个人网站已有 `netlify.toml`，确认包含：
  ```toml
  [functions]
    directory = "netlify/functions"
  ```

仍需要本地或独立后端：

- Ollama / 本地大模型生成，因为公网 Netlify Function 不能访问访问者电脑上的本机模型服务。
