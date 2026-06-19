---
name: TruthEngine Search Architecture
description: Key decisions and gotchas for TruthEngine — a search-engine-based knowledge app (not AI-based)
---

## Core principle
TruthEngine is NOT AI-based. It uses DuckDuckGo Instant Answer API + Wikipedia + DuckDuckGo HTML scraping to return real web results. Never add AI model calls to the search pipeline without user permission.

## Free search providers (no API key needed)
- DuckDuckGo Instant Answer: `https://api.duckduckgo.com/?q={q}&format=json&no_html=1&skip_disambig=1`
- DuckDuckGo HTML: POST to `https://html.duckduckgo.com/html/` with `q=...` form body; URLs are encoded as `uddg=` param
- Wikipedia Search: `https://en.wikipedia.org/w/api.php?action=query&list=search&srsearch={q}&format=json`
- Wikipedia Summary: `https://en.wikipedia.org/api/rest_v1/page/summary/{title}`

## Optional paid providers (key in settings)
- Brave: user provides braveKey → passed as query param to `/api/search/quick`
- Serper (Google): user provides serperKey → same

## Backend routes
- `GET /api/search/quick` — fast search, parallel DDG + Wiki calls
- `GET /api/search/deep` — multi-query, scrapes top 3 URLs, pulls full Wikipedia article
- `GET /api/scrape` — scrapes any URL, strips scripts/styles/nav/header/footer

## Frontend conventions
- All component files use `.jsx` (not `.tsx`) — this is intentional, don't convert
- `EngineContext.jsx` owns all search state: sessions, history, dailyUsage, settings
- `ChatFeed.jsx` must return a `<div className="chat-area">` wrapper (not a fragment) — `chat-area` provides flex:1 + flex-direction:column for the layout
- ChatFeed accepts `sidebarOpen` and `setSidebarOpen` as props from App.tsx

## Question type detection (backend)
- math, definition, howto, comparison, news, historical, explanatory, list, general
- Each type shapes follow-up questions; ChatFeed renders howto as numbered steps

**Why:** The user explicitly said "ye koi ai se chalne wala system nhi hain balkay ye aik search engine base hai" — keep it that way.
