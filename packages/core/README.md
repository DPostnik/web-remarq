# web-remarq

Visual annotation tool for design review workflows. Framework-agnostic, zero dependencies.

Designer annotates UI elements on staging/dev, exports a report. Developer imports the report and sees markers on the exact elements. Export as agent-friendly JSON with source locations and search hints for AI coding agents.

## Install

```bash
npm install web-remarq
```

### Build plugins (optional)

For precise source location injection (`file:line:col` on every element):

```bash
# Babel (React, Preact, Solid)
npm install -D @web-remarq/babel-plugin

# Vite / webpack / Rollup / esbuild / Rspack
npm install -D @web-remarq/unplugin
```

## Quick Start

```ts
import { WebRemarq } from 'web-remarq'

WebRemarq.init({ theme: 'light' })
```

### Script tag

```html
<script src="https://unpkg.com/web-remarq/dist/web-remarq.global.js"></script>
<script>WebRemarq.init({ theme: 'dark' })</script>
```

Works in `<head>` or `<body>` — if `init()` runs before `document.body` exists, it defers itself to `DOMContentLoaded` automatically.

## API

### `WebRemarq.init(options?)`

Initialize the tool. Idempotent — safe to call multiple times.

```ts
import { WebRemarq, LocalStorageAdapter } from 'web-remarq'

WebRemarq.init({
  theme: 'light',                    // 'light' | 'dark'
  classFilter: (name) => boolean,    // custom class filter for fingerprinting
  dataAttribute: 'data-annotate',    // which data-attr to use as stable anchor
  position: 'bottom-right',          // toolbar anchor
  toolbarButtons: { brush: true },   // show/hide toolbar buttons (see below)
  shortcuts: true,                   // enable keyboard shortcuts (default true)
  storage: new LocalStorageAdapter(), // pluggable storage backend (default)
  submitFlow: false,                 // opt-in draft mode (default false)
  simple: false,                     // opt-in simple mode (default false)
  qualityGate: {                     // optional AI pre-flight check on comments
    mode: 'suggest',                 // 'off' | 'suggest' (default 'suggest')
    check: async (input) => ({ /* QualityCheck */ }),
  },
})
```

#### `submitFlow`

When `true`, new annotations start as `draft` (gray outlined markers) instead of `pending`. Drafts are private review notes until the designer explicitly submits them: the toolbar shows a paper-plane Submit button that moves every draft on the current route to `pending` in one click. The same action is available programmatically:

```ts
WebRemarq.submitDrafts() // number of drafts submitted for the current route
```

Pairs naturally with `HttpStorageAdapter` and `npx @web-remarq/mcp` in local mode, so an agent only sees feedback once a designer has actually submitted it.

#### `simple`

Opt-in (default `false`) zero-config mode for working only in the browser. Marks are created `pending` directly (`submitFlow` is ignored) and go to the agent on their own; the toolbar has no Submit button.

- A new mark stays on the page until the backend accepts it. With `HttpStorageAdapter` that means its write leaves the queue. Other adapters count it as delivered as soon as `save` resolves. Undelivered marks stay visible and can be edited or deleted.
- The toolbar counts marks across all routes. `Waiting for agent: n` covers pending marks and queued saves. `In work: n` covers marks the agent acknowledged. The counter is hidden at zero.
- Claimed fixes return as blue markers. Select `Review n` or a marker to open the review panel beside the marked element. Use the up and down arrows to move between targets, or click inside a marked element while Review is open. The count includes remaining targets across routes. Select **Verify** to accept a fix. If a target cannot be located, select **Verify manually** on its route. To ask for another change, select **Return for correction**, enter a note, and select **Send correction**. The agent receives the selected target and your note. Select **×** to close Review.
- One voice recording is delivered as one annotation. Select a fix in the list below the transcript to bring its target into view. Text edits show the original and current copy. The annotation stays `fixed_unverified` until you verify its last target. Earlier checks are saved so you can continue after a reload.

Pairs with the local MCP server (`npx @web-remarq/mcp`, which pushes every `pending` mark into the open Claude Code session). With Vite, `remarq({ widget: true })` from `@web-remarq/unplugin` turns this on without any init code.

#### `qualityGate`

An optional AI pre-flight check that scores each comment right after submit (and after edits): `clear`, `ambiguous`, or `unactionable`. Verdicts show up as a `🤖` chip next to the marker and as a block in the annotation popup, with an optional suggested rewrite ([Use rewrite] applies it in one click) and a [Re-check] action.

Core never calls an LLM itself — you supply the async `check(input)` function. It receives `{ comment, fingerprint, route, viewport }` and returns a `QualityCheck`. A rejected promise is a silent no-op: the designer is never blocked by a failing checker. Wire it to `@web-remarq/cloud`'s `createPreflightChecker` for a ready-made BYOK checker, or point it at your own server route (recommended — keeps the API key off the client).

### `WebRemarq.destroy()`

Remove all DOM nodes, event listeners, and observers. Full cleanup.

### `WebRemarq.setTheme(theme)`

Switch between `'light'` and `'dark'` themes.

### `WebRemarq.copy(format?)`

Copy annotations to clipboard.

- `'md'` (default) — agent-friendly markdown with search hints
- `'agent'` — structured JSON with source locations and grep queries

### `WebRemarq.export(format)`

- `'md'` — downloads `.md` file with search hints
- `'json'` — downloads `.json` file with full annotation data (for import)
- `'agent'` — downloads `.json` with source locations, grep queries, and confidence levels

### `WebRemarq.import(file)`

Import annotations from a JSON file. Returns `Promise<{ total, matched, otherBreakpoint, detached }>`.

```ts
const input = document.querySelector('input[type="file"]')
const result = await WebRemarq.import(input.files[0])
// { total: 12, matched: 10, otherBreakpoint: 1, detached: 1 }
```

### `WebRemarq.getAnnotations(route?)`

Get all annotations, or filter by route.

### `WebRemarq.clearAll()`

Remove all annotations.

## Comment on selected text

Select text within a heading or paragraph and choose **Comment**. The annotation stores the selected quote and its surrounding text for the agent. Native copying works as usual.

## Underline buttons

Select **Underline buttons** and drag across a button or just below it in either direction.
The line stays horizontal and the selected buttons are outlined as you drag.
Extend the line under a second button to include both in one comment.
Releasing in empty space leaves the tool active for another attempt.

## Voice feedback

In a browser with Web Speech recognition, select **Record voice feedback** and
allow microphone access. Speak while you click elements to mark them. Select
**Stop recording and save voice feedback** to save a single annotation with the
transcript, numbered references, elapsed times, and element details. The full message is also copied to your clipboard. Select
**Export → Copy voice feedback** to copy it again. Press Escape to cancel.

With the zero-config local server, the agent receives the recording as one item.
Draft mode still requires **Submit**. If the browser ends recognition early,
Web Remarq retries while retaining your transcript and marks. When speech
pauses, the toolbar shows the error and lets you resume, finish with the
captured feedback, or cancel. The browser supplies provisional words, so marker
placement in the transcript is approximate. Your browser may use a remote
recognition service. Web Remarq stores the transcript and element details.

Use `WebRemarq.init({ speech: false })` to hide voice controls or pass a
`SpeechAdapter` to use another recognizer. The default is `WebSpeechAdapter`,
which accepts an optional language tag, such as `new WebSpeechAdapter('pl-PL')`.

## Storage

Annotations persist via a pluggable `StorageAdapter` interface. Default = `LocalStorageAdapter` (localStorage, key `remarq:annotations`, automatic in-memory fallback on quota errors).

### `HttpStorageAdapter`

Talks to a local `npx @web-remarq/mcp` server (default `http://127.0.0.1:1817`; in Vite dev the port reported by `@web-remarq/unplugin` is used unless `url` or `token` is passed) so an AI agent can read annotations and drive their lifecycle without any cloud account:

```typescript
import { WebRemarq, HttpStorageAdapter } from 'web-remarq'
WebRemarq.init({ submitFlow: true, storage: new HttpStorageAdapter() }) // pairs with npx @web-remarq/mcp
```

Keeps everything per project in localStorage, keyed by the server's `projectId` (`remarq:http:<project>:cache|outbox|rejected|conflicts`): an ordered outbox of writes made while the server is unreachable (replayed on reconnect, dropped only after confirmation), operations the server rejected, and a journal of conflicts - local changes that lost to a newer server copy, kept with the server copy and the dropped fields across reloads until `clearParked()`. Polls every 2s for external changes. `getStatus()`/`onStatus()` report `synced|queued|memory|unauthorized|rejected|conflict|incompatible`; `exportUnsent()` returns all of it for backup.

### Custom adapters

```ts
import { WebRemarq, type StorageAdapter, type Annotation, type AnnotationStore } from 'web-remarq'

const myAdapter: StorageAdapter = {
  async load(): Promise<AnnotationStore | null> { /* ... */ },
  async save(annotation: Annotation): Promise<void> { /* upsert by id */ },
  async remove(id: string): Promise<void> { /* ... */ },
  async clear(): Promise<void> { /* ... */ },
}

WebRemarq.init({ storage: myAdapter })
```

The interface is async by design — supports remote backends (Supabase, REST, IndexedDB) without changing the public WebRemarq API. The domain layer (`AnnotationStorage`) keeps an in-memory cache, so synchronous getters like `WebRemarq.getAnnotations()` stay sync.

`@web-remarq/cloud` (planned) will ship a Supabase-backed `StorageAdapter` implementation for team collaboration.

## Lifecycle states

Annotations follow a 6-state lifecycle with a verification gate between AI-claimed fixes and human confirmation. Every transition is recorded in `annotation.lifecycle: AnnotationEvent[]` (`{ type, actor, actorName?, timestamp, reason? }`).

| Status | Semantics |
|---|---|
| `draft` | Private review note, not yet submitted (opt-in via `submitFlow`) |
| `pending` | Newly created (or submitted from draft) - needs attention |
| `in_progress` | Acknowledged, work started |
| `fixed_unverified` | Agent claims it's fixed, awaiting human verification |
| `verified` | Human confirmed the fix |
| `dismissed` | Won't fix (terminal) |

### Lifecycle API

```ts
WebRemarq.submitDrafts()                      // draft → pending for all drafts on the current route
WebRemarq.acknowledge(id, opts?)              // → in_progress
WebRemarq.claimFix(id, opts?)                 // → fixed_unverified (agent-only — no UI button)
WebRemarq.verify(id, opts?)                   // → verified (from in_progress or fixed_unverified)
WebRemarq.reject(id, opts?: { reason?: string })   // fixed_unverified → pending
WebRemarq.dismiss(id, opts?: { reason?: string })  // → dismissed
WebRemarq.reopen(id, opts?)                   // verified | dismissed → pending
```

`opts?: { actor?: 'designer' | 'agent' | 'developer', actorName?: string }`. `claimFix` is intended for agents over MCP; humans skip it and call `verify` directly from `in_progress` for manual fixes. Legacy `'resolved'` status migrates to `'verified'` on load with a synthetic `migrated` event appended to `lifecycle`.

## Agent Export Format

The `export('agent')` format is optimized for AI coding agents. `export('agent')` and `copy('agent')` emit only actionable annotations (`pending`, `in_progress`) - drafts, fixed-unverified, verified, and dismissed items are excluded.

```jsonc
{
  "version": 1,
  "format": "agent",
  "viewportBucket": 1200,
  "annotations": [{
    "id": "a1b2c3d4",
    "route": "/dashboard",
    "comment": "Increase button padding",
    "status": "pending",
    "source": {
      "file": "src/components/ActionBar.tsx",
      "line": 24,
      "column": 6,
      "component": "ActionBar"
    },
    "searchHints": {
      "grepQueries": [
        { "query": "data-testid=\"save-btn\"", "glob": "*.{tsx,jsx,vue}", "confidence": "high" },
        { "query": "\"Save changes\"", "glob": "*.{tsx,jsx,vue}", "confidence": "medium" }
      ],
      "domContext": "div.action-bar > button",
      "tagName": "button",
      "classes": ["action-button"]
    }
  }]
}
```

Source detection uses a 3-level fallback:

1. **Build plugin** — exact `file:line:col` from [`@web-remarq/babel-plugin`](https://www.npmjs.com/package/@web-remarq/babel-plugin) or [`@web-remarq/unplugin`](https://www.npmjs.com/package/@web-remarq/unplugin)
2. **Runtime detection** — `data-source` attrs (locator.js), React fiber `_debugSource` (dev mode)
3. **Heuristic** — grep queries ranked by confidence (`high` / `medium` / `low`)

## Core-only usage

For programmatic access without UI:

```ts
import {
  createFingerprint,
  matchElement,
  AnnotationStorage,
  LocalStorageAdapter,
  type StorageAdapter,
} from 'web-remarq/core'
```

## How It Works

### Fingerprinting

When a user clicks an element, a multi-signal fingerprint is captured:

- **Stable anchors** — `data-annotate`, `data-testid`, `id`
- **Semantics** — tag name, text content, ARIA role/label
- **Structure** — stable CSS classes (hashes stripped), DOM path, sibling index
- **Source location** — from build plugin or runtime detection

### Matching

Elements are found via a fallback chain:

1. Exact match by `data-annotate` or `data-testid`
2. Exact match by `id`
3. Fuzzy match using weighted scoring (text similarity, ARIA, classes, DOM path)
4. Unmatched annotations go to "other viewport" or "detached" panels

### Viewport Breakpoints

Annotations are tagged with a viewport bucket (width rounded to 100px). Automatic reconnection when returning to the annotation's native viewport.

### SPA Support

Intercepts `history.pushState`/`replaceState` and listens for `popstate`/`hashchange`. Annotations are scoped per route.

## Stable Selectors

Works without any markup changes, but for guaranteed stable matching add `data-annotate`:

```html
<CasinoTabs data-annotate="casino-tabs" />
<SearchBar data-annotate="search-bar" />
```

## UI Components

- **Toolbar** — fixed bottom-right panel. By default: inspect, spacing, voice, copy, clear, minimize. Turn any button on or off with `toolbarButtons`: `{ inspect, spacing, brush, voice, copy, export, import, clear, theme, help, minimize }`, e.g. `{ export: true, clear: false }`. Brush, export, import, theme and help are off by default; `?` still opens help, and the `WebRemarq.export*` / `import` API keeps working. Review and Submit appear on their own when there is something to review or submit
- **Inspect mode** — hover to highlight, click to annotate
- **Spacing inspector** — visualizes margin, padding, content, flex gap on hover
- **Markers** - numbered circles, color per lifecycle state (draft = gray outlined, orange = pending, yellow = in_progress, blue = fixed_unverified, green = verified, gray = dismissed)
- **Popup** — comment input / detail view with dynamic lifecycle actions + history viewer

## License

MIT
