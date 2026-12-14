// Chụp 8 màn hình chính của TechCare cho báo cáo (Hình 4.1–4.8).
// Cần: front-end chạy ở http://localhost:5173, back-end đang chạy, Microsoft Edge.
//   node docs/report/anh_giao_dien/chup_man_hinh.mjs [frontendUrl] [backendUrl]
// Ảnh PNG được lưu cùng thư mục với script này.
import { spawn } from "node:child_process";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const WEB = process.argv[2] || "http://localhost:5173";
const API = process.argv[3] || "http://localhost:8081";
const OUT = dirname(fileURLToPath(import.meta.url));
const EDGE = "C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe";
const PORT = 9339;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

const login = async (email) => {
  const r = await fetch(`${API}/api/auth/login`, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ email, password: "123456" }) });
  if (!r.ok) throw new Error(`login ${email}: ${r.status}`);
  return r.json();
};

// Chọn giá trị cho <select>/<textarea> do React quản lý
const setValue = (sel, value) => `(() => {
  const el = document.querySelector(${JSON.stringify(sel)});
  if (!el) return 'missing ${sel}';
  const proto = el.tagName === 'SELECT' ? HTMLSelectElement.prototype : el.tagName === 'TEXTAREA' ? HTMLTextAreaElement.prototype : HTMLInputElement.prototype;
  Object.getOwnPropertyDescriptor(proto, 'value').set.call(el, ${JSON.stringify(value)});
  el.dispatchEvent(new Event(el.tagName === 'SELECT' ? 'change' : 'input', { bubbles: true }));
  return 'ok';
})()`;
const clickText = (text) => `(() => {
  const b = [...document.querySelectorAll('button')].find(x => x.textContent.trim().includes(${JSON.stringify(text)}));
  if (!b) return 'missing button ${text}'; b.click(); return 'ok';
})()`;

const SHOTS = [
  { file: "01_dang_nhap.png", user: null, path: "/login" },
  { file: "02_thiet_bi_khach_hang.png", user: "khach2@gmail.com", path: "/customer/devices" },
  { file: "03_gui_yeu_cau.png", user: "khach2@gmail.com", path: "/customer/requests",
    steps: [clickText("Gửi yêu cầu mới"), "WAIT", setValue("#deviceId", "4"), setValue("#severity", "MEDIUM"),
      setValue("textarea", "Máy in kéo giấy lệch, bản in có vệt mực đen dọc theo mép trái từ hôm qua.")] },
  { file: "04_xem_bao_gia.png", user: "khach1@gmail.com", path: "/customer/requests/3" },
  { file: "05_dashboard.png", user: "tech@techcare.vn", path: "/tech/dashboard", wait: 3500 },
  { file: "06_tra_cuu_phieu.png", user: "tech@techcare.vn", path: "/tech/requests",
    steps: [setValue("#request-category", "1")] },
  { file: "07_lap_bao_gia.png", user: "tech@techcare.vn", path: "/tech/requests/5", height: 1560 },
  { file: "08_danh_muc.png", user: "tech@techcare.vn", path: "/tech/categories" },
];

const profile = mkdtempSync(join(tmpdir(), "techcare-shot-"));
const edge = spawn(EDGE, ["--headless=new", "--disable-gpu", "--hide-scrollbars", `--remote-debugging-port=${PORT}`,
  `--user-data-dir=${profile}`, "--no-first-run", "--window-size=1280,800", "about:blank"], { stdio: "ignore" });

try {
  let target;
  for (let i = 0; i < 40 && !target; i++) {
    await sleep(250);
    try { target = (await (await fetch(`http://127.0.0.1:${PORT}/json/list`)).json()).find((t) => t.type === "page"); } catch {}
  }
  if (!target) throw new Error("Edge không mở được cổng DevTools");
  const ws = new WebSocket(target.webSocketDebuggerUrl);
  await new Promise((r) => ws.addEventListener("open", r, { once: true }));
  let seq = 0; const pending = new Map();
  ws.addEventListener("message", (e) => { const m = JSON.parse(e.data); if (m.id && pending.has(m.id)) { pending.get(m.id)(m); pending.delete(m.id); } });
  const cdp = (method, params = {}) => new Promise((res, rej) => { const id = ++seq; pending.set(id, (m) => m.error ? rej(new Error(method + ": " + m.error.message)) : res(m.result)); ws.send(JSON.stringify({ id, method, params })); });
  const evaluate = async (expr) => (await cdp("Runtime.evaluate", { expression: expr, returnByValue: true })).result.value;
  const go = async (url, wait = 2500) => { await cdp("Page.navigate", { url }); await sleep(wait); };

  await cdp("Page.enable");
  await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: 800, deviceScaleFactor: 2.5, mobile: false });
  await cdp("Emulation.setEmulatedMedia", { features: [{ name: "prefers-reduced-motion", value: "reduce" }, { name: "prefers-color-scheme", value: "light" }] });

  const sessions = {};
  for (const s of SHOTS) {
    await go(`${WEB}/login`, 1200);
    if (s.user) {
      sessions[s.user] ??= await login(s.user);
      const { accessToken, user } = sessions[s.user];
      await evaluate(`localStorage.setItem('techcare_token', ${JSON.stringify(accessToken)}); localStorage.setItem('techcare_user', ${JSON.stringify(JSON.stringify(user))}); 'ok'`);
    } else {
      await evaluate(`localStorage.clear(); 'ok'`);
    }
    await cdp("Emulation.setDeviceMetricsOverride", { width: 1280, height: s.height || 800, deviceScaleFactor: 2.5, mobile: false });
    await go(WEB + s.path, s.wait || 2500);
    for (const step of s.steps || []) {
      if (step === "WAIT") { await sleep(800); continue; }
      const r = await evaluate(step); if (r !== "ok") console.warn(s.file, r);
      await sleep(900);
    }
    await sleep(600);
    const { data } = await cdp("Page.captureScreenshot", { format: "png", captureBeyondViewport: false });
    writeFileSync(join(OUT, s.file), Buffer.from(data, "base64"));
    console.log("saved", s.file);
  }
  ws.close();
} finally {
  edge.kill();
  await sleep(500);
  try { rmSync(profile, { recursive: true, force: true }); } catch {}
}
