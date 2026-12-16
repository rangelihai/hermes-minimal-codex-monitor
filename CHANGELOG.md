# Changelog

## 1.0.0 — 2026-12-17

### Added

- Install from GitHub with `hermes plugins install rangelihai/hermes-minimal-codex-monitor --enable`; update and remove with `hermes plugins update codex-monitor` and `hermes plugins remove codex-monitor`.
- View 5-hour and weekly Codex usage in the Hermes Desktop status bar, even when another provider is active.
- Open the quota panel for plan details, reset countdowns and manual refresh.
- Switch between used and remaining quota. Each window turns yellow at 50% used and red at 90% used.
- Follow the Hermes language or choose English, Simplified Chinese or Traditional Chinese.
- Refresh after replies, once a minute in the foreground and when the window regains focus. If a refresh fails, keep the last reading visible and mark it as stale.
- Reuse Hermes authentication without a separate API key. Store only display and language preferences locally.