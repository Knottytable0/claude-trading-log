// All text goes in via textContent: the data comes from an AI that reads the news, so it is never treated as HTML.
"use strict";
const SVG = "http://www.w3.org/2000/svg";
const $ = (id) => document.getElementById(id);
function el(tag, text, cls) { const e = document.createElement(tag); if (text != null) e.textContent = String(text); if (cls) e.className = cls; return e; }
function svg(tag, attrs) { const e = document.createElementNS(SVG, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); return e; }
const pct = (v) => v == null || !isFinite(v) ? "–" : (v > 0 ? "+" : "") + v.toFixed(2) + "%";
const sign = (v) => v > 0 ? "up" : v < 0 ? "down" : "";
const SIDE = { BUY: "매수", SELL: "매도" };
const SIG = { bullish: "강세", bearish: "약세", neutral: "중립", "강세": "강세", "약세": "약세", "중립": "중립" };

function tiles(d) {
  const s = d.stats || {};
  $("cum").textContent = pct(s.cum_pct); $("cum").className = "val " + sign(s.cum_pct);
  $("win").textContent = s.win_rate == null ? "–" : Math.round(s.win_rate) + "%";
  $("ntr").textContent = s.trades ?? "–";
  $("since").textContent = s.since || "준비 중";
  $("updated").textContent = d.updated || "–";
}

function chart(d) {
  const series = [{ cls: "bot", name: "봇", pts: d.curve || [] }];
  const b = d.bench || {};
  if (b["S&P500"]) series.push({ cls: "b1", name: "S&P500", pts: b["S&P500"] });
  if (b["KOSPI"]) series.push({ cls: "b2", name: "KOSPI", pts: b["KOSPI"] });
  if ((d.curve || []).length < 2) { $("chart").hidden = true; $("chart-empty").hidden = false; return; }
  const all = series.flatMap((s) => s.pts);
  const dates = [...new Set(all.map((p) => p.date))].sort();
  const vals = all.map((p) => p.cum_pct).concat([0]);
  let lo = Math.min(...vals), hi = Math.max(...vals); if (hi - lo < 1) { hi += 0.5; lo -= 0.5; }
  const W = 800, H = 300, L = 48, R = 12, T = 12, B = 28;
  const x = (dt) => L + (dates.length < 2 ? 0 : dates.indexOf(dt) / (dates.length - 1)) * (W - L - R);
  const y = (v) => T + (hi - v) / (hi - lo) * (H - T - B);
  const g = $("chart");
  for (let i = 0; i <= 4; i++) {
    const v = lo + (hi - lo) * i / 4;
    g.append(svg("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "grid" }));
    const t = svg("text", { x: 4, y: y(v) + 4 }); t.textContent = pct(v); g.append(t);
  }
  g.append(svg("line", { x1: L, x2: W - R, y1: y(0), y2: y(0), class: "zero" }));
  [dates[0], dates[dates.length - 1]].forEach((dt, i) => {
    const t = svg("text", { x: x(dt), y: H - 8, "text-anchor": i ? "end" : "start" }); t.textContent = dt; g.append(t);
  });
  for (const s of series.slice().reverse()) {
    const path = s.pts.filter((p) => isFinite(p.cum_pct)).map((p, i) => (i ? "L" : "M") + x(p.date).toFixed(1) + " " + y(p.cum_pct).toFixed(1)).join(" ");
    if (path) g.append(svg("path", { d: path, class: "s-" + s.cls }));
  }
  for (const s of series) { const span = el("span"); span.append(el("i", null, "k-" + s.cls), document.createTextNode(s.name)); $("legend").append(span); }
}

function trades(d) {
  const rows = d.trades || [];
  if (!rows.length) { $("trades-empty").hidden = false; return; }
  for (const t of rows) {
    const tr = el("tr");
    tr.append(el("td", t.date, "num"), el("td", t.name ? `${t.name} (${t.symbol})` : t.symbol));
    const side = el("td"); side.append(el("span", SIDE[t.side] || t.side, "badge " + (t.side === "BUY" ? "up" : "down"))); tr.append(side);
    tr.append(el("td", t.side === "SELL" ? pct(t.ret_pct) : "", "num " + sign(t.ret_pct)), el("td", t.reason || ""));
    $("trades").append(tr);
  }
}

function cards(d) {
  for (const c of d.cards || []) {
    const box = el("article", null, "card");
    box.append(el("div", c.run_id, "run"), el("div", c["결론"], "head"), el("p", c["요약"]));
    if ((c.aihf || []).length) {
      const tb = el("table"); const h = el("tr");
      ["종목", "투자자", "의견", "확신도"].forEach((x) => h.append(el("th", x)));
      tb.append(h);
      for (const a of c.aihf) {
        const r = el("tr"); const sg = SIG[a["신호"]] || "";
        r.append(el("td", a["종목"]), el("td", a["투자자"]), el("td", sg, sg === "강세" ? "up" : sg === "약세" ? "down" : ""),
          el("td", a["확신도"] == null ? "–" : a["확신도"] + "%", "num"));
        tb.append(r);
      }
      box.append(tb);
    }
    $("cards").append(box);
  }
}

fetch("data.json", { cache: "no-store" }).then((r) => r.json()).then((d) => { tiles(d); chart(d); trades(d); cards(d); })
  .catch(() => { $("updated").textContent = "데이터를 불러오지 못했습니다"; });
