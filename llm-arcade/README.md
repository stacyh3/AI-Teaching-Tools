# LLM Arcade

An interactive, educational AI simulator designed for kiosk setups. Teaches how large language models work through 8 hands-on modules — no real LLM backend required, everything is simulated client-side.

## Architecture

### Tech Stack

| Layer | Technology |
|-------|-----------|
| Framework | React 19 + TypeScript |
| Build | Vite 8 |
| Styling | Tailwind CSS v4 (via `@tailwindcss/vite` plugin) |
| Animation | Framer Motion |
| State | Zustand |
| Routing | React Router DOM v7 |
| Canvas | HTML5 Canvas API (background, embeddings) |
| SVG | Inline SVG (attention visualizer) |

### Project Structure

```
src/
├── main.tsx                  # Entry point, BrowserRouter wrapper
├── App.tsx                   # Route definitions + 60s idle timeout
├── index.css                 # Tailwind config + custom theme tokens
├── store/
│   └── useStore.ts           # Zustand store (difficulty level)
├── components/
│   ├── MatrixRain.tsx        # Animated floating-nodes background (Canvas)
│   ├── HomeScreen.tsx        # Hub screen with module grid
│   ├── DifficultySelector.tsx# 3 difficulty pills (Curious / Technical / Deep Dive)
│   ├── ModuleCard.tsx        # Clickable card per module
│   └── ModuleLayout.tsx      # Shared header/back-button wrapper
└── modules/
    ├── TokenizerPlayground.tsx  # BPE tokenization simulation
    ├── EmbeddingExplorer.tsx    # 3D word embedding visualization
    ├── AttentionVisualizer.tsx  # Self-attention pattern SVG
    ├── NextTokenGame.tsx        # Guess-the-next-token game
    ├── ContextWindow.tsx        # Context limit visualization
    ├── TemperatureLab.tsx       # Temperature & sampling controls
    ├── HallucinationRoom.tsx    # Spot-the-hallucination game
    └── ApiToolLab.tsx           # Tool-use / MCP flow animation
```

### Key Design Decisions

- **No backend** — all LLM behavior is simulated with pre-built data and client-side math (softmax, tokenization, embedding distances). This keeps the kiosk fully offline-capable.
- **Difficulty system** — a global Zustand store exposes `byDifficulty()` which returns different content for Curious / Technical / Deep Dive audiences. Every module adapts its explanations and controls.
- **Kiosk idle timeout** — after 60 seconds of inactivity on any module, the app navigates back to the home screen.
- **Dark science-museum theme** — warm dark palette (`#1a1d2e` background) with blue accent (`#6380f5`), defined via CSS custom properties in a Tailwind `@theme` block.

## Getting Started

### Prerequisites

- Node.js 18+ and npm

### Install & Run

```bash
npm install
npm run dev
```

The app starts at `http://localhost:5173/`.

### Other Commands

```bash
npm run build      # Type-check + production build → dist/
npm run preview    # Preview the production build locally
npm run lint       # Run ESLint
```

## Deploy to Azure Web App

The app builds to a static `dist/` folder, so it can be hosted on **Azure Static Web Apps** or a standard **Azure App Service (Web App)** serving static files.

### Option A: Azure Static Web Apps (recommended for static sites)

1. **Install the Azure CLI** (if not already):
   ```bash
   winget install Microsoft.AzureCLI
   ```

2. **Build the app**:
   ```bash
   npm run build
   ```

3. **Install the SWA CLI**:
   ```bash
   npm install -g @azure/static-web-apps-cli
   ```

4. **Deploy**:
   ```bash
   swa login
   swa deploy ./dist --env production
   ```

   Or connect your GitHub repo for CI/CD — Azure Static Web Apps will auto-detect Vite and configure the build pipeline.

### Option B: Azure App Service

1. **Build the app**:
   ```bash
   npm run build
   ```

2. **Create the Web App** (via Azure CLI):
   ```bash
   az login
   az group create --name llm-arcade-rg --location eastus
   az appservice plan create --name llm-arcade-plan --resource-group llm-arcade-rg --sku F1 --is-linux
   az webapp create --name llm-arcade --resource-group llm-arcade-rg --plan llm-arcade-plan --runtime "NODE:20-lts"
   ```

3. **Configure for static serving** — add a `startup` command so Node serves the static files. Create a minimal `server.js` at the project root (or use the built-in static file serving):
   ```bash
   az webapp config set --resource-group llm-arcade-rg --name llm-arcade --startup-file "npx serve dist -s -l 8080"
   ```

4. **Deploy the build output**:
   ```bash
   cd dist
   zip -r ../dist.zip .
   cd ..
   az webapp deploy --resource-group llm-arcade-rg --name llm-arcade --src-path dist.zip --type zip
   ```

### SPA Routing

Since the app uses client-side routing (React Router), configure a fallback so all paths serve `index.html`:

- **Static Web Apps**: handled automatically.
- **App Service with `serve`**: the `-s` flag enables SPA fallback.
- **Custom server / reverse proxy**: add a rewrite rule for `/*` → `/index.html`.

## License

Private project — not published.
