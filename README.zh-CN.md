<div align="center">

# Minimal Codex Monitor

![Minimal Codex Monitor for Hermes Desktop](docs/images/banner.png)

[![版本](https://img.shields.io/github/v/release/rangelihai/hermes-minimal-codex-monitor?style=flat-square&color=0053fd)](https://github.com/rangelihai/hermes-minimal-codex-monitor/releases)
[![许可证](https://img.shields.io/github/license/rangelihai/hermes-minimal-codex-monitor?style=flat-square&color=168354)](LICENSE)
[![测试](https://img.shields.io/github/actions/workflow/status/rangelihai/hermes-minimal-codex-monitor/test.yml?branch=main&style=flat-square&label=tests)](https://github.com/rangelihai/hermes-minimal-codex-monitor/actions/workflows/test.yml)

[English](README.md) · **简体中文**

</div>

在 Hermes Desktop 底部状态栏查看 Codex 的 5 小时和每周用量。即使切换到其他模型提供商，额度仍然可见。

![收起状态下的 Codex 额度与 Hermes 右侧状态栏](docs/images/overview-zh-CN.png)

点击 OpenAI 图标查看重置倒计时。点击齿轮，可切换**已用额度**和**剩余额度**，也可选择跟随 Hermes 或手动切换简体中文、繁体中文和英语。

![Codex 额度详情、语言与显示设置](docs/images/settings-zh-CN.png)

显示的是在Hermes中连接的ChatGPT or Codex Subscription提供方的套餐余额，不是 Openai API 余额或 Nous Research 余额。

## 快速安装

先在 Hermes 中登录 `openai-codex`，然后运行：

```sh
hermes plugins install rangelihai/hermes-minimal-codex-monitor --enable
```

在桌面端打开 **Hermes Market → 已安装 → Codex Monitor**，确认桌面插件已启用。若未显示，请在命令面板重新加载桌面插件或重启应用。远程网关或其他配置也需要启用对应的后端。

点击底栏的 OpenAI 图标。若无法获取额度，在同一配置下运行 `hermes usage --provider openai-codex --json` 排查。

更新：`hermes plugins update codex-monitor`。卸载：关闭桌面插件后运行 `hermes plugins remove codex-monitor`。

## 使用说明

无论显示已用还是剩余额度，颜色都按**已用比例**变化。低于 50% 时，状态栏文字保持默认颜色。

![用量低于 50% 为蓝色，达到 50% 为黄色，达到 90% 为红色](docs/images/usage-colors.png)

- **显示方式**：默认显示已用比例。剩余模式下，进度条左端固定，右端随额度消耗向左移动。
- **刷新**：回复结束、窗口重新聚焦时同步；前台每分钟刷新一次，也可手动刷新。时间以本机为准。图标变灰表示显示的是上次成功同步的数据，破折号表示暂无数据，不代表零。
- **账号**：由 Hermes 选择 `openai-codex` 账号并提供套餐名称。启用凭据轮换时，显示的账号不一定与单次请求使用的账号一致。插件不提供独立账号选择器。

## 隐私声明

- Hermes 使用已有的登录凭据向 OpenAI 查询额度，无需额外的 API 密钥。
- 插件仅在本地保存语言和显示偏好。最近一次额度数据保留在内存中，不记录用量历史。
- 插件不收集遥测或行为分析数据，也不会将用量发送给开发者。

## 开发与验证

无需构建。前端使用 Hermes SDK 和 React，后端依赖 Hermes 的 `agent.account_usage` 与 FastAPI。

```sh
node --check desktop/plugin.js
node tests/check.mjs
python -B -m unittest discover -s tests
hermes plugins validate .
```

前端测试需要 Node 22.15+，使用 SDK 和 React 测试替身。后端测试需要 Python 3.11+ 及安装了 FastAPI、httpx 的 Hermes 环境，测试时模拟供应商响应。升级 Hermes 后，请检查需认证的 `/api/plugins/codex-monitor/usage` 接口。反馈问题时请勿附带凭据文件、日志或真实账号快照。

参见[第三方声明](THIRD_PARTY_NOTICES.md)。本项目与 OpenAI 或 Nous Research 无隶属关系。