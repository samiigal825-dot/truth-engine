# TruthEngine

A search-engine-based knowledge platform that fetches real web results without requiring any API key, using DuckDuckGo + Wikipedia as free backends, with optional Brave/Serper/Google keys for enhanced results.

## Run & Operate

- `pnpm --filter @workspace/truth-engine run dev` — run the frontend (port 24793, preview at `/`)
- `pnpm --filter @workspace/api-server run dev` — run the API server (port 8080, prefix `/api`)
- `pnpm run typecheck` — full typecheck across all packages
- `pnpm run build` — typecheck + build all packages

## Stack

- pnpm workspaces, Node.js 24, TypeScript 5.9
- Frontend: React 19 + Vite 7 (JSX components, no TSX)
- Backend: Express 5 + esbuild (CJS bundle, port 8080)
- Search: DuckDuckGo Instant Answer API + DuckDuckGo HTML scraping + Wikipedia REST API (all free)
- Auth: Firebase (optional) + localStorage Mock auth
- Charts: echarts-for-react (DashboardPanel)
- Icons: lucide-react

## Where things live

- `artifacts/truth-engine/src/` — React frontend
  - `components/ChatFeed.jsx` — main search UI, result rendering, input bar
  - `components/Sidebar.jsx` — session history, navigation
  - `components/SettingsModal.jsx` — API keys, search settings
  - `components/DashboardPanel.jsx` — usage analytics charts
  - `contexts/EngineContext.jsx` — search state, API calls, session management
  - `contexts/AuthContext.jsx` — Firebase + mock auth
  - `truthengine.css` — complete design system (dark/light, mobile-first)
- `artifacts/api-server/src/routes/search.ts` — search engine backend
  - `GET /api/search/quick` — fast search (DDG + Wikipedia)
  - `GET /api/search/deep` — deep multi-source research
  - `GET /api/scrape` — URL content extraction

## Architecture decisions

- **Search-first, not AI-first**: All answers come from real web scraping (DuckDuckGo HTML + Instant Answer API + Wikipedia). No AI model required.
- **Question-type detection**: Backend detects `definition`, `howto`, `comparison`, `news`, `historical`, `math`, `list`, `general` to shape the answer format.
- **Featured Answer = Google AI Overview equivalent**: DuckDuckGo Instant Answer + Wikipedia summary gives the same "authoritative summary at top" experience without any paid API.
- **Math shortcut client-side**: Simple math expressions are calculated instantly in the browser, no network call.
- **Focus filters add site: operators**: Academic → `arxiv.org`, Gov → `site:.gov`, Docs → `documentation official`.
- **Optional API key upgrade path**: Brave Search and Serper keys are passed from frontend settings to backend, used when present.

## Product

- Welcome screen with 4 topic suggestion cards
- Focus filters: All, Academic, Gov, News, Docs
- Engine selector: DDG + Wiki (free), Brave (optional key), Google Serper (optional key)
- Time filter: Anytime, Past Day/Week/Month/Year
- Featured Answer box (Google AI Overview style) with source attribution + confidence score
- Source cards with favicon, domain credibility badge (High/Good/Medium/Low), expandable snippet
- Timeline extraction for historical queries
- Deep Search mode: scrapes top 3 high-quality URLs + multiple sub-queries
- Copy-to-clipboard, Save/Bookmark, Follow-up question pills
- Session history with rename/delete
- Usage analytics dashboard (echarts)
- Dark/Light theme toggle
- Full mobile responsive layout

## User preferences

- Search-engine-based system, NOT AI-driven
- Must work 100% free without any API keys (DuckDuckGo + Wikipedia)
- Perfect mobile view
- Clean answer output — adapted to question type
- Google AI Overview style featured answer at top (first priority)
- Real deep search mode — actually scrapes URLs
- Optional API key support (Brave, Serper) for enhanced results
- Answer format must adapt to question type (how-to → steps, comparison → structured, etc.)

## Gotchas

- The API server port is 8080, but always access via proxy at `/api` (not directly)
- `artifacts/truth-engine` uses `.jsx` (not `.tsx`) for component files — this is intentional
- Never run `pnpm dev` at the workspace root; use workflows or `pnpm --filter`
- DuckDuckGo HTML scraping uses POST form to `html.duckduckgo.com/html/` — URLs come as `uddg=` encoded params
- The `chat-area` CSS class must wrap ChatFeed's output for proper flex layout (flex:1 needs flex parent)

## Pointers

- See the `pnpm-workspace` skill for workspace structure, TypeScript setup, and package details
