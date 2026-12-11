# Vault Position 03 (ERP) — Project Management ERP Dashboard & Tooling Plan

## 1. Visual & Architectural Direction
- **Mode Palette & Styling (`03 ERP`)**:
  - Adopt the deep charcoal-navy Project Management ERP aesthetic from the reference design: `#10121a` canvas background, `#141722` panel surfaces, `#1f2433` 1px hairline grid dividers, and high-contrast status accents: Lime Green (`#66d243`), Cyan-Teal (`#2cc6d6`), Sky Blue (`#1d9bf0`), Magenta-Pink (`#d9468f`), Warm Amber (`#f59e0b`), Coral Red (`#ef4444`), and Slate Gray (`#7c8594`).
  - **Zero Chrome Rule**: Render **only** the pure ERP workspace across all 8 right-knob views in `03 ERP` — no top app header, no page title bar, no visual sidebar menu, no navigation tabs, and no bottom hardware legend bar when viewing `erp-*` tools.

## 2. Blending & Wiring Existing Vault Modules (No Duplicate State)
- Extend `computeErpDashboardMetrics()` in `/src/signatures/vaultWorkspaceStore.ts` so all existing financial metrics (`crossProfitMarginPct`, `operatingRatioPct`, `netProfitMarginPct`, `totalBankBalanceUsd`, `workingCapitalUsd`, `monthlySales`, `monthlyLiquidity`, `incomeExpenses`) remain intact while computing live Project Management ERP telemetry from existing store data (`erpProjects`, `erpFinancials`, plus cross-module counts/hooks for `vault-contract` and `crmContacts`):
  1. **Health Summary (`healthSummary`)**:
     - `Time`: e.g. `14% ahead of schedule.` (reacts live as project progress advances or blockers occur)
     - `Tasks`: e.g. `12 tasks to be completed.` (remaining + in-progress tasks across ERP projects & CRM follow-ups)
     - `Workload`: e.g. `0 tasks overdue.` (or active blocked/overdue count if any project is `Blocked`)
     - `Progress`: e.g. `14% complete.` (weighted portfolio completion across the 6 general project phases)
     - `Cost`: e.g. `42% under budget.` (live variance between actual spend, planned spend, and approved budget)
  2. **Tasks Breakdown (`taskBreakdown`)**:
     - Segmented donut ring with `Not Started (10)` (`#7c8594`), `Complete (6)` (`#66d243`), and `In Progress (2)` (`#2cc6d6`), dynamically reactive to `advanceErpProjectProgress()`, `cycleErpProjectPhase()`, and project additions in Settings.
  3. **General Project Phases (`phaseProgress`)**:
     - Six general project management lifecycle bars:
       - `Contracts` (`100%`, `#66d243` lime green — wired to Vault Contracts & baseline completion)
       - `Design` (`80%`, `#66d243` lime green)
       - `Procurement` (`19%`, `#d9468f` magenta-pink)
       - `Execution` (`0%` baseline, advances with active project progress)
       - `QA Review` (`0%` baseline, advances with project completion)
       - `Project Closeout` (`0%` baseline, advances when projects reach `Done`)
  4. **Time Schedule Variance (`timeVariance`)**:
     - Diverging horizontal bar chart centered on `0` (`100 · 75 · 50 · 25 · 0 · 25 · 50 · 75 · 100`) with `Ahead` (`#1d9bf0`), `Behind` (`#f59e0b`), and `On Time` (`#66d243`) legend and three rows:
       - `Planned Completion` (`0%`)
       - `Actual Completion` (`14%`)
       - `Ahead` / `Behind` (`14%`)
  5. **Cost Telemetry (`costComparison`)**:
     - Grouped 3-column vertical bar chart (`Actual` `#66d243`, `Planned` `#2cc6d6`, `Budget` `#1d9bf0`) against the `$0 · 1.5K · 3K · 4.5K · 6K` axis (and full portfolio USD equivalents), wired live to `erpProjects` & `erpFinancials`.
  6. **Team Workload (`teamWorkload`)**:
     - Stacked horizontal bar chart (`Completed` `#66d243`, `Remaining` `#2cc6d6`, `Overdue` `#ef4444`) across axis `0 · 2 · 4 · 6 · 8` for team assignees (`Mike`, `Jennifer`, `Brandon`, `Sam`, `George`) mapped to ERP project owners and CRM collaborators.

## 3. Right-Knob 8-Tool ERP Lineup (`03 ERP` in `/src/tv/tvState.ts` & `/src/components/AgentStudioDisplay.tsx`)
All 8 existing right-knob tool IDs are preserved and enhanced with the unified Project Management ERP styling and cross-module data wiring:
- **Position 01 (`erp-dashboard` — Project & ERP Health)**:
  - Flush 3×2 6-panel dashboard (`Health`, `Tasks`, `Progress`, `Time`, `Cost`, `Workload`) matching the attached screenshot layout, with Dimmer A highlighting any of the 6 panels/phases and Dimmer B cycling the fiscal/schedule scenario (`Base`, `Growth +12%`, `Stress -10%`).
- **Position 02 (`erp-sales` — Revenue & Progress Velocity)**:
  - Blends the 6 General Project Phases (`Contracts`, `Design`, `Procurement`, `Execution`, `QA Review`, `Project Closeout`) with the monthly Actual vs Planned vs Prior revenue trajectory.
- **Position 03 (`erp-liquidity` — Time Variance & Cash Flow)**:
  - Blends the diverging `Time` schedule completion chart (`Planned`, `Actual`, `Ahead/Behind`) with monthly Cash In / Cash Out & Working Capital liquidity.
- **Position 04 (`erp-income` — Cost Breakdown & Ledger)**:
  - Blends the 3-bar `Cost` comparison (`Actual`, `Planned`, `Budget`) with the FYID vs Previous Year account classes ledger.
- **Position 05 (`erp-projects` — Tasks & Active Portfolio)**:
  - Combines the `Tasks` donut breakdown (`Not Started`, `Complete`, `In Progress`) with the interactive ERP project cards (`Progress +10%`, `Cycle Phase`).
- **Position 06 (`erp-budget` — Team Workload & Vendor POs)**:
  - Combines the `Workload` stacked assignee chart (`Completed`, `Remaining`, `Overdue`) with project budget burn and vendor PO allocations (prepared for CRM & Contract cross-wiring).
- **Position 07 (`erp-risks` — Risks, Blockers & Contract Gates)**:
  - Displays `Health` status diagnostics, delivery gates, blocker resolution, and linked Vault Contract / milestone readiness.
- **Position 08 (`erp-velocity` — Crypt Audit & ERP Seal)**:
  - Full project & financial health recap with one-press SHA-256 Crypt sealing and JSON export.

## 4. Verification
- Update and run unit tests in `/src/signatures/vaultWorkspaceStore.test.ts` and `/src/tv/tvState.test.ts` to verify the new Project Management ERP metrics (`healthSummary`, `taskBreakdown`, `phaseProgress`, `timeVariance`, `costComparison`, `teamWorkload`) and all existing ERP assertions.
- Run `compile_applet` and `lint_applet` to confirm a clean build.
