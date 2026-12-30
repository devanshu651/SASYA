# SASYA frontend

Team Lazarus · AIHACK27122 · PRPCEM Hackathon 2027 · PS-08 · Software + Hardware

SASYA is a multi-crop agricultural intelligence platform. The current v1 API example covers one lot (LOT-001) and one device (ESP-01). The internal design system supports future multi-warehouse and multi-device interfaces. The public root presents the Phase 2B.1 interactive warehouse hero. Account access and device control are planned work.

Developer B owns the frontend, browser integration, mock adapter and tests, plus future firmware and hardware integration. Developer A owns the API, database, validation, risk assessments, financial calculations and shared contracts.

## Run locally on Windows

Use the Node 22.24.0 version recorded in `.nvmrc` and npm. The shared plan requires Node 22.12+ within the 22.x line. The locked lint toolchain requires at least 22.18.0. From the SASYA root in Command Prompt, run the following on a fresh checkout.

```cmd
cd frontend
node --version
npm ci
copy .env.example .env.local
npm run dev
```

On this workstation Node 24 is the system default. For the temporary Node 22 runtime used during setup, prefix the current Command Prompt session's PATH before these commands.

```cmd
set "PATH=%TEMP%\sasya-foundation-node22\node-v22.24.0-win-x64;%PATH%"
```

The server binds to [127.0.0.1 on port 5173](http://127.0.0.1:5173) and fails if the port is occupied. The root opens the smart-storage explorer. At /dev/verification, expect **Frontend environment ready**, **API mode: Mock**, and a fixed simulated reading of 28.5 °C, 75% humidity, fan on and INSPECT.

## Phase 2B.1 warehouse explorer

Open [the landing page](http://127.0.0.1:5173/). Explore in 3D raises the cutaway roof. Drag or focus the model and use the arrow keys to orbit. The reset button returns to the initial camera and roof opening. Numbered hotspots and the system index open the same component descriptions. Platform stays on the hero, How it Works explains the controls, Technology selects the controller. Get Started opens /signup and Sign In opens /login.

The HTML headline, navigation and component index render independently of WebGL. The Three.js renderer loads on demand through React Three Fiber. The model uses original, deterministic geometry, local procedural surface maps and an orthographic Drei camera. Roof, structure, stock, mechanical services, fan rotor and pallet truck are separate scene groups. Replace individual assemblies in `src/features/landing/warehouse/model.ts` to introduce future GLBs. Component labels and their 3D anchor coordinates live in `src/features/landing/data.ts`.

The renderer batches repeated shapes by material, reuses geometries and limits shadow updates to roof movement. The model requests frames at up to 30 Hz while visible. Reduced motion uses demand rendering without continuous fan motion. GSAP ScrollTrigger drives a short native-scroll sequence. The static WebP comes from the project's own 3D scene and retains the HTML system index when WebGL is unavailable.

The Windows Chrome review scripts run from `frontend/` with Node 22.24 and the development server running. Use `node review/check-landing.mjs` to verify interaction and capture desktop/mobile images into `review/screenshots/`. Use `node review/check-landing.mjs poster` to regenerate `public/warehouse-cutaway.webp` after model changes. The harness uses software WebGL for reproducibility, so its timings describe the review environment.

## Phase 2A design system

Open [the design guide](http://127.0.0.1:5173/dev/design-system) for the 14 indexed sections. [API verification](http://127.0.0.1:5173/dev/verification) remains the Phase 1 reading screen. The preview uses illustrative multi-crop inventory and local interaction state. Named development routes use Vite's build-time DEV flag and conditional imports so neither guide code nor the verification screen ships in the production bundle. `src/constants/routes.ts` reserves future public, onboarding and application paths.

### Tokens and themes

`src/styles/tokens.css` defines the forest-to-sage palette, semantic surface and text colours, feedback, sensor and chart roles, fluid type scale, spacing, control heights and radii. Tailwind v4 consumes the same variables through `@theme inline` in `src/styles/global.css`. Use semantic utilities such as `bg-surface text-foreground border-border`. Manrope headings and Inter interface text use locally bundled Latin variable fonts. Technical values use tabular numerals.

The head script in `index.html` applies the saved preference before paint. `ThemeProvider` starts with Light, persists Light/Dark/System under `sasya.theme`, and listens to OS changes in System mode. The selection works in memory if storage access fails. Keep the head script and provider defaults aligned. Motion presets in `src/app/motion.ts` cover entry, feedback, status changes and press interactions. Reduced motion disables these transitions.

### Component usage

| Location                                | Components                                                                                                                                                        |
| --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `components/brand/Brand.tsx`            | SasyaLogo, SasyaWordmark, BrandMark. Replace the provisional letterforms here when the official logo arrives.                                                     |
| `components/ui/Buttons.tsx`             | Button, IconButton, LoadingSpinner. Button supports primary, secondary, outline, ghost and destructive variants, three sizes, icons, loading and disabled states. |
| `components/ui/Forms.tsx`               | Input, PasswordInput, Textarea, Select, Checkbox, RadioGroup, Switch, SearchInput, FormField, ValidationMessage                                                   |
| `components/ui/Data.tsx`                | Card, Badge, StatusIndicator, MetricCard, ProgressBar, Table, Avatar, Tooltip, EmptyState, Skeleton                                                               |
| `components/ui/Feedback.tsx`            | Alert, Toast, ModalDialog, ConfirmationDialog, ErrorState                                                                                                         |
| `components/ui/Navigation.tsx`          | Tabs, Breadcrumbs, DropdownMenu, ThemeToggle                                                                                                                      |
| `features/warehouse/WarehouseParts.tsx` | TemperatureDisplay, HumidityDisplay, FanStatus, DeviceConnectivity, WarehouseStatus, LastUpdated, SimulatedDataIndicator, RecommendationBadge                     |

```tsx
<FormField label="Batch name" hint="Use the name on the batch record.">
  {(field) => <Input {...field} required />}
</FormField>
<Button variant="outline" loading={saving} onClick={save}>Save</Button>
<WarehouseStatus status={latest.status} />
<TemperatureDisplay value={latest.reading?.temperature_c ?? null} />
```

Pass server status and recommendation values through directly. Supply connectivity independently from an observed connection state. Use `unknown` when unavailable. Reading age alone cannot establish device connectivity. Keep the source label alongside sensor readings and display null values as missing.

### Browser review

With the development server running, use the tested Node runtime in `frontend/` and run `npm run build`, then `node review/check-browser.mjs`. The Windows review harness opens installed Chrome with an isolated temporary profile, runs axe-core accessibility checks in both themes, checks six viewport widths, exercises keyboard interactions and themes, and checks both development URLs against a local production preview. The four review PNGs are in `review/screenshots/`, outside `public/` and `dist/`.

## Commands

| npm script             | Purpose                                                 |
| ---------------------- | ------------------------------------------------------- |
| `npm run dev`          | Start Vite with hot reload                              |
| `npm run typecheck`    | Strict-check browser code, tests and Vite configuration |
| `npm run lint`         | Run ESLint with zero warnings allowed                   |
| `npm test`             | Run Vitest and React Testing Library once               |
| `npm run test:watch`   | Rerun affected tests during editing                     |
| `npm run build`        | Type-check and produce production files in `dist/`      |
| `npm run preview`      | Serve the production build locally                      |
| `npm run format`       | Format source and configuration with Prettier           |
| `npm run format:check` | Check formatting                                        |

## Directory guide

| Path                                                                                    | Role                                                              |
| --------------------------------------------------------------------------------------- | ----------------------------------------------------------------- |
| `src/main.tsx`, `src/App.tsx`, `src/app/`                                               | Application entry, routes, public configuration and query client  |
| `src/api.ts`, `src/services/`                                                           | Single client selection point and Axios transport                 |
| `src/mocks/`, `src/types/`                                                              | Deterministic examples, local adapter and v1 JSON types           |
| `src/features/warehouse/`                                                               | Phase 1 verification screen                                       |
| `src/features/{dashboard,market,recommendations,inspection,logistics,alerts,settings}/` | Reserved feature directories                                      |
| `src/components/{ui,layout,charts,common}/`                                             | Shared components, including the error boundary in common         |
| `src/hooks/`, `src/utils/`, `src/constants/`                                            | Reserved for shared frontend logic                                |
| `src/assets/`, `public/`, `src/styles/`                                                 | Bundled assets, static files and Tailwind CSS entry               |
| `src/tests/`                                                                            | Vitest setup, browser component tests and adapter/transport tests |

Use `@/` imports from `src/`. Tailwind 4 uses its Vite plugin and the CSS import in `src/styles/global.css`. Feature components use `src/api.ts` for backend access. Recharts, Lucide and Motion are available for later design work.

## Environment and fixtures

| Public variable     | Local example                  | Effect                                                                                                               |
| ------------------- | ------------------------------ | -------------------------------------------------------------------------------------------------------------------- |
| `VITE_API_BASE_URL` | `http://127.0.0.1:8000/api/v1` | Backend base including the v1 prefix. Defaults to this loopback address.                                             |
| `VITE_USE_MOCK`     | `true`                         | Exactly `true` enables fixtures. `false` or an absent flag selects HTTP. Other values produce a configuration error. |

Keep local overrides in the ignored `.env.local`. Restart Vite after edits and rebuild production output after configuration changes. Vite exposes these variables to the browser. Keep secrets and the ingestion key in backend/device configuration.

The fixed INSPECT fixture represents the plan's example read at 08:00:05 UTC on 29 December 2026. A mock refresh returns the same capture. The comparison adapter recognises the three exact examples on page 4. Other inputs reject with a 422 fixture error. Arbitrary comparisons require the real API.

## v1 integration handoff

All routes use JSON and return HTTP 200 on success. The following paths are relative to the configured base URL.

| Method and path            | Contract                                                                                                                                                                                                                                                                    |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| GET `/health`              | Returns `{"ok":true}`.                                                                                                                                                                                                                                                      |
| GET `/lots/LOT-001/latest` | Returns `{reading,status}`. A reading includes device, lot and event IDs, UTC capture time, temperature in °C, relative humidity in percent, fan boolean and source (`device` or `simulated`). Status is NORMAL, INSPECT, STALE or NO_DATA. NO_DATA carries a null reading. |
| POST `/compare`            | Send lot_id, current_kg, expected_kg, today_inr_per_kg, future_inr_per_kg and extra_cost_inr. Returns sell_now_inr, hold_net_inr, difference_inr, decision (SELL/HOLD/TIE) and nullable min_whole_kg_to_beat.                                                               |
| POST `/readings`           | Authorised device ingestion. Uses the Reading shape with a stable event ID per retry. Returns `{accepted:true,duplicate:boolean}`. Only TypeScript payload types are included in the frontend.                                                                              |

The server owns statuses, freshness and financial arithmetic. The live client propagates HTTP failures, including the server's `{detail:string}` body (401 authentication, 404 unknown lot, 422 invalid input). The screen polls latest every five seconds while visible. A failure shows Offline and the last successful request time if available. Simulated readings are labelled in both modes.

Once Developer A shares the repository commit, `contracts/v1/` fixtures and a running v1 API, compare the fixtures and confirm CORS permits `http://127.0.0.1:5173`, GET, POST and JSON headers. Set `VITE_USE_MOCK=false`, restart Vite, inspect the browser network request and confirm source, units, NO_DATA, fresh/stale and offline states against A's service. Check the page 4 compare responses against the client fixtures before building the comparison UI. Coordinate contract changes with Developer A.

## Phase 2C account preview

The /login and /signup routes reuse shared fields, password visibility controls, buttons and themes. Account access is coming soon. Submission is disabled while Developer A confirms the authentication contract. Preview credentials stay in the inputs and reset on route changes. Explore the demo returns to /#walkthrough.

The integration checklist is in [the auth handoff](src/features/auth/HANDOFF.md). Run node review/check-account.mjs with the development server available to check navigation, keyboard focus, themes and preview privacy in desktop and 360 px views. Screenshots are saved in review/screenshots/.

## Phase 2D setup preview

Use the signup link Preview warehouse setup or open /onboarding/warehouse. The steps use /onboarding/device and /onboarding/inventory, followed by /onboarding/review. Draft values stay in memory for this flow and clear on exit or reload. Each step displays Demo setup. The registration form remains in preview mode with submission disabled.

The setup checks required warehouse/location/crop fields, requires the simulated-reading choice and accepts only finite positive kg values. Back and edit controls preserve the draft. The summary links to the working landing demo. Future API data requirements are in [the setup handoff](src/features/onboarding/HANDOFF.md).

With the local Vite server running, node review/check-setup.mjs checks the keyboard flow, validation, edits and layout at 360 px and desktop widths and saves screenshots in review/screenshots/.

## Phase 3.1 warehouse dashboard

Open /app/dashboard directly for labelled sample context or use Open demo dashboard on the setup review. Setup context passes through a React context in memory. Refreshing replaces it with sample warehouse and batch details. It is displayed separately from the fixed v1 LOT-001 / ESP-01 feed.

The dashboard reuses the central API client and the shared latest-reading query, polling every five seconds. VITE_USE_MOCK controls the adapter. Fixed mock readings are labelled simulated with illustrative freshness. Server status drives attention. A failed request retains cached telemetry and its original capture time, shows the last successful response time, and marks current freshness unknown. Device connectivity remains unknown because v1 supplies no connection state.

Run node review/check-dashboard.mjs with Vite running for desktop and 360 px light/dark captures, setup transfer and refresh-reset checks. Dashboard state tests include loading, all four statuses and initial/refetch failures. Existing transport tests cover HTTP failures without mock fallback.
