// Codex Monitor — Hermes Desktop SDK. Only display preferences are persisted.
import {
  host,
  useValue,
  useQuery,
  usePluginI18n,
  Popover,
  PopoverTrigger,
  PopoverContent,
} from "@hermes/plugin-sdk";
import { createElement as h, useEffect, useState } from "react";

const id = "codex-monitor";
// OpenAI mark: LobeHub Icons (MIT); see THIRD_PARTY_NOTICES.md.
const mark =
  "M9.205 8.658v-2.26c0-.19.072-.333.238-.428l4.543-2.616c.619-.357 1.356-.523 2.117-.523 2.854 0 4.662 2.212 4.662 4.566 0 .167 0 .357-.024.547l-4.71-2.759a.797.797 0 00-.856 0l-5.97 3.473zm10.609 8.8V12.06c0-.333-.143-.57-.429-.737l-5.97-3.473 1.95-1.118a.433.433 0 01.476 0l4.543 2.617c1.309.76 2.189 2.378 2.189 3.948 0 1.808-1.07 3.473-2.76 4.163zM7.802 12.703l-1.95-1.142c-.167-.095-.239-.238-.239-.428V5.899c0-2.545 1.95-4.472 4.591-4.472 1 0 1.927.333 2.712.928L8.23 5.067c-.285.166-.428.404-.428.737v6.898zM12 15.128l-2.795-1.57v-3.33L12 8.658l2.795 1.57v3.33L12 15.128zm1.796 7.23c-1 0-1.927-.332-2.712-.927l4.686-2.712c.285-.166.428-.404.428-.737v-6.898l1.974 1.142c.167.095.238.238.238.428v5.233c0 2.545-1.974 4.472-4.614 4.472zm-5.637-5.303l-4.544-2.617c-1.308-.761-2.188-2.378-2.188-3.948A4.482 4.482 0 014.21 6.327v5.423c0 .333.143.571.428.738l5.947 3.449-1.95 1.118a.432.432 0 01-.476 0zm-.262 3.9c-2.688 0-4.662-2.021-4.662-4.519 0-.19.024-.38.047-.57l4.686 2.71c.286.167.571.167.856 0l5.97-3.448v2.26c0 .19-.07.333-.237.428l-4.543 2.616c-.619.357-1.356.523-2.117.523zm5.899 2.83a5.947 5.947 0 005.827-4.756C22.287 18.339 24 15.84 24 13.296c0-1.665-.713-3.282-1.998-4.448.119-.5.19-.999.19-1.498 0-3.401-2.759-5.947-5.946-5.947-.642 0-1.26.095-1.88.31A5.962 5.962 0 0010.205 0a5.947 5.947 0 00-5.827 4.757C1.713 5.447 0 7.945 0 10.49c0 1.666.713 3.283 1.998 4.448-.119.5-.19 1-.19 1.499 0 3.401 2.759 5.946 5.946 5.946.642 0 1.26-.095 1.88-.309a5.96 5.96 0 004.162 1.713z";
const messages = {
  en: {
    settings: "Settings",
    lang: "Language",
    auto: "Follow Hermes",
    style: "Display",
    used: "Used",
    remaining: "Remaining",
    left: "Codex remaining",
    title: "Codex usage",
    short: "5 hours",
    week: "Weekly",
    refresh: "Refresh",
    sync: "Updating…",
    error: "Sync failed",
    at: "Updated",
    waiting: "Awaiting update",
    now: "Reset pending",
    days: "d",
    hours: "h",
    minutes: "m",
    after: "Resets in ",
    suffix: "",
    under: "<1 min",
  },
  zh: {
    settings: "设置",
    lang: "语言",
    auto: "跟随 Hermes",
    style: "显示样式",
    used: "已用额度",
    remaining: "剩余额度",
    left: "Codex 剩余额度",
    title: "Codex 已用额度",
    short: "5 小时",
    week: "每周",
    refresh: "刷新",
    sync: "正在同步…",
    error: "同步失败",
    at: "更新于",
    waiting: "等待更新",
    now: "等待重置",
    days: " 天",
    hours: " 小时",
    minutes: " 分",
    after: "",
    suffix: "后重置",
    under: "不到 1 分钟",
  },
  "zh-hant": {
    settings: "設定",
    lang: "語言",
    auto: "跟隨 Hermes",
    style: "顯示樣式",
    used: "已用額度",
    remaining: "剩餘額度",
    left: "Codex 剩餘額度",
    title: "Codex 已用額度",
    short: "5 小時",
    week: "每週",
    refresh: "重新整理",
    sync: "同步中…",
    error: "同步失敗",
    at: "更新於",
    waiting: "等待更新",
    now: "等待重設",
    days: " 天",
    hours: " 小時",
    minutes: " 分",
    after: "",
    suffix: "後重設",
    under: "不到 1 分鐘",
  },
};
const keys = ["5h", "7d"];
const muted = "var(--ui-text-secondary, currentColor)";
const row = { display: "flex", alignItems: "center", justifyContent: "space-between" };
// Alert thresholds always use consumption, even in remaining mode.
function color(n, bar = false) {
  return n >= 90 ? "#dc3636" : n >= 50 ? "#edb600" : bar ? "#0053fd" : "inherit";
}
function percent(n) {
  return Number.isFinite(n) ? `${n}%` : "—";
}
function localTime(ms) {
  return new Intl.DateTimeFormat(undefined, { hour: "2-digit", minute: "2-digit" }).format(
    new Date(ms),
  );
}
function countdown(reset, now, t) {
  if (!reset) return "";
  const m = Math.ceil((reset - now) / 60000);
  if (m <= 0) return t("now");
  const d = Math.floor(m / 1440),
    hh = Math.floor(m / 60) % 24,
    mm = m % 60;
  const parts = d
    ? [d + t("days"), hh ? hh + t("hours") : ""]
    : [hh ? hh + t("hours") : "", mm ? mm + t("minutes") : ""];
  return (
    t("after") + (reset - now < 60000 ? t("under") : parts.filter(Boolean).join(" ")) + t("suffix")
  );
}
function amount(used, remaining) {
  if (!Number.isFinite(used)) return undefined;
  return remaining ? Number((100 - used).toFixed(6)) : used;
}
function Gauge({ label, item, now, t, remaining }) {
  const n = amount(item?.used, remaining);
  return h(
    "div",
    null,
    h("div", { style: row }, label, h("span", null, percent(n))),
    h(
      "div",
      {
        role: "progressbar",
        "aria-label": label,
        "aria-valuenow": n,
        style: {
          height: 5,
          borderRadius: 8,
          margin: "5px 0",
          background: "color-mix(in srgb,currentColor 12%,transparent)",
          overflow: "hidden",
        },
      },
      h("div", {
        ref: (el) => {
          if (el && Number.isFinite(n) && !el.dataset.entered) {
            el.dataset.entered = "1";
            if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches)
              el.animate?.([{ width: remaining ? "100%" : "0%" }, { width: `${n ?? 0}%` }], {
                duration: 400,
                easing: "ease-out",
              });
          }
        },
        style: {
          width: `${n ?? 0}%`,
          height: "100%",
          borderRadius: 8,
          background: color(item?.used, true),
          marginLeft: 0,
          transformOrigin: "left",
          transition: "width .4s ease-out",
        },
      }),
    ),
    h(
      "div",
      { style: { textAlign: "right", fontSize: 11, color: muted } },
      countdown(item?.reset, now, t),
    ),
  );
}
function Gear() {
  return h(
    "svg",
    {
      width: 15,
      height: 15,
      viewBox: "0 0 24 24",
      fill: "none",
      stroke: "currentColor",
      strokeWidth: 1.7,
      strokeLinejoin: "round",
      "aria-hidden": true,
    },
    h("path", {
      d: "M10 2h4l.7 2.6 1.9.8L19 4l2.9 4.8-2.2 1.9v2.6l2.2 1.9L19 20l-2.4-1.4-1.9.8L14 22h-4l-.7-2.6-1.9-.8L5 20l-2.9-4.8 2.2-1.9v-2.6L2.1 8.8 5 4l2.4 1.4 1.9-.8Z",
    }),
    h("circle", { cx: 12, cy: 12, r: 3.6 }),
  );
}
// Anchor the menu to the trigger, not to the selected option.
function LanguageMenu({ t, prefs, save }) {
  const [open, setOpen] = useState(false);
  const options = [
    ["auto", t("auto")],
    ["zh", "简体中文"],
    ["zh-hant", "繁體中文"],
    ["en", "English"],
  ];
  const current = options.find(([key]) => key === prefs.lang) ?? options[0];
  return h(
    "div",
    { style: { display: "grid", gap: 4, marginTop: 10 } },
    h("span", { style: { fontSize: 11, lineHeight: "16px", color: muted } }, t("lang")),
    h(
      Popover,
      { open, onOpenChange: setOpen },
      h(
        PopoverTrigger,
        { asChild: true },
        h(
          "button",
          {
            type: "button",
            "aria-label": t("lang") + ": " + current[1],
            style: {
              ...row,
              width: "100%",
              minWidth: 0,
              height: 32,
              padding: "0 8px",
              border: "1px solid var(--ui-stroke-secondary)",
              borderRadius: 5,
              fontSize: 12,
              cursor: "pointer",
            },
          },
          current[1],
          h(
            "svg",
            { width: 12, height: 12, viewBox: "0 0 12 12", "aria-hidden": true },
            h("path", {
              d: "M2 4.5 6 8.5 10 4.5",
              stroke: "currentColor",
              strokeWidth: 1.3,
              fill: "none",
            }),
          ),
        ),
      ),
      h(
        PopoverContent,
        {
          variant: "menu",
          side: "top",
          align: "start",
          sideOffset: 4,
          avoidCollisions: false,
          "aria-label": t("lang"),
          style: { width: "var(--radix-popover-trigger-width)", padding: 4, fontSize: 12 },
        },
        ...options.map(([key, label]) =>
          h(
            "button",
            {
              key,
              type: "button",
              "aria-pressed": key === prefs.lang,
              onClick: () => {
                save({ ...prefs, lang: key });
                setOpen(false);
              },
              className: "hover:bg-(--chrome-action-hover)",
              style: {
                ...row,
                width: "100%",
                height: 29,
                padding: "0 7px",
                borderRadius: 4,
                cursor: "pointer",
                whiteSpace: "nowrap",
              },
            },
            label,
            h("span", { "aria-hidden": true }, key === prefs.lang ? "✓" : ""),
          ),
        ),
      ),
    ),
  );
}
function Settings({ t, prefs, save, open, onOpenChange }) {
  function group(field, title, choices) {
    return h(
      "div",
      { role: "group", "aria-label": title, style: { marginTop: 10 } },
      h("div", { style: { fontSize: 11, color: muted, marginBottom: 4 } }, title),
      h(
        "div",
        { style: { display: "grid", gridTemplateColumns: "1fr 1fr", gap: 4 } },
        ...choices.map(([value, label]) => {
          const active = prefs[field] === value;
          return h(
            "button",
            {
              key: value,
              type: "button",
              "aria-pressed": active,
              onClick: () => save({ ...prefs, [field]: value }),
              className: "hover:bg-(--chrome-action-hover)",
              style: {
                padding: "6px 3px",
                borderRadius: 5,
                cursor: "pointer",
                whiteSpace: "nowrap",
                background: active
                  ? "color-mix(in srgb,var(--ui-accent) 13%,transparent)"
                  : undefined,
                border: "1px solid " + (active ? "var(--ui-accent)" : "var(--ui-stroke-secondary)"),
              },
            },
            label,
          );
        }),
      ),
    );
  }
  return h(
    Popover,
    { open, onOpenChange },
    h(
      PopoverTrigger,
      { asChild: true },
      h(
        "button",
        {
          type: "button",
          title: t("settings"),
          "aria-label": t("settings"),
          className: "hover:bg-(--chrome-action-hover)",
          style: {
            display: "grid",
            placeItems: "center",
            width: 24,
            height: 24,
            borderRadius: 5,
            color: muted,
            cursor: "pointer",
          },
        },
        h(Gear),
      ),
    ),
    h(
      PopoverContent,
      {
        variant: "menu",
        side: "right",
        align: "end",
        sideOffset: 20,
        avoidCollisions: false,
        collisionPadding: 8,
        "aria-label": t("settings"),
        style: {
          width: "min(232px,43vw)",
          maxWidth: "calc(100vw - 16px)",
          padding: 12,
          fontSize: 12,
          lineHeight: "17px",
        },
      },
      h("strong", { style: { fontSize: 13 } }, t("settings")),
      h(LanguageMenu, { t, prefs, save }),
      group("mode", t("style"), [
        ["used", t("used")],
        ["remaining", t("remaining")],
      ]),
    ),
  );
}
// Validate the gateway boundary before updating the last successful reading.
function validTime(value) {
  return Number.isFinite(value) && Number.isFinite(new Date(value).getTime());
}
async function requestUsage(ctx) {
  const data = await ctx.rest("/usage", { method: "GET", timeoutMs: 20000 });
  const items = keys.map((key) => data?.windows?.[key]).filter((item) => item != null);
  if (
    !validTime(data?.at) ||
    (data.plan != null && typeof data.plan !== "string") ||
    !items.length ||
    items.some(
      ({ used, reset }) =>
        !Number.isFinite(used) || used < 0 || used > 100 || (reset != null && !validTime(reset)),
    )
  ) {
    throw Error("Invalid Codex quota response");
  }
  return data;
}
function readPreferences(storage) {
  const saved = storage.get("preferences", null);
  return {
    lang: ["zh", "zh-hant", "en"].includes(saved?.lang) ? saved.lang : "auto",
    mode: saved?.mode === "remaining" ? "remaining" : "used",
  };
}
function Monitor({ ctx }) {
  const follow = usePluginI18n(id),
    profile = useValue(host.state.profile),
    connection = useValue(host.state.connectionId);
  const [settings, setSettings] = useState(false);
  const [prefs, setPrefs] = useState(() => readPreferences(ctx.storage));
  const save = (next) => {
    ctx.storage.set("preferences", next);
    setPrefs(next);
  };
  const remaining = prefs.mode === "remaining";
  const t = (key) => {
    const k = remaining && key === "title" ? "left" : key;
    return messages[prefs.lang]?.[k] ?? follow(k);
  };
  const [now, setNow] = useState(Date.now);
  const q = useQuery({
    queryKey: [id, connection, profile],
    gcTime: 0,
    retry: false,
    staleTime: 0,
    refetchInterval: 60000,
    refetchIntervalInBackground: false,
    refetchOnWindowFocus: false,
    queryFn: () => requestUsage(ctx),
  });
  const refresh = q.refetch;
  useEffect(() => {
    // Events also arrive when Desktop is hidden. In that case refresh on return.
    const update = () => {
      if (document.hidden) return;
      setNow(Date.now());
      void refresh({ cancelRefetch: false });
    };
    const off = host.onEvent("message.complete", update);
    const tick = setInterval(() => {
      if (!document.hidden) setNow(Date.now());
    }, 15000);
    window.addEventListener("focus", update);
    return () => {
      clearInterval(tick);
      off();
      window.removeEventListener("focus", update);
    };
  }, [refresh, profile, connection]);
  const data = q.data,
    failed = q.isError || q.isPaused,
    windows = data?.windows || {};
  const stamp = data ? t("at") + " " + localTime(data.at) : "";
  const status = failed ? [t("error"), stamp].filter(Boolean).join(" · ") : stamp || t("waiting");
  return h(
    Popover,
    {
      onOpenChange: (open) => {
        if (!open) setSettings(false);
      },
    },
    h(
      PopoverTrigger,
      { asChild: true },
      h(
        "button",
        {
          type: "button",
          title: t("title") + " · " + status,
          className: "hover:bg-(--chrome-action-hover)",
          style: {
            display: "inline-flex",
            height: "100%",
            alignItems: "center",
            gap: 11,
            padding: "0 7px",
            whiteSpace: "nowrap",
            fontSize: 12,
            fontVariantNumeric: "tabular-nums",
            cursor: "pointer",
          },
        },
        h(
          "svg",
          {
            width: 14,
            height: 14,
            viewBox: "0 0 24 24",
            fill: "currentColor",
            fillRule: "evenodd",
            role: "img",
            "aria-label": "OpenAI",
            style: failed ? { color: "#96989b", opacity: 0.72 } : {},
          },
          h("path", { d: mark }),
        ),
        ...keys.map((k) =>
          h(
            "span",
            { key: k, style: { color: color(windows[k]?.used) } },
            `${k} ${percent(amount(windows[k]?.used, remaining))}`,
          ),
        ),
      ),
    ),
    h(
      PopoverContent,
      {
        side: "top",
        align: "end",
        collisionPadding: {
          right: Math.min(232, window.innerWidth * 0.43) + 14,
          left: 8,
          top: 8,
          bottom: 8,
        },
        sideOffset: 6,
        "aria-label": t("title"),
        style: {
          width: "min(268px,calc(57vw - 28px))",
          maxWidth: "calc(100vw - 16px)",
          padding: "10px 13px 7px",
          fontSize: 12,
          lineHeight: 1.4,
          fontVariantNumeric: "tabular-nums",
        },
      },
      h(
        "div",
        { style: { ...row, marginBottom: 9 } },
        h(
          "div",
          null,
          h("strong", { style: { fontSize: 13 } }, t("title")),
          h("span", { style: { color: muted, fontSize: 11, marginLeft: 7 } }, data?.plan || ""),
        ),
        h(
          "button",
          {
            type: "button",
            disabled: q.isFetching,
            title: t("refresh"),
            "aria-label": t("refresh"),
            onClick: () => refresh({ cancelRefetch: false }),
            style: { fontSize: 16, padding: "2px 5px", cursor: "pointer" },
          },
          "↻",
        ),
      ),
      h(
        "div",
        { style: { display: "grid", gap: 17 } },
        ...keys.map((k, i) =>
          h(Gauge, {
            key: k + prefs.mode,
            remaining,
            label: t(i ? "week" : "short"),
            item: windows[k],
            now,
            t,
          }),
        ),
      ),
      h(
        "div",
        {
          style: {
            ...row,
            color: failed ? "#dc3636" : muted,
            borderTop: "1px solid var(--ui-stroke-secondary)",
            marginTop: 10,
            paddingTop: 4,
            fontSize: 11,
          },
        },
        h("span", null, q.isFetching ? t("sync") : status),
        h(Settings, { t, prefs, save, open: settings, onOpenChange: setSettings }),
      ),
    ),
  );
}
export default {
  id,
  name: "Codex Monitor",
  register(ctx) {
    ctx.i18n.register(messages);
    ctx.register({
      id: "quota",
      area: "statusBar.right",
      order: 130,
      render: () => h(Monitor, { ctx }),
    });
  },
};
