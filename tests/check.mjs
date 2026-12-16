// Node 22.15+; load the complete ESM plugin without a desktop process.
import assert from "node:assert/strict";
import test from "node:test";
import { registerHooks } from "node:module";

const sdk = `
export const host={state:{},onEvent:globalThis.subscribe}
export const useQuery=options=>{globalThis.query=options;return globalThis.result}
export const useValue=()=>null, usePluginI18n=()=>key=>globalThis.catalog.en[key]
export const Popover='root',PopoverTrigger='trigger',PopoverContent='content'`;
const react = `
export const createElement=(tag,props,...children)=>({tag,props,children})
export const useState=x=>[typeof x==='function'?x():x,()=>{}]
export const useEffect=fn=>{globalThis.cleanup=fn()}`;
const hooks = registerHooks({
  resolve(name, context, next) {
    const source = name === "react" ? react : name === "@hermes/plugin-sdk" ? sdk : null;
    if (source)
      return { url: "data:text/javascript," + encodeURIComponent(source), shortCircuit: true };
    return next(name, context);
  },
});
let onMessage,
  focus,
  off = false,
  calls = 0,
  visible = true;
const tick = globalThis.setInterval;

let interval;
const events = [];
globalThis.subscribe = (event, fn) => {
  events.push(event);
  onMessage = fn;
  return () => {
    off = true;
  };
};
globalThis.window = {
  innerWidth: 1000,
  matchMedia: () => ({ matches: false }),
  addEventListener: (k, f) => {
    if (k === "focus") focus = f;
  },
  removeEventListener: (k, f) => {
    if (f === focus) focus = null;
  },
};
globalThis.document = {
  get visibilityState() {
    return visible ? "visible" : "hidden";
  },
  get hidden() {
    return !visible;
  },
};
const { default: plugin } = await import("../desktop/plugin.js");
hooks.deregister();
let entry,
  prefs = { lang: "auto", mode: "used" },
  snapshot;
const ctx = {
  storage: {
    get: () => prefs,
    set: (_, x) => {
      prefs = x;
    },
  },
  i18n: {
    register: (m) => {
      globalThis.catalog = m;
    },
  },
  register: (x) => {
    entry = x;
  },
  rest: async () => snapshot,
};
plugin.register(ctx);
function render(failed = false) {
  const component = entry.render();
  globalThis.result = {
    refetch: () => {
      calls++;
    },
    isError: failed,
    data: snapshot,
  };
  globalThis.setInterval = (fn, ms) => {
    interval = tick(fn, ms);
    interval.unref();
    return interval;
  };
  try {
    return component.tag(component.props);
  } finally {
    globalThis.setInterval = tick;
  }
}
const example = () => ({ at: Date.now(), windows: { "5h": { used: 63 }, "7d": { used: 0 } } });

test("reject a malformed response instead of drawing invalid percentages", async () => {
  snapshot = example();
  render();
  globalThis.cleanup();
  assert.equal((await globalThis.query.queryFn()).windows["7d"].used, 0);
  for (const invalid of [{ at: 1e40 }, { windows: { "5h": { used: 101 } } }, { plan: {} }]) {
    snapshot = { ...example(), ...invalid };
    await assert.rejects(globalThis.query.queryFn());
  }
});
test("hidden background events defer to focus; cleanup removes all listeners", () => {
  snapshot = example();
  render();
  const q = globalThis.query;
  try {
    assert.equal(q.refetchInterval, 60000);
    assert.equal(q.refetchIntervalInBackground, false);
    assert.ok(events.includes("message.complete"));
    off = false;
    visible = false;
    onMessage();
    assert.equal(calls, 0);
    visible = true;
    focus();
    assert.equal(calls, 1);
    onMessage();
    assert.equal(calls, 2);
  } finally {
    globalThis.cleanup();
    visible = true;
  }
  assert.equal(focus, null);
  assert.ok(off);
  assert.equal(interval._destroyed, true);
});
test("bad saved preferences never crash the status bar", () => {
  prefs = null;
  snapshot = example();
  try {
    assert.ok(render());
  } finally {
    prefs = { lang: "auto", mode: "used" };
    globalThis.cleanup();
  }
});
// Exercise the real view components through the registered status-bar entry.
function expand(node) {
  if (!node || typeof node !== "object") return node;
  if (typeof node.tag === "function") return expand(node.tag(node.props));
  return { ...node, children: node.children.map(expand) };
}
function view(options = {}, data = example(), failed = false) {
  prefs = options;
  snapshot = data;
  try {
    return expand(render(failed));
  } finally {
    globalThis.cleanup();
  }
}
function text(node) {
  return typeof node === "object" && node ? node.children.map(text).join(" ") : String(node ?? "");
}
function find(node, predicate) {
  if (!node || typeof node !== "object") return;
  if (predicate(node)) return node;
  for (const child of node.children) {
    const match = find(child, predicate);
    if (match) return match;
  }
}
function bar(node) {
  return find(node, (n) => n.props?.role === "progressbar").children[0];
}
for (const mode of ["used", "remaining"])
  test(mode + " percentage, direction and animation", () => {
    const root = view({ mode });
    const fill = bar(root),
      style = fill.props.style;
    const remaining = mode === "remaining",
      width = remaining ? "37%" : "63%";
    assert.equal(style.transformOrigin, "left");
    assert.equal(style.marginLeft, 0);
    assert.equal(style.width, width);
    let frames;
    fill.props.ref({
      dataset: {},
      animate: (k) => {
        frames = k;
      },
    });
    assert.deepEqual(frames, [{ width: remaining ? "100%" : "0%" }, { width }]);
    assert.ok(text(root).includes("5h " + width));
    assert.ok(text(root).includes(remaining ? "7d 100%" : "7d 0%"));
  });
test("alerts follow consumption in both modes", () => {
  for (const [n, c] of [
    [0, "#0053fd"],
    [49, "#0053fd"],
    [50, "#edb600"],
    [89, "#edb600"],
    [90, "#dc3636"],
    [100, "#dc3636"],
  ]) {
    const data = example();
    data.windows["5h"].used = n;
    for (const mode of ["used", "remaining"]) {
      const root = view({ mode }, data);
      assert.equal(bar(root).props.style.background, c);
      assert.equal(
        root.children[0].children[0].children[1].props.style.color,
        n < 50 ? "inherit" : c,
      );
      if (n === 100 && mode === "remaining") assert.equal(bar(root).props.style.width, "0%");
    }
  }
});
test("three translations, fallback and settings persistence", () => {
  for (const [lang, title] of [
    ["zh", "Codex 已用额度"],
    ["zh-hant", "Codex 已用額度"],
    ["en", "Codex usage"],
    ["auto", "Codex usage"],
  ]) {
    assert.ok(text(view({ lang })).includes(title));
  }
  for (const dict of Object.values(globalThis.catalog))
    assert.deepEqual(Object.keys(dict), Object.keys(globalThis.catalog.en));
  const root = view({ lang: "zh", mode: "used" });
  find(root, (n) => n.tag === "button" && text(n).trim() === "English").props.onClick();
  assert.deepEqual(prefs, { lang: "en", mode: "used" });
});
test("missing window is not zero, stale reading remains visible", () => {
  const data = example();
  delete data.windows["7d"];
  const root = view({}, data, true);
  assert.match(text(root), /7d —/);
  assert.match(text(root), /5h 63%/);
  assert.match(text(root), /Sync failed/);
});
test("local time and countdown near reset", () => {
  const before = process.env.TZ;
  try {
    for (const zone of ["Asia/Shanghai", "America/New_York"]) {
      process.env.TZ = zone;
      const data = example();
      data.windows["5h"].reset = Date.now() + 30000;
      const formatted = new Date(data.at).toLocaleTimeString(undefined, {
        hour: "2-digit",
        minute: "2-digit",
      });
      assert.ok(text(view({}, data)).includes(formatted));
      assert.match(text(view({}, data)), /<1 min/);
      data.windows["5h"].reset = Date.now() - 1;
      assert.match(text(view({}, data)), /Reset pending/);
    }
  } finally {
    if (before === undefined) delete process.env.TZ;
    else process.env.TZ = before;
  }
});
