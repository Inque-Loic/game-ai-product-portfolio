# Netlify 路径检查

部署完成后依次检查这些地址：

- `https://jiang-kaizhe-portfolio.netlify.app/ai-product/`
- `https://jiang-kaizhe-portfolio.netlify.app/ai-product/agent-demo.html`
- `https://jiang-kaizhe-portfolio.netlify.app/ai-product/workbench/`
- `https://jiang-kaizhe-portfolio.netlify.app/ai-product/ad-eval-demo.html`
- `https://jiang-kaizhe-portfolio.netlify.app/ai-product/ai-analysis.html`
- `https://jiang-kaizhe-portfolio.netlify.app/ai-product/opportunities.html`
- `https://jiang-kaizhe-portfolio.netlify.app/ai-product/agent-workbench-guide.html`

如果 `/ai-product/` 404，通常是 `ai-product` 文件夹没有放进个人站的发布目录。对 Vite/React/Next/Astro 项目，优先放进 `public/ai-product/`。
