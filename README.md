# Game AI Product Portfolio

An AI product portfolio for game operations and growth scenarios. The project includes an interactive player feedback analysis Agent, an ad-copy Prompt evaluation demo, and AI product opportunity research for game business workflows.

## Live Modules

- `portfolio/site/` - static portfolio website
- `portfolio/site/workbench/` - public player feedback Agent workbench
- `netlify/functions/feedback-agent.ts` - Netlify Functions API for the workbench
- `projects/player-feedback-agent/` - PRD, prompt, evaluation notes, and local backend prototype
- `projects/ad-copy-prompt-eval/` - Prompt versions, rubric, score table, and demo data
- `projects/ai-product-analysis/` - AI product research and opportunity prioritization

## Features

- Load sample game-player feedback.
- Upload CSV feedback data.
- Classify feedback into product categories.
- Detect sentiment and urgency.
- Aggregate high-priority issues.
- Generate a weekly operations report.
- Export analysis results as CSV.
- Compare Prompt versions for game ad-copy generation.

## Run The Static Portfolio

```bash
python -m http.server 4301 --directory portfolio/site
```

Open:

```text
http://127.0.0.1:4301/
```

## Run The Local Python Agent

```bash
cd projects/player-feedback-agent/app
python server.py
```

Open:

```text
http://127.0.0.1:8765/
```

## Deploy On Netlify

This repository includes `netlify.toml`.

```toml
[build]
  publish = "portfolio/site"

[functions]
  directory = "netlify/functions"
```

After deployment, the public workbench is available at:

```text
/workbench/
```

The workbench calls these API routes:

- `/api/sample`
- `/api/analyze`
- `/api/analyze-csv`
- `/api/export-csv`

## Data Disclaimer

All player feedback data in this repository is synthetic sample data created for product prototyping and portfolio demonstration. It does not contain real user data or private player information.

## License

MIT

