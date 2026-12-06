# Builder Suite

A collection of zero-backend, browser-based generators for the files you write over and over:

- **GitHub Workflow** — visually build a `.github/workflows/*.yml` file (triggers, jobs, matrix strategies, containers, services, `run`/`uses` steps, permissions, concurrency) and copy or download the YAML.
- **AWS SAM Template** — assemble a `template.yaml` for serverless deployments.
- **.gitignore** — generate a `.gitignore` from your stack instead of copy-pasting one.

Everything runs client-side: no accounts, no network calls, no data leaves your machine. Generated output can be copied to the clipboard or downloaded straight into your repo.

---

## Table of contents

- [Features](#features)
- [Tech stack](#tech-stack)
- [Prerequisites](#prerequisites)
- [Getting started](#getting-started)
- [Building from source](#building-from-source)
- [Project structure](#project-structure)
- [Deploying](#deploying)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

---

## Features

| Builder | Output | Highlights |
| --- | --- | --- |
| GitHub Workflow | `.yml` | `push` / `pull_request` / `workflow_dispatch` / `schedule` triggers, job `needs` graph, matrix strategy, service containers, reusable action autocomplete, copy + download |
| AWS SAM Template | `template.yaml` | Functions, events, layers and policies without memorising intrinsic functions |
| .gitignore | `.gitignore` | Stack-aware ignore rules |

- Live YAML preview tab alongside the visual editor
- Workflow templates ("Blank", "Node.js CI") to start from a working baseline
- Clipboard copy and file download for every generated artifact

---

## Tech stack

- **React 18** with hooks (`useState`, `useMemo`)
- **Vite** for dev server and bundling
- Plain CSS (`App.css`) — no CSS framework required

---

## Prerequisites

- **Node.js 18+** (LTS recommended) — check with `node -v`
- **npm 9+**, or an equivalent package manager (`pnpm` / `yarn` / `bun`)

---

## Getting started

```bash
# 1. Clone the repo
git clone https://github.com/<your-username>/builder-suite.git
cd builder-suite

# 2. Install dependencies
npm install

# 3. Start the dev server
npm run dev
```

Vite prints a local URL (by default <http://localhost:5173>). Open it in your browser and start generating.

---

## Building from source

### 1. Get the files

Clone or download the source, then confirm the entry points are present:

```text
index.html
package.json
vite.config.js
src/
  main.jsx
  App.jsx
  App.css
  utils.js
  components/
    GitHubWorkflowBuilder.jsx
    SamTemplateBuilder.jsx
    GitignoreBuilder.jsx
    SharedEditors.jsx
```

### 2. Install dependencies

```bash
npm install
# pnpm install
# yarn install
```

### 3. Run the production build

```bash
npm run build
```

Vite writes an optimised, minified bundle to `dist/`:

```text
dist/
  index.html
  assets/
    index-<hash>.js
    index-<hash>.css
```

### 4. Preview the built output locally

```bash
npm run preview
```

This serves `dist/` on <http://localhost:4173> so you can verify the production bundle before deploying.

### Build script reference

| Command | What it does |
| --- | --- |
| `npm run dev` | Dev server with HMR on `localhost:5173` |
| `npm run build` | Type-agnostic production bundle into `dist/` |
| `npm run preview` | Serves the built `dist/` folder locally |
| `npx vite build --base=/builder-suite/` | Build with a sub-path base (see GitHub Pages below) |


### Deploying the app itself

Because this is a static SPA, `dist/` can be hosted anywhere. For **GitHub Pages**:

1. Set the base path in `vite.config.js` if the site is served from a repository sub-path:

   ```js /vite.config.js
   // ... existing code ...

   export default defineConfig({
     base: "/builder-suite/",
     // ... rest of config ...
   });
   ```

2. Build and publish:

   ```bash
   npm run build
   npx gh-pages -d dist
   ```

   Or commit `dist/` from a `gh-pages` branch, or wire `npm run build` into a GitHub Actions workflow that deploys via `actions/deploy-pages@v4`.

---

## Project structure

```text
src/
├── main.jsx                       # React root + mount
├── App.jsx                        # Page switcher + left navigation
├── App.css                        # Shared styles
├── utils.js                       # uid(), indent() and other helpers
└── components/
    ├── GitHubWorkflowBuilder.jsx   # buildYaml() + workflow form UI
    ├── SamTemplateBuilder.jsx      # SAM template generator
    ├── GitignoreBuilder.jsx        # .gitignore generator
    └── SharedEditors.jsx           # KeyValueEditor, StringListEditor
```

The workflow YAML is produced by a pure `buildYaml(wf)` function in `GitHubWorkflowBuilder.jsx`, memoised with `useMemo` so the preview updates on every keystroke.

---

## Troubleshooting

| Symptom | Fix |
| --- | --- |
| `Failed to resolve import` / blank page | Dependencies missing or stale — delete `node_modules` and `package-lock.json`, then `npm install` again |
| Clipboard copy silently fails | Browsers only allow `navigator.clipboard.writeText` on a secure origin (`https://` or `localhost`) |
| Assets 404 when hosted from a sub-directory | Set `base` in `vite.config.js` to `/<repo-name>/` and rebuild |
| Downloaded `.yml` lands in the wrong folder | Move it to `.github/workflows/` in your repository — the app shows the expected path under the YAML tab |
| Port already in use | `npm run dev -- --port 3000` |

---

## Contributing

1. Fork the repository and create a branch: `git checkout -b feat/my-builder`
2. Make your change, keeping new builders self-contained under `src/components/`
3. Verify with `npm run build` — a clean production build is the current CI gate
4. Open a pull request describing the change and, where relevant, paste a sample of the generated output

Please match the existing style: functional components, hooks, no new runtime dependencies without discussion.

---

## License

Released under the MIT License. See [LICENSE](./LICENSE) for details.