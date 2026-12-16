<div align="center">

# Minimal Codex Monitor

![Minimal Codex Monitor for Hermes Desktop](docs/images/banner.png)

[![Release](https://img.shields.io/github/v/release/rangelihai/hermes-minimal-codex-monitor?style=flat-square&color=0053fd)](https://github.com/rangelihai/hermes-minimal-codex-monitor/releases)
[![License](https://img.shields.io/github/license/rangelihai/hermes-minimal-codex-monitor?style=flat-square&color=168354)](LICENSE)
[![Tests](https://img.shields.io/github/actions/workflow/status/rangelihai/hermes-minimal-codex-monitor/test.yml?branch=main&style=flat-square&label=tests)](https://github.com/rangelihai/hermes-minimal-codex-monitor/actions/workflows/test.yml)

**English** · [简体中文](README.zh-CN.md)

</div>

Check your 5-hour and weekly Codex usage in the Hermes Desktop status bar, even when you’re chatting with another provider.

![The collapsed Codex monitor in the Hermes status bar](docs/images/overview-en.png)

Click the OpenAI icon for reset countdowns. Open the gear menu to switch between **Used** and **Remaining** or choose English, Simplified Chinese, Traditional Chinese, or **Follow Hermes**.

![Codex usage and the language and display settings](docs/images/settings-en.png)

The monitor shows the quota for the ChatGPT or Codex Subscription provider connected in Hermes, not your OpenAI API or Nous Research balance.

## Quick install

Sign in to `openai-codex` in Hermes, then install the plugin:

```sh
hermes plugins install rangelihai/hermes-minimal-codex-monitor --enable
```

In Desktop, open **Hermes Market → Installed → Codex Monitor** and enable its desktop contribution if off. If missing, reload desktop plugins via the command palette or restart Desktop. A remote gateway or another profile needs its own enabled backend.

Click the OpenAI icon in the status bar. If usage is unavailable, check `hermes usage --provider openai-codex --json` in the same profile.

To update, run `hermes plugins update codex-monitor`. To remove it, turn off its Desktop entry and run `hermes plugins remove codex-monitor`.

## How it works

Colors track **usage**, even in remaining mode. The status bar uses its default text color below 50%.

![Usage thresholds: blue below 50%, yellow from 50%, red from 90%](docs/images/usage-colors.png)

- **Display.** Both the status bar and the panel show usage by default. In remaining mode, the bar shrinks from the right.
- **Refresh.** Usage refreshes after a reply, every minute in the foreground, when you return to the window, or on demand. Times use the device clock. A gray icon means the last successful reading is stale. A dash means unavailable, not zero.
- **Account.** Hermes resolves the `openai-codex` account and supplies the plan. With credential rotation, this may not be the credential used for an individual request. There is no separate account selector.

## Privacy

- Hermes uses your existing sign-in to query OpenAI for quota. No additional API key is required.
- The plugin saves only your language and display preferences locally. It keeps the latest reading in memory, not a usage history.
- No telemetry or analytics. The plugin does not send your usage to the developer.

## Development

No build step. `node --check desktop/plugin.js`, `node tests/check.mjs` (Node 22.15+; SDK/React test doubles), `python -B -m unittest discover -s tests` (Python 3.11+ in a Hermes environment with FastAPI and httpx; provider mocked), `hermes plugins validate .`. The desktop file imports the Hermes SDK and React; the backend uses Hermes's `agent.account_usage` and FastAPI. These host APIs may vary by release. Check the authenticated `/api/plugins/codex-monitor/usage` route after an upgrade. Do not include credential files, logs or live account snapshots in issues.

See [third-party notices](THIRD_PARTY_NOTICES.md). Not affiliated with OpenAI or Nous Research.