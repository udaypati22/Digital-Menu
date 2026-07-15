import React, { useState, useEffect, useCallback, useRef } from "react";
import {
  QrCode, Bell, Droplets, Receipt, UtensilsCrossed, Coffee, IceCream,
  Wine, ChevronLeft, Plus, Minus, ShoppingCart, Clock, CheckCircle2,
  XCircle, Settings, LayoutGrid, RefreshCw, CalendarClock, Lock,
  Trash2, BadgeCheck, TrendingUp, Sparkles, Soup, X, ChevronRight
} from "lucide-react";
import { BarChart, Bar, XAxis, YAxis, ResponsiveContainer, Tooltip, CartesianGrid } from "recharts";

// ---------------------------------------------------------------------------
// Fonts — injected once
// ---------------------------------------------------------------------------
function useFonts() {
  useEffect(() => {
    if (document.getElementById("cn-fonts")) return;
    const link = document.createElement("link");
    link.id = "cn-fonts";
    link.rel = "stylesheet";
    link.href = "https://fonts.googleapis.com/css2?family=Fraunces:opsz,wght@9..144,400;9..144,500;9..144,600;9..144,700&family=Inter:wght@400;500;600;700&family=Space+Mono:wght@400;700&display=swap";
    document.head.appendChild(link);
  }, []);
}

// ---------------------------------------------------------------------------
// Menu — seed data only. Once the admin saves changes, the live menu lives
// in shared storage under "menu-items" and this array is never read again.
// ---------------------------------------------------------------------------
const DEFAULT_MENU = [
  { id: "m1", name: "Paneer Tikka", desc: "Char-grilled cottage cheese, smoked masala", price: 220, category: "Starters", special: true },
  { id: "m2", name: "Chicken Seekh Kebab", desc: "Minced chicken, ginger, charcoal grilled", price: 260, category: "Starters" },
  { id: "m3", name: "Veg Spring Rolls", desc: "Crisp pastry, julienned vegetables", price: 180, category: "Starters" },
  { id: "m4", name: "Butter Chicken", desc: "Slow-simmered tomato, cream, butter", price: 320, category: "Main Course", special: true },
  { id: "m5", name: "Dal Makhani", desc: "Black lentils, 12-hour simmer", price: 240, category: "Main Course" },
  { id: "m6", name: "Veg Biryani", desc: "Basmati, saffron, seasonal vegetables", price: 260, category: "Main Course" },
  { id: "m7", name: "Butter Naan", desc: "Tandoor-baked, brushed with ghee", price: 60, category: "Main Course" },
  { id: "m8", name: "Masala Chai", desc: "Hand-ground spice blend", price: 50, category: "Beverages" },
  { id: "m9", name: "Cold Coffee", desc: "Slow-brewed, whipped cold", price: 120, category: "Beverages" },
  { id: "m10", name: "Fresh Lime Soda", desc: "Sweet, salt, or mixed", price: 90, category: "Beverages" },
  { id: "m11", name: "Gulab Jamun", desc: "Two pieces, cardamom syrup", price: 90, category: "Desserts" },
  { id: "m12", name: "Chocolate Brownie", desc: "Warm, molten centre", price: 150, category: "Desserts", special: true },
];
const CATEGORY_ICONS = { Starters: Soup, "Main Course": UtensilsCrossed, Beverages: Coffee, Desserts: IceCream };
const DEFAULT_CATEGORY_ICON = UtensilsCrossed;
function iconFor(cat) { return CATEGORY_ICONS[cat] || DEFAULT_CATEGORY_ICON; }
function makeItemId() { return "i" + Math.random().toString(36).slice(2, 9); }

const ADMIN_PIN = "1234";
const SETTINGS_PIN = "9999"; // extra layer just for the Settings tab (logo, name, table count)
const VENDOR_PIN = "7788"; // yours only — controls the billing/subscription tab. The cafe never sees this.
const DEFAULT_SUBSCRIPTION = { active: true, plan: "Monthly", amount: 999, nextDueDate: "", contactName: "", contactPhone: "", contactUpi: "", paymentLog: [] };

function daysUntil(dateStr) {
  if (!dateStr) return null;
  const due = new Date(dateStr + "T00:00:00");
  const now = new Date();
  now.setHours(0, 0, 0, 0);
  return Math.round((due - now) / 86400000);
}
function addDays(dateStr, days) {
  const base = dateStr ? new Date(dateStr + "T00:00:00") : new Date();
  base.setDate(base.getDate() + days);
  return base.toISOString().slice(0, 10);
}
const DEFAULT_TABLE_COUNT = 12;
const RUPEE = "₹";

// ---------------------------------------------------------------------------
// Storage helpers
// ---------------------------------------------------------------------------
async function getShared(key, fallback) {
  try {
    const res = await window.storage.get(key, true);
    return res ? JSON.parse(res.value) : fallback;
  } catch { return fallback; }
}
async function setShared(key, value) {
  try { await window.storage.set(key, JSON.stringify(value), true); }
  catch (e) { console.error("storage set failed", e); }
}

function emptyTable(num) {
  return {
    table: num,
    items: [],
    requests: { water: null, tissue: null, waiter: null, billRequested: null },
    booking: null,
    paid: false,
    notes: "",
    updatedAt: Date.now(),
  };
}
function tableTotal(t) { return t.items.reduce((s, i) => s + i.price * i.qty, 0); }
function timeAgo(ts) {
  if (!ts) return "";
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  return `${Math.floor(m / 60)}h ago`;
}

// ---------------------------------------------------------------------------
// Shared visual atoms
// ---------------------------------------------------------------------------
function GlobalStyle() {
  return (
    <style>{`
      @keyframes cnFadeUp { from { opacity:0; transform: translateY(10px);} to { opacity:1; transform: translateY(0);} }
      @keyframes cnPulse { 0%,100% { opacity:1; } 50% { opacity:.45; } }
      @keyframes cnSlideUp { from { transform: translateY(120%); } to { transform: translateY(0); } }
      @keyframes cnPop { 0% { transform: scale(.85); opacity:0; } 60% { transform: scale(1.05); } 100% { transform: scale(1); opacity:1; } }
      .cn-stagger > * { animation: cnFadeUp .5s ease both; }
      .cn-serif { font-family: 'Fraunces', serif; }
      .cn-mono { font-family: 'Space Mono', monospace; }
      .cn-leader { flex: 1; margin: 0 8px; border-bottom: 1.5px dotted #C9BE9E; height: 0; position: relative; top: -4px; }
      .cn-dot-pulse { animation: cnPulse 1.6s ease-in-out infinite; }
      .cn-shell { max-width: 480px; margin: 0 auto; }
      @media (min-width: 860px) { .cn-shell { max-width: 640px; } }
      .cn-safe-top { padding-top: env(safe-area-inset-top, 0px); }
      .cn-safe-bottom { padding-bottom: env(safe-area-inset-bottom, 0px); }
      @media (max-width: 380px) { .cn-shell { max-width: 100%; } }
    `}</style>
  );
}

function TableSeal({ n, size = 44 }) {
  return (
    <div
      className="cn-mono flex items-center justify-center rounded-full shrink-0"
      style={{
        width: size, height: size, background: "radial-gradient(circle at 35% 30%, #D9AE55, #B3812A)",
        color: "#2A1D06", fontWeight: 700, fontSize: size * 0.32,
        boxShadow: "inset 0 0 0 2px rgba(255,255,255,.25), 0 2px 6px rgba(0,0,0,.25)",
      }}
    >
      {n}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Root
// ---------------------------------------------------------------------------
export default function App() {
  useFonts();
  const [view, setView] = useState("landing");
  const [tableNum, setTableNum] = useState(null);
  const [config, setConfig] = useState({ name: "Amber & Oak", tableCount: DEFAULT_TABLE_COUNT, baseUrl: "", logo: "", subscription: { ...DEFAULT_SUBSCRIPTION, nextDueDate: addDays(null, 30) } });
  const [menu, setMenu] = useState(DEFAULT_MENU);
  const [menuLoaded, setMenuLoaded] = useState(false);

  useEffect(() => {
    (async () => {
      const cfg = await getShared("cafe-config", null);
      if (cfg) {
        setConfig((prev) => ({
          ...prev,
          ...cfg,
          subscription: { ...DEFAULT_SUBSCRIPTION, ...prev.subscription, ...(cfg.subscription || {}) },
        }));
      }

      let m = await getShared("menu-items", null);
      if (!m || !m.length) {
        m = DEFAULT_MENU;
        await setShared("menu-items", m); // seed shared storage the first time
      }
      setMenu(m);
      setMenuLoaded(true);

      const params = new URLSearchParams(window.location.search);
      const t = params.get("table");
      if (t && !Number.isNaN(parseInt(t, 10))) {
        setTableNum(parseInt(t, 10));
        setView("customer");
      }
    })();
  }, []);

  return (
    <div className="min-h-screen" style={{ background: "#FAF6EC", color: "#1B1712", fontFamily: "'Inter', sans-serif" }}>
      <GlobalStyle />
      {view === "landing" && <Landing config={config} onCustomer={(n) => { setTableNum(n); setView("customer"); }} onAdmin={() => setView("admin")} />}
      {view === "customer" && tableNum && <CustomerView tableNum={tableNum} config={config} menu={menu} menuLoaded={menuLoaded} onExit={() => { setView("landing"); setTableNum(null); }} />}
      {view === "admin" && <AdminGate config={config} setConfig={setConfig} menu={menu} setMenu={setMenu} onExit={() => setView("landing")} />}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Landing
// ---------------------------------------------------------------------------
function Landing({ config, onCustomer, onAdmin }) {
  const [pick, setPick] = useState(1);
  return (
    <div className="min-h-screen flex flex-col items-center justify-center px-6" style={{ background: "radial-gradient(circle at 50% -10%, #241E15, #1B1712 60%)" }}>
      <div style={{ animation: "cnFadeUp .6s ease both" }} className="flex flex-col items-center text-center max-w-sm">
        <div className="w-16 h-16 rounded-full flex items-center justify-center mb-6 overflow-hidden" style={{ background: config.logo ? "#FFFDF8" : "linear-gradient(135deg,#D9AE55,#8F6A22)", boxShadow: "0 8px 24px rgba(201,154,60,.35)" }}>
          {config.logo ? <img src={config.logo} alt={config.name} className="w-full h-full object-cover" /> : <Sparkles size={24} color="#1B1712" strokeWidth={1.5} />}
        </div>
        <h1 className="cn-serif text-4xl mb-2" style={{ color: "#FAF6EC", fontWeight: 600 }}>{config.name}</h1>
        <div className="w-10 h-px mb-4" style={{ background: "#C89A3C" }} />
        <p className="text-sm mb-10" style={{ color: "#B7ADA0" }}>Scan the code on your table to order. Preview it here first.</p>

        <div className="w-full rounded-2xl p-6" style={{ background: "#FAF6EC", boxShadow: "0 20px 50px rgba(0,0,0,.35)" }}>
          <div className="text-[11px] uppercase tracking-[0.15em] mb-3 font-semibold" style={{ color: "#8F6A22" }}>Preview as a guest</div>
          <div className="flex items-center gap-2">
            <select value={pick} onChange={(e) => setPick(parseInt(e.target.value, 10))} className="flex-1 rounded-lg px-3 py-3 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }}>
              {Array.from({ length: config.tableCount }, (_, i) => i + 1).map((n) => <option key={n} value={n}>Table {n}</option>)}
            </select>
            <button onClick={() => onCustomer(pick)} className="rounded-lg px-5 py-3 text-sm font-semibold text-white transition-transform hover:scale-[1.03] active:scale-95" style={{ background: "#1B1712" }}>
              Open menu
            </button>
          </div>
        </div>

        <button onClick={onAdmin} className="mt-8 text-xs" style={{ color: "#8B8375" }}>Staff / admin dashboard <ChevronRight size={11} className="inline" /></button>
      </div>
    </div>
  );
}

// ---------------------------------------------------------------------------
// Customer view
// ---------------------------------------------------------------------------
function CustomerView({ tableNum, config, menu, menuLoaded, onExit }) {
  const categories = [...new Set(menu.map((m) => m.category))];
  const [tab, setTab] = useState("menu");
  const [activeCat, setActiveCat] = useState(categories[0] || "");
  const [table, setTable] = useState(emptyTable(tableNum));
  const [cart, setCart] = useState({});
  const [toast, setToast] = useState(null);
  const [orderNote, setOrderNote] = useState("");
  const [noteOpen, setNoteOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [stats, setStats] = useState({});
  const [splitOpen, setSplitOpen] = useState(false);
  const [splitCount, setSplitCount] = useState(2);
  const key = `table-${tableNum}`;
  const pollRef = useRef(null);

  // Keep the selected category valid if the menu changes underneath us
  useEffect(() => {
    if (categories.length && !categories.includes(activeCat)) setActiveCat(categories[0]);
  }, [menu]); // eslint-disable-line react-hooks/exhaustive-deps

  const refresh = useCallback(async () => setTable(await getShared(key, emptyTable(tableNum))), [key, tableNum]);
  useEffect(() => { refresh(); pollRef.current = setInterval(refresh, 5000); return () => clearInterval(pollRef.current); }, [refresh]);
  useEffect(() => { getShared("item-stats", {}).then(setStats); }, []);

  function showToast(msg) { setToast(msg); setTimeout(() => setToast(null), 2200); }
  function addToCart(id, delta) {
    setCart((c) => { const next = { ...c, [id]: Math.max(0, (c[id] || 0) + delta) }; if (!next[id]) delete next[id]; return next; });
  }
  const cartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const cartTotal = Object.entries(cart).reduce((s, [id, qty]) => s + (menu.find((m) => m.id === id)?.price || 0) * qty, 0);

  async function placeOrder() {
    if (!cartCount) return;
    const fresh = await getShared(key, emptyTable(tableNum));
    const newItems = [...fresh.items];
    Object.entries(cart).forEach(([id, qty]) => {
      const mi = menu.find((m) => m.id === id);
      const existing = newItems.find((i) => i.id === id && i.status === "ordered");
      if (existing) existing.qty += qty; else newItems.push({ id, name: mi.name, price: mi.price, qty, status: "ordered" });
    });
    const updated = { ...fresh, items: newItems, notes: orderNote.trim() || fresh.notes || "", updatedAt: Date.now() };
    await setShared(key, updated); setTable(updated); setCart({}); setOrderNote(""); setNoteOpen(false);
    showToast("Sent to the kitchen"); setTab("order");

    // bump popularity stats (best-effort, doesn't block the order)
    getShared("item-stats", {}).then((s) => {
      const next = { ...s };
      Object.entries(cart).forEach(([id, qty]) => { next[id] = (next[id] || 0) + qty; });
      setShared("item-stats", next);
    });
  }
  async function sendRequest(type) {
    const fresh = await getShared(key, emptyTable(tableNum));
    const updated = { ...fresh, requests: { ...fresh.requests, [type]: Date.now() }, updatedAt: Date.now() };
    await setShared(key, updated); setTable(updated);
    showToast({ water: "Water bottle requested", tissue: "Tissue requested", waiter: "Waiter on the way", billRequested: "Bill requested" }[type]);
  }
  async function submitBooking(booking) {
    const fresh = await getShared(key, emptyTable(tableNum));
    const updated = { ...fresh, booking: { ...booking, at: Date.now() }, updatedAt: Date.now() };
    await setShared(key, updated); setTable(updated); showToast("Booking request sent");
  }

  const total = tableTotal(table);

  return (
    <div className="min-h-screen pb-28 cn-shell">
      <div className="sticky top-0 z-20 px-5 py-4 flex items-center justify-between cn-safe-top" style={{ background: "rgba(27,23,18,.92)", backdropFilter: "blur(10px)" }}>
        <button onClick={onExit} style={{ color: "#B7ADA0" }}><ChevronLeft size={20} /></button>
        <div className="flex items-center gap-2.5">
          {config.logo && (
            <div className="rounded-full overflow-hidden shrink-0" style={{ width: 30, height: 30, background: "#FFFDF8" }}>
              <img src={config.logo} alt={config.name} className="w-full h-full object-cover" />
            </div>
          )}
          <TableSeal n={tableNum} size={30} />
          <div>
            <div className="cn-serif text-sm" style={{ color: "#FAF6EC", fontWeight: 600 }}>{config.name}</div>
            <div className="text-[10px] cn-mono tracking-widest" style={{ color: "#C89A3C" }}>TABLE {tableNum}</div>
          </div>
        </div>
        <div className="w-5" />
      </div>

      {toast && (
        <div className="fixed left-1/2 -translate-x-1/2 z-30 text-white text-xs px-4 py-2.5 rounded-full" style={{ top: 72, background: "#1B1712", animation: "cnPop .3s ease" }}>
          {toast}
        </div>
      )}

      <div className="flex sticky z-10" style={{ top: 60, background: "#FAF6EC", borderBottom: "1px solid #E8DFC9" }}>
        {[{ id: "menu", label: "Menu" }, { id: "order", label: `Order${table.items.length ? ` · ${table.items.length}` : ""}` }, { id: "help", label: "Requests" }].map((t) => (
          <button key={t.id} onClick={() => setTab(t.id)} className="flex-1 py-3.5 text-xs font-semibold tracking-wide relative"
            style={{ color: tab === t.id ? "#1B1712" : "#B7ADA0" }}>
            {t.label}
            {tab === t.id && <span style={{ position: "absolute", left: "30%", right: "30%", bottom: 0, height: 2, background: "#C89A3C" }} />}
          </button>
        ))}
      </div>

      {tab === "menu" && (
        <div>
          {!menuLoaded ? (
            <div className="px-5 py-16 text-center text-sm" style={{ color: "#B7ADA0" }}>Loading menu…</div>
          ) : menu.length === 0 ? (
            <EmptyState icon={UtensilsCrossed} text="The menu is empty right now — check back shortly." />
          ) : (
          <>
          <div className="px-5 pt-3">
            <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search the menu…"
              className="w-full rounded-full px-4 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
          </div>

          {!search.trim() && (
            <div className="flex gap-2 px-5 py-3 overflow-x-auto" style={{ scrollbarWidth: "none" }}>
              {categories.map((cat) => {
                const Icon = iconFor(cat);
                const active = activeCat === cat;
                return (
                  <button key={cat} onClick={() => setActiveCat(cat)} className="flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors"
                    style={{ background: active ? "#1B1712" : "#FFFDF8", color: active ? "#FAF6EC" : "#5A5346", border: "1px solid " + (active ? "#1B1712" : "#E8DFC9") }}>
                    <Icon size={13} /> {cat}
                  </button>
                );
              })}
            </div>
          )}

          <div className="px-5 pb-4 pt-3 cn-stagger">
            {(() => {
              const q = search.trim().toLowerCase();
              const shown = q
                ? menu.filter((m) => m.name.toLowerCase().includes(q) || (m.desc || "").toLowerCase().includes(q))
                : menu.filter((m) => m.category === activeCat);
              const popularIds = Object.entries(stats).sort((a, b) => b[1] - a[1]).slice(0, 3).map(([id]) => id);
              if (q && shown.length === 0) {
                return <EmptyState icon={UtensilsCrossed} text={`No dishes matching "${search}".`} />;
              }
              return shown.map((item, idx) => (
                <div key={item.id} style={{ animationDelay: `${idx * 0.05}s`, borderBottom: "1px solid #EFE9D8" }} className="py-4 flex flex-col gap-2">
                  <div className="flex gap-3">
                    {item.image && (
                      <div className="rounded-xl overflow-hidden shrink-0" style={{ width: 56, height: 56, background: "#F0EBDD" }}>
                        <img src={item.image} alt={item.name} className="w-full h-full object-cover" />
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-baseline">
                        <span className="cn-serif text-[17px] flex items-center gap-1.5 flex-wrap" style={{ fontWeight: 500 }}>
                          {item.name}
                          {item.special && <span className="cn-mono text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: "#C89A3C", color: "#1B1712", fontWeight: 700 }}>CHEF'S</span>}
                          {!item.special && popularIds.includes(item.id) && stats[item.id] > 0 && <span className="cn-mono text-[9px] px-1.5 py-0.5 rounded-full" style={{ background: "#6B8A6E", color: "#FAF6EC", fontWeight: 700 }}>POPULAR</span>}
                        </span>
                        <span className="cn-leader" />
                        <span className="cn-mono text-sm" style={{ color: "#5A5346" }}>{RUPEE}{item.price}</span>
                      </div>
                      <div className="flex items-center justify-between mt-1">
                        <span className="text-xs" style={{ color: "#9C9584" }}>{item.desc}</span>
                        {cart[item.id] ? (
                          <div className="flex items-center gap-2 shrink-0 ml-3">
                            <button onClick={() => addToCart(item.id, -1)} className="w-8 h-8 rounded-full flex items-center justify-center" style={{ border: "1px solid #E8DFC9" }}><Minus size={12} /></button>
                            <span className="cn-mono text-sm w-4 text-center">{cart[item.id]}</span>
                            <button onClick={() => addToCart(item.id, 1)} className="w-8 h-8 rounded-full flex items-center justify-center text-white" style={{ background: "#1B1712" }}><Plus size={12} /></button>
                          </div>
                        ) : (
                          <button onClick={() => addToCart(item.id, 1)} className="text-[11px] font-semibold rounded-full px-3 py-1.5 shrink-0 ml-3 transition-transform hover:scale-105" style={{ border: "1px solid #C89A3C", color: "#8F6A22" }}>
                            ADD
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ));
            })()}
          </div>
          </>
          )}
        </div>
      )}

      {tab === "order" && (
        <div className="px-5 py-5">
          {table.items.length === 0 ? (
            <EmptyState icon={Receipt} text="Nothing ordered yet — browse the menu and add a dish." />
          ) : (
            <div className="rounded-2xl overflow-hidden" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
              <div className="px-5 py-3.5 flex items-center justify-between" style={{ borderBottom: "1px dashed #D9CFAE" }}>
                <span className="cn-mono text-[11px] tracking-widest" style={{ color: "#9C9584" }}>ORDER CHIT</span>
                <TableSeal n={tableNum} size={26} />
              </div>
              {table.items.map((i, idx) => (
                <div key={idx} className="flex items-center justify-between px-5 py-3" style={{ borderBottom: "1px solid #F2EDDD" }}>
                  <div className="flex items-center gap-2.5">
                    {i.status === "served" ? <CheckCircle2 size={15} color="#6B8A6E" /> : <Clock size={15} color="#C89A3C" className="cn-dot-pulse" />}
                    <div>
                      <div className="text-sm">{i.name} <span style={{ color: "#B7ADA0" }}>×{i.qty}</span></div>
                      <div className="cn-mono text-[9px] uppercase tracking-wider" style={{ color: "#B7ADA0" }}>{i.status}</div>
                    </div>
                  </div>
                  <span className="cn-mono text-sm">{RUPEE}{i.price * i.qty}</span>
                </div>
              ))}
              {table.notes && (
                <div className="px-5 py-2.5 text-xs flex items-start gap-2" style={{ borderBottom: "1px solid #F2EDDD", background: "#FAF6EC", color: "#8F6A22" }}>
                  <Receipt size={12} className="mt-0.5 shrink-0" /> "{table.notes}"
                </div>
              )}
              <div className="flex items-center justify-between px-5 py-4" style={{ background: "#1B1712" }}>
                <span className="cn-serif text-white text-base">Total</span>
                <span className="cn-mono text-white text-base">{RUPEE}{total}</span>
              </div>
            </div>
          )}
          {table.requests.billRequested && (
            <div className="mt-4 flex items-center gap-2 text-xs px-4 py-3 rounded-xl" style={{ background: "#C89A3C1A", color: "#8F6A22" }}>
              <Receipt size={13} /> Bill requested {timeAgo(table.requests.billRequested)} — a server will bring it over.
            </div>
          )}
          {table.items.length > 0 && (
            <div className="mt-4 rounded-2xl overflow-hidden" style={{ border: "1px solid #E8DFC9" }}>
              <button onClick={() => setSplitOpen((o) => !o)} className="w-full flex items-center justify-between px-4 py-3 text-sm font-medium" style={{ background: "#FFFDF8" }}>
                <span>Split the bill</span>
                <ChevronRight size={14} style={{ transform: splitOpen ? "rotate(90deg)" : "none", transition: "transform .2s" }} />
              </button>
              {splitOpen && (
                <div className="px-4 py-3.5 flex items-center justify-between" style={{ background: "#FAF6EC" }}>
                  <div className="flex items-center gap-2">
                    <button onClick={() => setSplitCount((n) => Math.max(2, n - 1))} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }}><Minus size={12} /></button>
                    <span className="cn-mono text-sm w-16 text-center">{splitCount} people</span>
                    <button onClick={() => setSplitCount((n) => n + 1)} className="w-7 h-7 rounded-full flex items-center justify-center" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }}><Plus size={12} /></button>
                  </div>
                  <div className="cn-mono text-sm font-semibold" style={{ color: "#8F6A22" }}>{RUPEE}{Math.ceil(total / splitCount)} / person</div>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {tab === "help" && (
        <div className="px-5 py-5">
          <div className="grid grid-cols-2 gap-3 mb-4">
            <RequestTile icon={Droplets} label="Water bottle" active={table.requests.water} onClick={() => sendRequest("water")} />
            <RequestTile icon={Receipt} label="Tissue papers" active={table.requests.tissue} onClick={() => sendRequest("tissue")} />
            <RequestTile icon={Bell} label="Call waiter" active={table.requests.waiter} onClick={() => sendRequest("waiter")} />
            <RequestTile icon={Wine} label="Request bill" active={table.requests.billRequested} onClick={() => sendRequest("billRequested")} />
          </div>
          <BookingCard booking={table.booking} onSubmit={submitBooking} />
        </div>
      )}

      {cartCount > 0 && tab === "menu" && (
        <div className="fixed bottom-0 left-0 right-0 p-4 cn-shell cn-safe-bottom" style={{ animation: "cnSlideUp .35s cubic-bezier(.2,.9,.3,1.2)" }}>
          {noteOpen && (
            <input value={orderNote} onChange={(e) => setOrderNote(e.target.value)} placeholder="Note for the kitchen (optional) — e.g. no onions"
              className="w-full rounded-xl px-4 py-3 text-sm mb-2" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
          )}
          <div className="flex gap-2">
            <button onClick={() => setNoteOpen((o) => !o)} className="rounded-2xl px-4 flex items-center justify-center shrink-0" style={{ background: noteOpen ? "#C89A3C" : "#FFFDF8", border: "1px solid #E8DFC9" }} title="Add a note">
              <Receipt size={16} color={noteOpen ? "#1B1712" : "#8F6A22"} />
            </button>
            <button onClick={placeOrder} className="flex-1 rounded-2xl py-4 px-5 flex items-center justify-between text-white" style={{ background: "#1B1712", boxShadow: "0 12px 30px rgba(0,0,0,.35)" }}>
              <span className="flex items-center gap-2 text-sm font-semibold"><ShoppingCart size={16} /> {cartCount} item{cartCount > 1 ? "s" : ""}</span>
              <span className="cn-mono text-sm">{RUPEE}{cartTotal} · Place order</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

function EmptyState({ icon: Icon, text }) {
  return (
    <div className="flex flex-col items-center text-center py-16" style={{ color: "#B7ADA0" }}>
      <Icon size={26} strokeWidth={1.3} className="mb-3" />
      <p className="text-sm max-w-[220px]">{text}</p>
    </div>
  );
}

function RequestTile({ icon: Icon, label, active, onClick }) {
  return (
    <button onClick={onClick} className="rounded-2xl p-4 flex flex-col items-start gap-3 text-left transition-transform hover:scale-[1.02]"
      style={{ background: active ? "#6B8A6E14" : "#FFFDF8", border: "1px solid " + (active ? "#6B8A6E" : "#E8DFC9") }}>
      <div className="w-9 h-9 rounded-full flex items-center justify-center" style={{ background: active ? "#6B8A6E" : "#1B1712" }}>
        <Icon size={16} color="#FAF6EC" strokeWidth={1.5} />
      </div>
      <div>
        <div className="text-sm font-medium">{label}</div>
        <div className="text-[10px] cn-mono mt-0.5" style={{ color: active ? "#6B8A6E" : "#B7ADA0" }}>
          {active ? `Sent ${timeAgo(active)}` : "Tap to send"}
        </div>
      </div>
    </button>
  );
}

function BookingCard({ booking, onSubmit }) {
  const [open, setOpen] = useState(false);
  const [time, setTime] = useState("19:00");
  const [guests, setGuests] = useState(2);
  const [name, setName] = useState("");

  if (booking && !open) {
    return (
      <div className="rounded-2xl p-4 flex items-center justify-between" style={{ background: "#6B8A6E14", border: "1px solid #6B8A6E" }}>
        <span className="flex items-center gap-2.5 text-sm" style={{ color: "#4E6650" }}><CalendarClock size={16} /> Booked for {booking.time}, {booking.guests} guests</span>
        <button onClick={() => setOpen(true)} className="text-[11px] underline" style={{ color: "#4E6650" }}>Edit</button>
      </div>
    );
  }
  return (
    <div className="rounded-2xl p-4" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
      <button onClick={() => setOpen((o) => !o)} className="w-full flex items-center justify-between text-sm font-medium">
        <span className="flex items-center gap-2.5"><CalendarClock size={16} /> Book this table this evening</span>
        <ChevronRight size={14} style={{ transform: open ? "rotate(90deg)" : "none", transition: "transform .2s" }} />
      </button>
      {open && (
        <div className="mt-3.5 space-y-2.5">
          <input value={name} onChange={(e) => setName(e.target.value)} placeholder="Name on booking" className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }} />
          <div className="flex gap-2.5">
            <input type="time" value={time} onChange={(e) => setTime(e.target.value)} className="flex-1 rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }} />
            <input type="number" min={1} value={guests} onChange={(e) => setGuests(parseInt(e.target.value || "1", 10))} className="w-20 rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }} />
          </div>
          <button onClick={() => { onSubmit({ time, guests, name }); setOpen(false); }} className="w-full rounded-lg py-2.5 text-sm font-semibold text-white" style={{ background: "#1B1712" }}>
            Send booking request
          </button>
        </div>
      )}
    </div>
  );
}

// ---------------------------------------------------------------------------
// Admin
// ---------------------------------------------------------------------------
function AdminGate({ config, setConfig, menu, setMenu, onExit }) {
  const [pin, setPin] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [err, setErr] = useState(false);
  if (unlocked) return <AdminDashboard config={config} setConfig={setConfig} menu={menu} setMenu={setMenu} onExit={onExit} />;

  return (
    <div className="min-h-screen flex items-center justify-center px-6" style={{ background: "#1B1712" }}>
      <div className="max-w-sm w-full text-center" style={{ animation: "cnFadeUp .5s ease both" }}>
        <div className="w-12 h-12 rounded-full flex items-center justify-center mx-auto mb-5" style={{ background: "linear-gradient(135deg,#D9AE55,#8F6A22)" }}>
          <Lock size={17} color="#1B1712" strokeWidth={1.5} />
        </div>
        <h2 className="cn-serif text-xl mb-1" style={{ color: "#FAF6EC" }}>Staff access</h2>
        <p className="text-xs mb-6" style={{ color: "#8B8375" }}>Enter the admin PIN to continue.</p>
        <input type="password" value={pin} onChange={(e) => { setPin(e.target.value); setErr(false); }}
          onKeyDown={(e) => e.key === "Enter" && (pin === ADMIN_PIN ? setUnlocked(true) : setErr(true))}
          className="w-full text-center tracking-[0.6em] rounded-lg px-3 py-3.5 text-lg mb-3" style={{ background: "#242019", color: "#FAF6EC", border: "1px solid #3A3327" }} placeholder="••••" />
        {err && <p className="text-xs mb-3" style={{ color: "#C97B5C" }}>Incorrect PIN.</p>}
        <button onClick={() => (pin === ADMIN_PIN ? setUnlocked(true) : setErr(true))} className="w-full rounded-lg py-3 text-sm font-semibold mb-3" style={{ background: "#C89A3C", color: "#1B1712" }}>
          Unlock dashboard
        </button>
        <button onClick={onExit} className="text-xs" style={{ color: "#8B8375" }}>← Back</button>
        <p className="text-[10px] mt-8 leading-relaxed" style={{ color: "#5A5346" }}>Demo PIN only — wire up real authentication before taking this live.</p>
      </div>
    </div>
  );
}

function AdminDashboard({ config, setConfig, menu, setMenu, onExit }) {
  const [tables, setTables] = useState([]);
  const [salesLog, setSalesLog] = useState([]);
  const [tab, setTab] = useState("live");
  const [localConfig, setLocalConfig] = useState(config);
  const [settingsUnlocked, setSettingsUnlocked] = useState(false);
  const [billingUnlocked, setBillingUnlocked] = useState(false);
  const [alertsOn, setAlertsOn] = useState(true);
  const pollRef = useRef(null);
  const audioCtxRef = useRef(null);
  const prevSignalRef = useRef(null);

  function playAlert() {
    try {
      if (!audioCtxRef.current) audioCtxRef.current = new (window.AudioContext || window.webkitAudioContext)();
      const ctx = audioCtxRef.current;
      [0, 0.16].forEach((t, i) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = i === 0 ? 880 : 1175;
        gain.gain.setValueAtTime(0.0001, ctx.currentTime + t);
        gain.gain.exponentialRampToValueAtTime(0.18, ctx.currentTime + t + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.15);
        osc.connect(gain).connect(ctx.destination);
        osc.start(ctx.currentTime + t);
        osc.stop(ctx.currentTime + t + 0.16);
      });
    } catch (e) { /* audio not available — ignore */ }
    if (navigator.vibrate) navigator.vibrate([120, 60, 120]);
  }

  const refresh = useCallback(async () => {
    const list = await window.storage.list("table-", true).catch(() => null);
    const keys = list?.keys?.length ? list.keys : Array.from({ length: config.tableCount }, (_, i) => `table-${i + 1}`);
    const results = await Promise.all(keys.map((k) => getShared(k, null)));
    const nums = keys.map((k) => parseInt(k.replace("table-", ""), 10));
    const built = nums.map((n, idx) => results[idx] || emptyTable(n)).sort((a, b) => a.table - b.table);
    setTables(built);
    setSalesLog(await getShared("sales-log", []));

    const signal = built.reduce((s, t) => s + t.items.filter((i) => i.status === "ordered").length + Object.values(t.requests).filter(Boolean).length, 0);
    if (prevSignalRef.current !== null && signal > prevSignalRef.current && alertsOn) playAlert();
    prevSignalRef.current = signal;
  }, [config.tableCount, alertsOn]);

  useEffect(() => { refresh(); pollRef.current = setInterval(refresh, 5000); return () => clearInterval(pollRef.current); }, [refresh]);

  async function saveConfig() { await setShared("cafe-config", localConfig); setConfig(localConfig); }

  function handleLogoUpload(file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => setLocalConfig((c) => ({ ...c, logo: reader.result }));
    reader.readAsDataURL(file);
  }

  async function markItemServed(tableNum, idx) {
    const key = `table-${tableNum}`;
    const t = await getShared(key, emptyTable(tableNum));
    t.items[idx].status = "served"; t.updatedAt = Date.now();
    await setShared(key, t); refresh();
  }
  async function clearRequest(tableNum, type) {
    const key = `table-${tableNum}`;
    const t = await getShared(key, emptyTable(tableNum));
    t.requests[type] = null; t.updatedAt = Date.now();
    await setShared(key, t); refresh();
  }
  async function markPaidAndClear(tableNum) {
    const key = `table-${tableNum}`;
    const t = await getShared(key, emptyTable(tableNum));
    const total = tableTotal(t);
    if (total > 0) {
      const log = await getShared("sales-log", []);
      log.push({ table: tableNum, total, closedAt: Date.now() });
      await setShared("sales-log", log.slice(-200));
    }
    await setShared(key, emptyTable(tableNum));
    refresh();
  }

  const activeTables = tables.filter((t) => t.items.length || Object.values(t.requests).some(Boolean) || t.booking);
  const grandTotal = tables.reduce((s, t) => s + tableTotal(t), 0);
  const pendingRequests = tables.reduce((s, t) => s + Object.values(t.requests).filter(Boolean).length, 0);

  const revenueByTable = Array.from({ length: config.tableCount }, (_, i) => i + 1).map((n) => ({
    table: `T${n}`,
    revenue: salesLog.filter((r) => r.table === n).reduce((s, r) => s + r.total, 0),
  })).filter((r) => r.revenue > 0);
  const todayTotal = salesLog.filter((r) => Date.now() - r.closedAt < 86400000).reduce((s, r) => s + r.total, 0);

  const NAV = [
    { id: "live", label: "Live orders", icon: LayoutGrid },
    { id: "menu", label: "Edit menu", icon: UtensilsCrossed },
    { id: "analytics", label: "Analytics", icon: TrendingUp },
    { id: "qr", label: "Table QR codes", icon: QrCode },
    { id: "billing", label: "Billing", icon: Receipt },
    { id: "settings", label: "Settings", icon: Settings },
  ];

  const daysLeft = daysUntil(config.subscription?.nextDueDate);
  const subStatus = daysLeft === null ? "unknown" : daysLeft < 0 ? "overdue" : daysLeft <= 7 ? "due-soon" : "active";

  return (
    <div className="min-h-screen flex" style={{ background: "#FAF6EC" }}>
      <div className="hidden md:flex flex-col w-56 shrink-0 px-4 py-6" style={{ background: "#1B1712" }}>
        <button onClick={onExit} className="flex items-center gap-1.5 text-xs mb-8" style={{ color: "#8B8375" }}><ChevronLeft size={14} /> Exit admin</button>
        <div className="flex items-center gap-2.5 mb-1">
          {config.logo && (
            <div className="rounded-full overflow-hidden shrink-0" style={{ width: 28, height: 28, background: "#FFFDF8" }}>
              <img src={config.logo} alt={config.name} className="w-full h-full object-cover" />
            </div>
          )}
          <div className="cn-serif text-lg" style={{ color: "#FAF6EC" }}>{config.name}</div>
        </div>
        <div className="text-[10px] cn-mono mb-8" style={{ color: "#8F6A22" }}>ADMIN CONSOLE</div>
        {NAV.map((n) => (
          <button key={n.id} onClick={() => setTab(n.id)} className="flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-sm mb-1 text-left"
            style={{ background: tab === n.id ? "#C89A3C" : "transparent", color: tab === n.id ? "#1B1712" : "#B7ADA0", fontWeight: tab === n.id ? 600 : 400 }}>
            <n.icon size={15} /> {n.label}
          </button>
        ))}
        <button onClick={() => setAlertsOn((a) => !a)} className="flex items-center justify-between px-3 py-2.5 rounded-lg text-sm mt-2" style={{ border: "1px solid #3A3327", color: "#B7ADA0" }}>
          <span className="flex items-center gap-2.5"><Bell size={15} /> Sound alerts</span>
          <span className="cn-mono text-[10px]" style={{ color: alertsOn ? "#6B8A6E" : "#8B8375" }}>{alertsOn ? "ON" : "OFF"}</span>
        </button>
        <div className="mt-auto pt-6 text-[10px] leading-relaxed" style={{ color: "#5A5346" }}>Updates every 5s across all devices.</div>
      </div>

      <div className="flex-1">
        <div className="md:hidden sticky top-0 z-20 px-5 py-4 flex items-center justify-between" style={{ background: "#1B1712" }}>
          <button onClick={onExit} style={{ color: "#B7ADA0" }}><ChevronLeft size={20} /></button>
          <div className="cn-serif text-sm" style={{ color: "#FAF6EC" }}>{config.name} — Admin</div>
          <button onClick={refresh} style={{ color: "#B7ADA0" }}><RefreshCw size={16} /></button>
        </div>
        <div className="md:hidden flex overflow-x-auto" style={{ background: "#FFFDF8", borderBottom: "1px solid #E8DFC9" }}>
          {NAV.map((n) => (
            <button key={n.id} onClick={() => setTab(n.id)} className="flex items-center gap-1.5 px-4 py-3 text-xs font-medium whitespace-nowrap" style={{ color: tab === n.id ? "#8F6A22" : "#9C9584" }}>
              <n.icon size={13} /> {n.label}
            </button>
          ))}
        </div>

        {(subStatus === "overdue" || subStatus === "due-soon") && (
          <button onClick={() => setTab("billing")} className="w-full flex items-center justify-between px-5 py-3 text-left" style={{ background: subStatus === "overdue" ? "#C97B5C" : "#D9A02C", color: "#1B1712" }}>
            <span className="flex items-center gap-2 text-xs font-semibold">
              <Receipt size={13} />
              {subStatus === "overdue"
                ? `Subscription payment overdue by ${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? "" : "s"} — please pay to keep this software active.`
                : `Subscription payment due in ${daysLeft} day${daysLeft === 1 ? "" : "s"} (${config.subscription.nextDueDate}).`}
            </span>
            <span className="text-[11px] underline whitespace-nowrap">View billing</span>
          </button>
        )}

        {tab === "live" && (
          <div className="px-6 py-6 max-w-5xl">
            <div className="hidden md:flex items-center justify-between mb-6">
              <h2 className="cn-serif text-2xl">Live orders</h2>
              <button onClick={refresh} className="flex items-center gap-1.5 text-xs px-3 py-2 rounded-lg" style={{ border: "1px solid #E8DFC9" }}><RefreshCw size={13} /> Refresh</button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mb-6">
              <StatCard label="Active tables" value={activeTables.length} />
              <StatCard label="Open bill total" value={`${RUPEE}${grandTotal}`} />
              <StatCard label="Pending requests" value={pendingRequests} accent={pendingRequests > 0} />
            </div>
            {activeTables.length === 0 ? (
              <EmptyState icon={LayoutGrid} text="No active tables right now — orders will appear here the moment a guest orders." />
            ) : (
              <div className="grid sm:grid-cols-2 gap-4 cn-stagger">
                {activeTables.map((t, i) => (
                  <div key={t.table} style={{ animationDelay: `${i * 0.06}s` }}>
                    <TableCard t={t} onServe={markItemServed} onClearRequest={clearRequest} onCloseTable={markPaidAndClear} />
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === "menu" && (
          <div className="px-6 py-6 max-w-3xl">
            <h2 className="cn-serif text-2xl mb-1">Edit menu</h2>
            <p className="text-xs mb-6" style={{ color: "#9C9584" }}>Changes save automatically and appear for guests within a few seconds.</p>
            <AdminMenuEditor menu={menu} setMenu={setMenu} />
          </div>
        )}

        {tab === "analytics" && (
          <div className="px-6 py-6 max-w-3xl">
            <h2 className="cn-serif text-2xl mb-6">Analytics</h2>
            <div className="grid grid-cols-2 gap-3 mb-6">
              <StatCard label="Revenue last 24h" value={`${RUPEE}${todayTotal}`} />
              <StatCard label="Tables closed (all time)" value={salesLog.length} />
            </div>
            <div className="rounded-2xl p-5" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
              <div className="text-xs font-semibold uppercase tracking-wide mb-4" style={{ color: "#8F6A22" }}>Revenue by table (all time)</div>
              {revenueByTable.length === 0 ? (
                <EmptyState icon={TrendingUp} text="Close out a paid table to start building revenue history." />
              ) : (
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={revenueByTable}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#EFE9D8" vertical={false} />
                    <XAxis dataKey="table" tick={{ fontSize: 11, fill: "#9C9584" }} axisLine={false} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: "#9C9584" }} axisLine={false} tickLine={false} />
                    <Tooltip formatter={(v) => [`${RUPEE}${v}`, "Revenue"]} contentStyle={{ fontSize: 12, borderRadius: 8, border: "1px solid #E8DFC9" }} />
                    <Bar dataKey="revenue" fill="#C89A3C" radius={[6, 6, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              )}
            </div>
          </div>
        )}

        {tab === "qr" && (
          <div className="px-6 py-6 max-w-4xl">
            <h2 className="cn-serif text-2xl mb-6">Table QR codes</h2>
            <div className="rounded-2xl p-5 mb-6" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
              <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Your live website URL (fill in once deployed)</label>
              <div className="flex gap-2">
                <input value={localConfig.baseUrl} onChange={(e) => setLocalConfig({ ...localConfig, baseUrl: e.target.value })} placeholder="https://your-cafe-ordering.vercel.app"
                  className="flex-1 rounded-lg px-3 py-2.5 text-sm cn-mono" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }} />
                <button onClick={saveConfig} className="text-xs font-semibold rounded-lg px-4" style={{ background: "#1B1712", color: "#fff" }}>Save</button>
              </div>
              <p className="text-[11px] mt-2.5 leading-relaxed" style={{ color: "#9C9584" }}>
                Each code encodes <span className="cn-mono">baseUrl?table=N</span>. Scanning opens directly to that table once this is deployed — no manual selection needed.
              </p>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
              {Array.from({ length: config.tableCount }, (_, i) => i + 1).map((n) => {
                const url = `${localConfig.baseUrl || "https://your-cafe-site.com"}?table=${n}`;
                const qrImg = `https://api.qrserver.com/v1/create-qr-code/?size=200x200&color=1B1712&bgcolor=FAF6EC&data=${encodeURIComponent(url)}`;
                return (
                  <div key={n} className="rounded-2xl p-4 text-center" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
                    <img src={qrImg} alt={`QR table ${n}`} className="w-full rounded-lg mb-3" style={{ border: "6px solid #FFFDF8", boxShadow: "0 0 0 1px #E8DFC9" }} />
                    <TableSeal n={n} size={30} />
                    <div className="text-[9px] cn-mono mt-2 truncate" style={{ color: "#B7ADA0" }}>{url}</div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        {tab === "billing" && !billingUnlocked && (
          <div className="px-6 py-16 flex justify-center">
            <div className="max-w-xs w-full text-center">
              <div className="w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "#1B1712" }}>
                <Lock size={16} color="#FAF6EC" strokeWidth={1.5} />
              </div>
              <h3 className="cn-serif text-lg mb-1">Billing is locked</h3>
              <p className="text-xs mb-5" style={{ color: "#9C9584" }}>This PIN belongs to the software provider, not the cafe.</p>
              <VendorPinForm onUnlock={() => setBillingUnlocked(true)} />
            </div>
          </div>
        )}

        {tab === "billing" && billingUnlocked && (
          <BillingPanel config={config} setConfig={setConfig} localConfig={localConfig} setLocalConfig={setLocalConfig} saveConfig={saveConfig} subStatus={subStatus} daysLeft={daysLeft} />
        )}

        {tab === "settings" && !settingsUnlocked && (
          <div className="px-6 py-16 flex justify-center">
            <div className="max-w-xs w-full text-center">
              <div className="w-11 h-11 rounded-full flex items-center justify-center mx-auto mb-4" style={{ background: "#1B1712" }}>
                <Lock size={16} color="#FAF6EC" strokeWidth={1.5} />
              </div>
              <h3 className="cn-serif text-lg mb-1">Settings are locked</h3>
              <p className="text-xs mb-5" style={{ color: "#9C9584" }}>Enter the settings PIN to edit the logo, name, or table count.</p>
              <SettingsPinForm onUnlock={() => setSettingsUnlocked(true)} />
            </div>
          </div>
        )}

        {tab === "settings" && settingsUnlocked && (
          <div className="px-6 py-6 max-w-sm">
            <h2 className="cn-serif text-2xl mb-6">Settings</h2>
            <div className="space-y-4">
              <div>
                <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Logo</label>
                <div className="flex items-center gap-3">
                  <div className="rounded-full overflow-hidden flex items-center justify-center shrink-0" style={{ width: 56, height: 56, background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
                    {localConfig.logo ? <img src={localConfig.logo} alt="Logo" className="w-full h-full object-cover" /> : <Sparkles size={18} color="#C89A3C" strokeWidth={1.5} />}
                  </div>
                  <div className="flex flex-col gap-1.5">
                    <label className="text-xs font-semibold rounded-lg px-3 py-2 cursor-pointer inline-block" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }}>
                      Upload image
                      <input type="file" accept="image/*" className="hidden" onChange={(e) => handleLogoUpload(e.target.files?.[0])} />
                    </label>
                    {localConfig.logo && (
                      <button onClick={() => setLocalConfig({ ...localConfig, logo: "" })} className="text-[11px] text-left" style={{ color: "#C97B5C" }}>Remove logo</button>
                    )}
                  </div>
                </div>
                <p className="text-[11px] mt-2" style={{ color: "#9C9584" }}>Shows on the guest landing page, order header, and admin sidebar.</p>
              </div>
              <div>
                <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Cafe / restaurant name</label>
                <input value={localConfig.name} onChange={(e) => setLocalConfig({ ...localConfig, name: e.target.value })} className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
              </div>
              <div>
                <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Number of tables</label>
                <input type="number" min={1} value={localConfig.tableCount} onChange={(e) => setLocalConfig({ ...localConfig, tableCount: Math.max(1, parseInt(e.target.value || "1", 10)) })} className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
              </div>
              <button onClick={saveConfig} className="rounded-lg px-4 py-2.5 text-sm font-semibold text-white" style={{ background: "#1B1712" }}>Save settings</button>
              <div className="pt-4 text-[11px] leading-relaxed" style={{ borderTop: "1px solid #E8DFC9", color: "#9C9584" }}>
                Dishes, prices, and categories are edited from the <span className="cn-mono">Edit menu</span> tab — no code changes needed anymore.
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function SettingsPinForm({ onUnlock }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState(false);
  function tryUnlock() {
    if (pin === SETTINGS_PIN) onUnlock(); else setErr(true);
  }
  return (
    <div>
      <input type="password" value={pin} onChange={(e) => { setPin(e.target.value); setErr(false); }}
        onKeyDown={(e) => e.key === "Enter" && tryUnlock()}
        className="w-full text-center tracking-[0.6em] rounded-lg px-3 py-3 text-lg mb-3" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} placeholder="••••" />
      {err && <p className="text-xs mb-3" style={{ color: "#C97B5C" }}>Incorrect PIN.</p>}
      <button onClick={tryUnlock} className="w-full rounded-lg py-2.5 text-sm font-semibold" style={{ background: "#C89A3C", color: "#1B1712" }}>Unlock settings</button>
    </div>
  );
}

function VendorPinForm({ onUnlock }) {
  const [pin, setPin] = useState("");
  const [err, setErr] = useState(false);
  function tryUnlock() {
    if (pin === VENDOR_PIN) onUnlock(); else setErr(true);
  }
  return (
    <div>
      <input type="password" value={pin} onChange={(e) => { setPin(e.target.value); setErr(false); }}
        onKeyDown={(e) => e.key === "Enter" && tryUnlock()}
        className="w-full text-center tracking-[0.6em] rounded-lg px-3 py-3 text-lg mb-3" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} placeholder="••••" />
      {err && <p className="text-xs mb-3" style={{ color: "#C97B5C" }}>Incorrect PIN.</p>}
      <button onClick={tryUnlock} className="w-full rounded-lg py-2.5 text-sm font-semibold" style={{ background: "#C89A3C", color: "#1B1712" }}>Unlock billing</button>
    </div>
  );
}

function BillingPanel({ config, setConfig, localConfig, setLocalConfig, saveConfig, subStatus, daysLeft }) {
  const sub = localConfig.subscription || DEFAULT_SUBSCRIPTION;
  function updateSub(patch) { setLocalConfig({ ...localConfig, subscription: { ...sub, ...patch } }); }

  async function markPaid() {
    const entry = { date: new Date().toISOString().slice(0, 10), amount: sub.amount };
    const nextDue = addDays(sub.nextDueDate && daysUntil(sub.nextDueDate) >= 0 ? sub.nextDueDate : null, 30);
    const updatedSub = { ...sub, nextDueDate: nextDue, paymentLog: [...(sub.paymentLog || []), entry].slice(-24) };
    const updatedConfig = { ...localConfig, subscription: updatedSub };
    setLocalConfig(updatedConfig);
    await setShared("cafe-config", updatedConfig);
    setConfig(updatedConfig);
  }

  const statusStyle = {
    overdue: { bg: "#C97B5C14", border: "#C97B5C", text: "#C97B5C", label: `Overdue by ${Math.abs(daysLeft)} day${Math.abs(daysLeft) === 1 ? "" : "s"}` },
    "due-soon": { bg: "#D9A02C14", border: "#D9A02C", text: "#8F6A22", label: `Due in ${daysLeft} day${daysLeft === 1 ? "" : "s"}` },
    active: { bg: "#6B8A6E14", border: "#6B8A6E", text: "#4E6650", label: daysLeft === null ? "No due date set" : `Active — ${daysLeft} days left` },
    unknown: { bg: "#F0EBDD", border: "#E8DFC9", text: "#9C9584", label: "No due date set yet" },
  }[subStatus];

  return (
    <div className="px-6 py-6 max-w-lg">
      <h2 className="cn-serif text-2xl mb-1">Billing</h2>
      <p className="text-xs mb-6" style={{ color: "#9C9584" }}>Vendor-only tab — tracks this cafe's software subscription. Not visible to the cafe with the regular admin PIN.</p>

      <div className="rounded-2xl p-4 mb-5" style={{ background: statusStyle.bg, border: `1px solid ${statusStyle.border}` }}>
        <div className="text-[10px] uppercase tracking-widest mb-1" style={{ color: statusStyle.text }}>Subscription status</div>
        <div className="text-lg font-semibold cn-mono" style={{ color: statusStyle.text }}>{statusStyle.label}</div>
      </div>

      <div className="space-y-4">
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Plan</label>
            <input value={sub.plan} onChange={(e) => updateSub({ plan: e.target.value })} className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
          </div>
          <div>
            <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Amount ({RUPEE})</label>
            <input type="number" value={sub.amount} onChange={(e) => updateSub({ amount: Math.max(0, parseInt(e.target.value || "0", 10)) })} className="w-full rounded-lg px-3 py-2.5 text-sm cn-mono" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
          </div>
        </div>
        <div>
          <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Next payment due date</label>
          <input type="date" value={sub.nextDueDate} onChange={(e) => updateSub({ nextDueDate: e.target.value })} className="w-full rounded-lg px-3 py-2.5 text-sm cn-mono" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
        </div>
        <div>
          <label className="text-xs font-medium block mb-2" style={{ color: "#8F6A22" }}>Your contact / payment details (shown to the cafe)</label>
          <div className="space-y-2">
            <input value={sub.contactName} onChange={(e) => updateSub({ contactName: e.target.value })} placeholder="Your name / business name" className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
            <input value={sub.contactPhone} onChange={(e) => updateSub({ contactPhone: e.target.value })} placeholder="Phone number" className="w-full rounded-lg px-3 py-2.5 text-sm" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
            <input value={sub.contactUpi} onChange={(e) => updateSub({ contactUpi: e.target.value })} placeholder="UPI ID / payment link" className="w-full rounded-lg px-3 py-2.5 text-sm cn-mono" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
          </div>
        </div>

        <div className="flex gap-2">
          <button onClick={saveConfig} className="flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold text-white" style={{ background: "#1B1712" }}>Save details</button>
          <button onClick={markPaid} className="flex-1 rounded-lg px-4 py-2.5 text-sm font-semibold" style={{ background: "#6B8A6E", color: "#fff" }}>Mark this payment received</button>
        </div>
        <p className="text-[11px] leading-relaxed" style={{ color: "#9C9584" }}>
          "Mark this payment received" pushes the due date 30 days forward and logs it below. There's no payment gateway wired in — this assumes you're collecting payment yourself (bank transfer, UPI, cash) and updating this after.
        </p>

        {sub.paymentLog && sub.paymentLog.length > 0 && (
          <div className="pt-4" style={{ borderTop: "1px solid #E8DFC9" }}>
            <div className="text-xs font-semibold uppercase tracking-wide mb-3" style={{ color: "#8F6A22" }}>Payment history</div>
            <div className="space-y-1.5">
              {[...sub.paymentLog].reverse().map((p, i) => (
                <div key={i} className="flex items-center justify-between text-xs px-3 py-2 rounded-lg" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
                  <span style={{ color: "#5A5346" }}>{p.date}</span>
                  <span className="cn-mono" style={{ color: "#6B8A6E" }}>{RUPEE}{p.amount}</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function StatCard({ label, value, accent }) {
  return (
    <div className="rounded-2xl px-4 py-4" style={{ background: accent ? "#C97B5C14" : "#FFFDF8", border: "1px solid " + (accent ? "#C97B5C" : "#E8DFC9") }}>
      <div className="text-[10px] uppercase tracking-widest mb-1.5" style={{ color: "#9C9584" }}>{label}</div>
      <div className="cn-mono text-2xl font-bold" style={{ color: accent ? "#C97B5C" : "#1B1712" }}>{value}</div>
    </div>
  );
}

function AdminMenuEditor({ menu, setMenu }) {
  const [items, setItems] = useState(menu);
  const [status, setStatus] = useState("saved"); // saved | unsaved | saving
  const [newCat, setNewCat] = useState("");
  const saveTimer = useRef(null);
  const didMount = useRef(false);

  useEffect(() => {
    if (!didMount.current) { didMount.current = true; return; }
    setStatus("unsaved");
    clearTimeout(saveTimer.current);
    saveTimer.current = setTimeout(async () => {
      setStatus("saving");
      await setShared("menu-items", items);
      setMenu(items);
      setStatus("saved");
    }, 700);
    return () => clearTimeout(saveTimer.current);
  }, [items]); // eslint-disable-line react-hooks/exhaustive-deps

  const categories = [...new Set(items.map((i) => i.category))];

  function updateItem(id, patch) { setItems((prev) => prev.map((it) => (it.id === id ? { ...it, ...patch } : it))); }
  function deleteItem(id) { setItems((prev) => prev.filter((it) => it.id !== id)); }
  function addItem(category) { setItems((prev) => [...prev, { id: makeItemId(), name: "New dish", desc: "", price: 0, category, special: false }]); }
  function handleItemImage(id, file) {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => updateItem(id, { image: reader.result });
    reader.readAsDataURL(file);
  }
  function addCategoryFromInput() {
    const name = newCat.trim();
    if (!name) return;
    addItem(name);
    setNewCat("");
  }

  return (
    <div>
      <div className="flex items-center justify-between mb-6 flex-wrap gap-3">
        <div className="text-xs cn-mono flex items-center gap-1.5" style={{ color: status === "saved" ? "#6B8A6E" : "#C89A3C" }}>
          <span className={status !== "saved" ? "cn-dot-pulse" : ""} style={{ width: 6, height: 6, borderRadius: "50%", background: status === "saved" ? "#6B8A6E" : "#C89A3C", display: "inline-block" }} />
          {status === "saving" ? "Saving…" : status === "unsaved" ? "Unsaved changes…" : "All changes saved"}
        </div>
        <div className="flex items-center gap-2">
          <input value={newCat} onChange={(e) => setNewCat(e.target.value)} placeholder="New category name"
            className="text-xs rounded-lg px-3 py-2" style={{ border: "1px solid #E8DFC9", background: "#FFFDF8" }} />
          <button onClick={addCategoryFromInput} className="text-xs font-semibold rounded-lg px-3 py-2 whitespace-nowrap" style={{ border: "1px solid #E8DFC9" }}>
            + Add category
          </button>
        </div>
      </div>

      {categories.length === 0 && <EmptyState icon={UtensilsCrossed} text="No dishes yet — add a category above to get started." />}

      {categories.map((cat) => (
        <div key={cat} className="mb-8">
          <div className="flex items-center justify-between mb-3">
            <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide" style={{ color: "#8F6A22" }}>
              {React.createElement(iconFor(cat), { size: 13 })} {cat}
            </div>
            <button onClick={() => addItem(cat)} className="text-[11px] font-medium" style={{ color: "#8F6A22" }}>+ Add dish</button>
          </div>
          <div className="space-y-2.5">
            {items.filter((i) => i.category === cat).map((item) => (
              <div key={item.id} className="rounded-xl p-3.5" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
                <div className="flex gap-2.5 mb-2">
                  <label className="rounded-lg overflow-hidden flex items-center justify-center shrink-0 cursor-pointer" style={{ width: 40, height: 40, background: "#FAF6EC", border: "1px solid #E8DFC9" }} title="Upload dish photo">
                    {item.image ? <img src={item.image} alt={item.name} className="w-full h-full object-cover" /> : <Plus size={14} color="#B7ADA0" />}
                    <input type="file" accept="image/*" className="hidden" onChange={(e) => handleItemImage(item.id, e.target.files?.[0])} />
                  </label>
                  <input value={item.name} onChange={(e) => updateItem(item.id, { name: e.target.value })} placeholder="Dish name"
                    className="flex-1 rounded-lg px-3 py-2 text-sm cn-serif" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }} />
                  <div className="flex items-center rounded-lg px-2" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }}>
                    <span className="cn-mono text-xs" style={{ color: "#9C9584" }}>{RUPEE}</span>
                    <input type="number" value={item.price} onChange={(e) => updateItem(item.id, { price: Math.max(0, parseInt(e.target.value || "0", 10)) })}
                      className="w-16 py-2 pl-1 text-sm cn-mono bg-transparent outline-none" />
                  </div>
                </div>
                <input value={item.desc} onChange={(e) => updateItem(item.id, { desc: e.target.value })} placeholder="Short description (optional)"
                  className="w-full rounded-lg px-3 py-2 text-xs mb-2.5" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }} />
                <div className="flex items-center justify-between flex-wrap gap-2">
                  <label className="flex items-center gap-1.5 text-xs cursor-pointer" style={{ color: "#8F6A22" }}>
                    <input type="checkbox" checked={!!item.special} onChange={(e) => updateItem(item.id, { special: e.target.checked })} /> Chef's special
                  </label>
                  <div className="flex items-center gap-3">
                    <input value={item.category} onChange={(e) => updateItem(item.id, { category: e.target.value })} title="Category"
                      className="text-xs rounded-lg px-2 py-1.5 w-32 cn-mono" style={{ border: "1px solid #E8DFC9", background: "#FAF6EC" }} />
                    <button onClick={() => deleteItem(item.id)} className="text-[11px] font-medium flex items-center gap-1" style={{ color: "#C97B5C" }}>
                      <Trash2 size={12} /> Delete
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      ))}
    </div>
  );
}

function TableCard({ t, onServe, onClearRequest, onCloseTable }) {
  const total = tableTotal(t);
  const reqEntries = Object.entries(t.requests).filter(([, v]) => v);
  const reqLabels = { water: "Water", tissue: "Tissue", waiter: "Waiter", billRequested: "Bill" };
  const reqIcons = { water: Droplets, tissue: Receipt, waiter: Bell, billRequested: Wine };

  return (
    <div className="rounded-2xl overflow-hidden" style={{ background: "#FFFDF8", border: "1px solid #E8DFC9" }}>
      <div className="flex items-center justify-between px-4 py-3.5" style={{ background: "#1B1712" }}>
        <div className="flex items-center gap-2.5">
          <TableSeal n={t.table} size={30} />
          <span className="text-sm font-semibold" style={{ color: "#FAF6EC" }}>Table {t.table}</span>
        </div>
        <span className="cn-mono text-sm" style={{ color: "#D9AE55" }}>{RUPEE}{total}</span>
      </div>

      {reqEntries.length > 0 && (
        <div className="flex flex-wrap gap-2 px-4 py-2.5" style={{ borderBottom: "1px solid #F2EDDD" }}>
          {reqEntries.map(([type, ts]) => {
            const Icon = reqIcons[type];
            return (
              <button key={type} onClick={() => onClearRequest(t.table, type)} className="flex items-center gap-1.5 text-[11px] rounded-full px-2.5 py-1"
                style={{ background: "#C89A3C1F", color: "#8F6A22" }}>
                <Icon size={11} /> {reqLabels[type]} · {timeAgo(ts)} <X size={11} className="opacity-60" />
              </button>
            );
          })}
        </div>
      )}

      {t.booking && (
        <div className="px-4 py-2.5 text-[11px] flex items-center gap-1.5" style={{ borderBottom: "1px solid #F2EDDD", color: "#4E6650" }}>
          <CalendarClock size={12} /> Evening booking: {t.booking.time}, {t.booking.guests} guests{t.booking.name ? ` (${t.booking.name})` : ""}
        </div>
      )}

      {t.notes && (
        <div className="px-4 py-2.5 text-[11px] flex items-start gap-1.5" style={{ borderBottom: "1px solid #F2EDDD", color: "#8F6A22", background: "#C89A3C0F" }}>
          <Receipt size={12} className="mt-0.5 shrink-0" /> "{t.notes}"
        </div>
      )}

      {t.items.length > 0 ? (
        <div>
          {t.items.map((i, idx) => (
            <div key={idx} className="flex items-center justify-between px-4 py-2.5 text-sm" style={{ borderBottom: "1px solid #F7F3E5" }}>
              <span>{i.name} <span style={{ color: "#B7ADA0" }}>×{i.qty}</span></span>
              <div className="flex items-center gap-2.5">
                <span className="cn-mono text-xs" style={{ color: "#9C9584" }}>{RUPEE}{i.price * i.qty}</span>
                {i.status === "served" ? (
                  <span className="text-[10px] flex items-center gap-1" style={{ color: "#6B8A6E" }}><CheckCircle2 size={12} /> served</span>
                ) : (
                  <button onClick={() => onServe(t.table, idx)} className="text-[10px] rounded-full px-2.5 py-1" style={{ border: "1px solid #C89A3C", color: "#8F6A22" }}>
                    mark served
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="px-4 py-3 text-xs" style={{ color: "#B7ADA0" }}>No items ordered yet.</div>
      )}

      <div className="flex items-center justify-between px-4 py-3" style={{ background: "#FAF6EC" }}>
        <span className="text-xs" style={{ color: "#B7ADA0" }}>Close once paid</span>
        <button onClick={() => onCloseTable(t.table)} className="flex items-center gap-1 text-[11px] font-semibold" style={{ color: "#C97B5C" }}>
          <Trash2 size={12} /> Mark paid & clear
        </button>
      </div>
    </div>
  );
}
