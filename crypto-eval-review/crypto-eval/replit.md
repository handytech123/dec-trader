# CryptoScore - Cryptocurrency Project Evaluation Platform

## Overview
CryptoScore is a comprehensive cryptocurrency project evaluation platform providing quantitative scoring and risk assessment using real-time market data. It evaluates projects across six key categories: Technology & Innovation, Team & Transparency, Traction & Ecosystem, Tokenomics, On-Chain Metrics, and Risk & Compliance. The platform generates detailed score breakdowns with visual representations and narrative summaries from five major data sources. It also includes specialized hidden gem discovery aligned with CoinMarketCap categories like DeFi, AI, RWA, GameFi, Layer 2, Metaverse, DePIN, Memecoins, Privacy, and Oracles. CryptoScore aims to offer highly accurate and objective scoring recommendations for crypto project evaluations by combining market fundamentals, real-time trading metrics, social sentiment, advanced market analytics, and macroeconomic indicators.

## Recent Changes
- **March 21, 2026**: Slice 10 - Autonomous Liquidity Snapshot Scheduler
  - Created src/liquidity/liquidityRuntimeStatus.ts — in-memory runtime status (schedulerRunning, lastSnapshotAt, lastSuccessfulCycleScanAt, trackedPools, totalSnapshotsRecorded)
  - Created src/liquidity/runSnapshotCollection.ts — single shared collection runner with overlap lock
  - Created src/liquidity/scheduler.ts — hourly scheduler (60min interval, no immediate startup run)
  - Wired startLiquidityScheduler() into server/index.ts after boot
  - New endpoint: GET /api/liquidity/runtime-status returns live scheduler and collection status
  - Collection reads tracked pools from liquidityHistory.json, calls inspectLiquidityPool per symbol, validates + appends via logLiquiditySnapshot
  - App is now autonomous — data keeps accumulating without manual scans
- **March 1, 2026**: Slice DATA-1 - Persist Raw Market Snapshots (Replit DB)
  - Created server/persistence/marketSnapshots.ts with append-only market tape storage
  - Snapshots written per-coin (max 5000) and per-day (max 5000) with defensive array handling
  - Hooked into runCryptoProjectsSync: every sync writes price/volume/rank snapshots for all tickers
  - New endpoint: GET /api/snapshots/coin/:coinId?limit=500 returns historical snapshots for a coin
  - New endpoint: GET /api/snapshots/day/:day?limit=1000 returns all snapshots for a given day
  - Non-blocking: snapshot write failures are logged but don't break sync
- **February 28, 2026**: Slice BE-1.2 - Direct Sync Invocation (production fix)
  - Extracted sync logic into exported runCryptoProjectsSync() function
  - Auto-sync calls function directly instead of self-fetching via HTTP
  - Eliminates Autoscale loopback stall / timeout issues
- **February 28, 2026**: Slice BE-1 - Durable Persistence + Snapshot Logging (Autoscale-safe)
  - Created server/persistence/replitDb.ts wrapping @replit/database with dbGet/dbSet/dbDel
  - Created server/persistence/stateStore.ts for persisted state (crypto_eval:state:v1 key)
  - Created server/persistence/snapshots.ts for eval snapshot logging (capped at 2000/day)
  - Created server/durableStorage.ts for hydrate (initializeDurableStorage) + persist (persistDurableStorage)
  - Added exportState/importState methods to MemStorage in server/storage.ts
  - Persistence timer writes state to Replit DB every 60 seconds
  - State survives restarts/redeploys via Replit key-value database
  - New endpoint: GET /api/eval/collector-proof returns nowIso, stateUpdatedAtIso, todaySnapshotCount
- **February 28, 2026**: Slice P1 - Single Source of Truth for Auto-Sync Status
  - Created server/autoSyncStatus.ts with authoritative status object
  - Converted one-time startup sync to periodic auto-sync (every 30 minutes)
  - New endpoint: GET /api/sync/status returns enabled, intervalMinutes, lastRunAt, nextRunAt, lastError, running
  - Added GET /health endpoint for external monitoring (returns status/service/time)
- **January 16, 2026**: Slice RV-1 - Runtime Data Validation Checklist
  - Created runtimeValidator.ts with 5 validation rules
  - Validates: required fields, numeric ranges, time regression, staleness, liquidity jumps
  - Integrated into appendLiquiditySnapshot - rejects bad data before recording
  - Logs warnings for rejected snapshots, continues normal operation
- **January 16, 2026**: Slice ST-1 - Data Source Trust & Reliability Framework
  - Created docs/SOURCE_TRUST.md with formal source trust model
  - Tier 1 (On-Chain), Tier 2 (Indexers), Tier 3 (Aggregators) classifications
  - Metric sensitivity classifications (High/Moderate/Low)
  - Minimum source-quality guardrail rules
- **January 16, 2026**: Slice 7B - Liquidity Timeline Visualization (Sparklines)
  - Added SVG sparklines to watchlist showing sellability trend over last 20 snapshots
  - Green/yellow/red colors based on current state
  - Pattern recognition for refill/drain cycles at a glance
- **January 16, 2026**: Slice 8 - Cycle Maturity Indicator
  - Maturity field added to watchlist: NONE (0 cycles), EARLY (1), FORMING (2-3), ESTABLISHED (4+)
  - Color-coded badges with emoji indicators and tooltips
  - Helps distinguish noise from proven patterns
- **January 16, 2026**: Slice 7 - Liquidity Timeline (Per-Token History)
  - New `/liquidity/:key` page showing historical sellability over time
  - API endpoint GET `/api/liquidity/timeline/:key` returns state history
  - Clickable token links from watchlist to timeline view
  - Shows state transitions with timestamps and liquidity values
- **January 16, 2026**: Slice 6 - Liquidity Watchlist GUI (Read-Only)
  - New `/liquidity` page showing all tracked liquidity pools
  - API endpoint GET `/api/liquidity/watchlist` aggregates history, cycle metrics, dry-run state
  - Table displays: Token, Chain, DEX, State, Sellability, Impact%, Liquidity, Cycles, Avg Refill, Dry-Run, Last Seen
  - Uses official cycle metrics from cycle engine for accurate counts
  - Read-only visibility - no trading, no scoring changes
- **January 16, 2026**: Completed Liquidity Cycle Engine isolation (5 fixes)
  - Changed liquidity keying from symbol to pool-based keys (chain:dex:pairAddress)
  - Removed inspectLiquidityPool from one-touch-gems route for strict isolation
  - Created centralized liquidityStates.ts with SELLABLE/TRANSITION/ILLIQUID thresholds
  - Added 30-minute scan-noise guards to prevent false state cycles from restart noise
  - Implemented automatic dry-run cleanup for expired windows (>48h)
  - Improved migration logic with proper timestamp initialization
- **November 12, 2025**: Fixed iOS Safari connection freeze issue
  - Added automatic iOS Safari detection in client/src/utils/iosHMRFix.ts
  - Disables problematic Vite HMR WebSocket for iOS devices
  - Prevents "checking connection" freeze on iPhone/iPad
  - Created iOS_TESTING.md documentation for iOS users
- **October 20, 2025**: Added One-Touch 10x Gems feature for curated discovery
  - New endpoint `/api/one-touch-gems` with custom pickScore algorithm
  - Card-based UI showing high-potential small/mid-cap opportunities ($10M-$500M)
  - Filters: min volume $100k, rank 50-3000, min liquidity score 3, min total score 40
  - pickScore weights: fundamentals (40%), tokenomics (35%), technology (25%), risk reward (15%)
- **September 3, 2025**: Removed all predictive analytics features to reduce complexity and costs
  - Eliminated predictive price movement analysis
  - Removed sentiment prediction components  
  - Deleted technical risk prediction features
  - Removed market regime analysis
  - Simplified UI by removing predictive analytics displays and navigation
- Comprehensive testing of all core app functions confirmed working - frontend, evaluation forms, scoring engine, risk system, and API endpoints
- Synchronized category options between hidden gems Quick Strategies and Custom Scan sections (expanded from 10 to 15 categories)

## User Preferences
Preferred communication style: Simple, everyday language.

## System Architecture
### UI/UX Decisions
The frontend uses React 18 with TypeScript, Wouter for routing, and Shadcn/UI components built on Radix UI primitives with Tailwind CSS for styling. It follows a component-based architecture with reusable UI components and a focus on three core views: evaluation form, methodology overview, and results display. Charts are handled by Recharts for data visualization.

### Technical Implementations
The backend is built with Node.js and Express.js using TypeScript, implementing a RESTful API with JSON responses. Zod schemas are used for validation. Data storage currently uses in-memory Map structures for development, with Drizzle ORM configured for PostgreSQL and Drizzle Kit for migrations, targeting Neon Database. Authentication is prepared with a basic user schema for future implementation. The system incorporates a weighted scoring algorithm and graceful degradation for data source interruptions. An AI Analysis Framework is in place for evaluating project scores and methodology validation through structured prompt templates and quality validation checklists.

### Feature Specifications
Key features include:
- Enhanced Framework v4.0 with Advanced Intelligence Systems (100% calculation success, institutional-grade analysis).
- Advanced Risk Intelligence: Dynamic correlation analysis, regulatory intelligence, portfolio-level risk management.
- Enhanced Market Intelligence: Liquidity depth modeling, institutional adoption tracking, market structure analysis.
- Fixed critical 0% accuracy issues in Speculative Traction and Market Quality categories (v3.0 base).
- Risk hard caps system with automatic protection against dangerous projects.
- Enhanced tokenomics analysis with FDV/MC ratio calculations and unlock pressure modeling.
- Sector-normalized technology scoring with category-specific requirements.
- Portfolio optimization with diversification scoring and risk contribution analysis.
- Real-time data integration from multiple sources for comprehensive analysis.
- Hidden gem discovery aligned with CoinMarketCap categories.
- One-Touch 10x Gems: Curated small/mid-cap discovery with custom pickScore algorithm for tradable opportunities.
- Real-world applications analysis providing detailed summaries of practical use cases.
- Working backtesting validation framework confirming accuracy improvements.
- Comprehensive scoring engine with institutional-grade analysis quality.

### System Design Choices
The system uses an interface-based storage abstraction (`IStorage`) for easy switching between storage implementations. The architecture emphasizes clean separation of concerns. Real-world analysis is optimized to be weighted at 10% of the overall score to manage API request costs. The evaluation framework includes a rebalanced 100-point system with 8 categories, 20% weight for Real-World Utility, separated Fundamental vs Speculative Traction, usage-focused Tokenomics, and a Hype Discount Factor.

## External Dependencies
- **UI Components**: Radix UI
- **Styling**: Tailwind CSS
- **Charts**: Recharts
- **Date Handling**: date-fns
- **Build Tool**: Vite, ESBuild
- **Development Tool**: TSX
- **Data Sources**:
    - CoinPaprika API: Market data, project info, GitHub stats.
    - DEXScreener API: Real-time DEX trading data, liquidity metrics.
    - CryptoPanic API: News sentiment analysis, market sentiment.
    - CoinMarketCap API: Market data, rankings, trading pairs.
    - CoinStats: Primary analytics source for liquidity scoring, market maturity, etc.
    - YouTube: Social sentiment analysis.
    - FRED API: Macroeconomic indicators (M2 money supply).
    - CoinGecko API: Market data.
    - GitHub API: Development metrics.