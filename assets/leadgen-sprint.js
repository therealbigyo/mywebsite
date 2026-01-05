/* LeadGen Sprint Toolkit
 * - 100% static, runs client-side
 * - Stores tracker data in localStorage
 * - Exports/Imports CSV for portability
 */

(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => Array.from(document.querySelectorAll(sel));

  const STORAGE_KEY = "leadgenSprint:v1:leads";

  function nowISODate() {
    const d = new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd}`;
  }

  function escapeCsv(value) {
    const s = String(value ?? "");
    if (/[",\n]/.test(s)) return `"${s.replace(/"/g, '""')}"`;
    return s;
  }

  function downloadText(filename, text) {
    const blob = new Blob([text], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
  }

  function parseCsv(text) {
    // Minimal CSV parser that handles quoted fields and commas/newlines.
    const rows = [];
    let row = [];
    let field = "";
    let inQuotes = false;

    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      const next = text[i + 1];

      if (inQuotes) {
        if (c === '"' && next === '"') {
          field += '"';
          i++;
          continue;
        }
        if (c === '"') {
          inQuotes = false;
          continue;
        }
        field += c;
        continue;
      }

      if (c === '"') {
        inQuotes = true;
        continue;
      }

      if (c === ",") {
        row.push(field);
        field = "";
        continue;
      }

      if (c === "\n") {
        row.push(field);
        rows.push(row);
        row = [];
        field = "";
        continue;
      }

      if (c === "\r") {
        // ignore; handle CRLF
        continue;
      }

      field += c;
    }

    // last field/row
    row.push(field);
    rows.push(row);
    return rows;
  }

  function getLeads() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return [];
      return parsed;
    } catch {
      return [];
    }
  }

  function setLeads(leads) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(leads));
  }

  function upsertLead(leads, lead) {
    const idx = leads.findIndex((l) => l.id === lead.id);
    if (idx >= 0) leads[idx] = lead;
    else leads.unshift(lead);
    return leads;
  }

  function removeLead(leads, id) {
    return leads.filter((l) => l.id !== id);
  }

  function uuid() {
    if (crypto && crypto.randomUUID) return crypto.randomUUID();
    return `id_${Math.random().toString(16).slice(2)}_${Date.now()}`;
  }

  function money(n) {
    const num = Number(n);
    if (!Number.isFinite(num)) return "—";
    return `$${Math.round(num).toLocaleString()}`;
  }

  function clampNumber(n, min, max) {
    const v = Number(n);
    if (!Number.isFinite(v)) return min;
    return Math.min(max, Math.max(min, v));
  }

  function recomputeOffer() {
    const niche = $("#offer_niche").value.trim();
    const service = $("#offer_service").value.trim();
    const deliverable = $("#offer_deliverable").value.trim();
    const timeframe = $("#offer_timeframe").value.trim();
    const guarantee = $("#offer_guarantee").value.trim();
    const proof = $("#offer_proof").value.trim();

    const headline = `${service} for ${niche} businesses`;
    const oneLiner = `I help ${niche} businesses get more customers by delivering ${deliverable} in ${timeframe}${guarantee ? ` — ${guarantee}` : ""}.`;

    const scopeBullets = [
      `Deliverable: ${deliverable || "—"}`,
      `Timeline: ${timeframe || "—"}`,
      `Service: ${service || "—"}`,
      guarantee ? `Risk-reversal: ${guarantee}` : null,
      proof ? `Proof/credibility: ${proof}` : null,
    ].filter(Boolean);

    $("#offer_headline_out").textContent = headline;
    $("#offer_oneliner_out").textContent = oneLiner;
    $("#offer_scope_out").textContent = scopeBullets.map((b) => `- ${b}`).join("\n");

    // Push into outreach generator automatically
    $("#out_offer").value = oneLiner;
    recomputeOutreach();
  }

  function recomputePricing() {
    const leads = clampNumber($("#price_leads").value, 1, 100000);
    const closeRate = clampNumber($("#price_close_rate").value, 0, 100) / 100;
    const avgJob = clampNumber($("#price_avg_job").value, 0, 1000000);
    const grossMargin = clampNumber($("#price_margin").value, 0, 100) / 100;
    const targetROI = clampNumber($("#price_target_roi").value, 0, 1000) / 100;

    const expectedJobs = leads * closeRate;
    const expectedRevenue = expectedJobs * avgJob;
    const expectedGrossProfit = expectedRevenue * grossMargin;

    // Price model: client should get ROI; you can charge a slice of expected gross profit.
    // targetROI = clientProfit / yourFee  => yourFee = clientProfit / targetROI
    // We'll be conservative: clientProfit ~= expectedGrossProfit
    const feeByROI = targetROI > 0 ? expectedGrossProfit / targetROI : expectedGrossProfit;
    const feeLow = feeByROI * 0.7;
    const feeHigh = feeByROI * 1.0;

    $("#price_expected_jobs").textContent = `${expectedJobs.toFixed(1)}`;
    $("#price_expected_rev").textContent = money(expectedRevenue);
    $("#price_expected_profit").textContent = money(expectedGrossProfit);
    $("#price_range").textContent = `${money(feeLow)} – ${money(feeHigh)}`;
  }

  function recomputeOutreach() {
    const biz = $("#out_business").value.trim() || "[Business]";
    const person = $("#out_person").value.trim();
    const channel = $("#out_channel").value;
    const pain = $("#out_pain").value.trim();
    const offer = $("#out_offer").value.trim();
    const nextStep = $("#out_next").value.trim();

    const greeting = person ? `Hi ${person},` : "Hi there,";
    const opener = pain
      ? `Noticed: ${pain}`
      : `Quick note about ${biz} (I took a look and had an idea).`;
    const value = offer
      ? offer
      : "I help local businesses turn more website/Google traffic into booked calls.";
    const cta = nextStep || "If you want, I can send a 2-minute plan. Want it?";

    let msg;
    if (channel === "email") {
      const subject = `Quick idea for ${biz}`;
      msg = `Subject: ${subject}\n\n${greeting}\n\n${opener}\n\n${value}\n\n${cta}\n\n—`;
    } else if (channel === "sms") {
      msg = `${greeting} Quick idea for ${biz}. ${opener} ${value} ${cta}`;
    } else {
      // dm
      msg = `${greeting} ${opener}\n\n${value}\n\n${cta}`;
    }

    $("#outreach_out").textContent = msg;
  }

  function renderTracker() {
    const leads = getLeads();
    const tbody = $("#tracker_tbody");
    tbody.innerHTML = "";

    for (const l of leads) {
      const tr = document.createElement("tr");
      tr.innerHTML = `
        <td class="rfg-small">${escapeHtml(l.date || "")}</td>
        <td>${escapeHtml(l.business || "")}</td>
        <td class="rfg-small">${escapeHtml(l.contact || "")}</td>
        <td class="rfg-small">${escapeHtml(l.channel || "")}</td>
        <td class="rfg-small">${escapeHtml(l.status || "")}</td>
        <td class="rfg-small">${escapeHtml(l.next || "")}</td>
        <td class="rfg-small">${escapeHtml(l.notes || "")}</td>
        <td>
          <div class="rfg-inline">
            <button class="rfg-btn secondary rfg-small" data-action="edit" data-id="${escapeHtml(l.id)}">Edit</button>
            <button class="rfg-btn danger rfg-small" data-action="delete" data-id="${escapeHtml(l.id)}">Delete</button>
          </div>
        </td>
      `;
      tbody.appendChild(tr);
    }

    renderKpis(leads);
  }

  function renderKpis(leads) {
    const by = (status) => leads.filter((l) => (l.status || "").toLowerCase() === status).length;
    $("#kpi_total").textContent = String(leads.length);
    $("#kpi_new").textContent = String(by("new"));
    $("#kpi_contacted").textContent = String(by("contacted"));
    $("#kpi_booked").textContent = String(by("booked"));
    $("#kpi_won").textContent = String(by("won"));
    $("#kpi_lost").textContent = String(by("lost"));
  }

  function escapeHtml(s) {
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#039;");
  }

  function fillLeadForm(lead) {
    $("#lead_id").value = lead?.id || "";
    $("#lead_date").value = lead?.date || nowISODate();
    $("#lead_business").value = lead?.business || "";
    $("#lead_contact").value = lead?.contact || "";
    $("#lead_channel").value = lead?.channel || "email";
    $("#lead_status").value = lead?.status || "New";
    $("#lead_next").value = lead?.next || "";
    $("#lead_notes").value = lead?.notes || "";
    $("#lead_submit").textContent = lead?.id ? "Update lead" : "Add lead";
  }

  function readLeadForm() {
    const id = $("#lead_id").value.trim();
    return {
      id: id || uuid(),
      date: $("#lead_date").value.trim(),
      business: $("#lead_business").value.trim(),
      contact: $("#lead_contact").value.trim(),
      channel: $("#lead_channel").value,
      status: $("#lead_status").value,
      next: $("#lead_next").value.trim(),
      notes: $("#lead_notes").value.trim(),
    };
  }

  function exportCsv() {
    const leads = getLeads();
    const header = [
      "id",
      "date",
      "business",
      "contact",
      "channel",
      "status",
      "next",
      "notes",
    ];
    const lines = [header.join(",")];
    for (const l of leads) {
      lines.push(
        header.map((k) => escapeCsv(l[k] ?? "")).join(",")
      );
    }
    downloadText(`leadgen-sprint-leads-${nowISODate()}.csv`, lines.join("\n"));
  }

  function importCsv(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onerror = () => reject(new Error("Failed reading file."));
      reader.onload = () => {
        try {
          const text = String(reader.result || "");
          const rows = parseCsv(text);
          const header = rows[0] || [];
          const idx = (name) => header.findIndex((h) => (h || "").trim() === name);
          const required = ["id", "date", "business", "contact", "channel", "status", "next", "notes"];
          if (!required.every((r) => idx(r) >= 0)) {
            throw new Error("CSV header must include: " + required.join(", "));
          }
          const imported = [];
          for (const r of rows.slice(1)) {
            if (r.length === 1 && !String(r[0] || "").trim()) continue;
            imported.push({
              id: r[idx("id")] || uuid(),
              date: r[idx("date")] || "",
              business: r[idx("business")] || "",
              contact: r[idx("contact")] || "",
              channel: r[idx("channel")] || "",
              status: r[idx("status")] || "",
              next: r[idx("next")] || "",
              notes: r[idx("notes")] || "",
            });
          }
          resolve(imported);
        } catch (e) {
          reject(e);
        }
      };
      reader.readAsText(file);
    });
  }

  function bindEvents() {
    // Offer builder
    $$("#offer input, #offer select").forEach((el) => {
      el.addEventListener("input", recomputeOffer);
      el.addEventListener("change", recomputeOffer);
    });
    $("#offer_fill_example").addEventListener("click", () => {
      $("#offer_niche").value = "dentists";
      $("#offer_service").value = "Missed-call + booking recovery";
      $("#offer_deliverable").value =
        "a missed-call text-back system + a booking form + 3 follow-up messages";
      $("#offer_timeframe").value = "72 hours";
      $("#offer_guarantee").value = "Cancel anytime in 14 days if it’s not helpful";
      $("#offer_proof").value = "Built similar setups for local service businesses";
      recomputeOffer();
    });

    // Pricing
    $$("#pricing input").forEach((el) => {
      el.addEventListener("input", recomputePricing);
      el.addEventListener("change", recomputePricing);
    });

    // Outreach
    $$("#outreach input, #outreach select, #outreach textarea").forEach((el) => {
      el.addEventListener("input", recomputeOutreach);
      el.addEventListener("change", recomputeOutreach);
    });
    $("#out_copy").addEventListener("click", async () => {
      const text = $("#outreach_out").textContent || "";
      try {
        await navigator.clipboard.writeText(text);
        $("#out_copy_status").textContent = "Copied.";
        setTimeout(() => ($("#out_copy_status").textContent = ""), 1200);
      } catch {
        $("#out_copy_status").textContent = "Copy failed—select and copy manually.";
      }
    });

    // Tracker
    $("#lead_date").value = nowISODate();
    $("#lead_form").addEventListener("submit", (e) => {
      e.preventDefault();
      const lead = readLeadForm();
      const leads = upsertLead(getLeads(), lead);
      setLeads(leads);
      fillLeadForm(null);
      renderTracker();
    });
    $("#lead_reset").addEventListener("click", () => fillLeadForm(null));

    $("#tracker").addEventListener("click", (e) => {
      const btn = e.target && e.target.closest("button[data-action]");
      if (!btn) return;
      const action = btn.getAttribute("data-action");
      const id = btn.getAttribute("data-id");
      const leads = getLeads();
      const lead = leads.find((l) => l.id === id);
      if (!lead) return;

      if (action === "edit") {
        fillLeadForm(lead);
        window.scrollTo({ top: $("#lead_form").offsetTop - 20, behavior: "smooth" });
      }

      if (action === "delete") {
        const ok = window.confirm("Delete this lead? This cannot be undone.");
        if (!ok) return;
        setLeads(removeLead(leads, id));
        renderTracker();
      }
    });

    $("#tracker_export").addEventListener("click", exportCsv);
    $("#tracker_import_btn").addEventListener("click", () => $("#tracker_import").click());
    $("#tracker_import").addEventListener("change", async (e) => {
      const file = e.target.files && e.target.files[0];
      if (!file) return;
      try {
        const imported = await importCsv(file);
        const existing = getLeads();
        const merged = [...imported, ...existing].reduce((acc, l) => {
          if (!l.id) l.id = uuid();
          if (!acc.some((x) => x.id === l.id)) acc.push(l);
          return acc;
        }, []);
        setLeads(merged);
        renderTracker();
        $("#tracker_import_status").textContent = `Imported ${imported.length} lead(s).`;
        setTimeout(() => ($("#tracker_import_status").textContent = ""), 2000);
      } catch (err) {
        $("#tracker_import_status").textContent = `Import failed: ${err && err.message ? err.message : "Unknown error"}`;
      } finally {
        $("#tracker_import").value = "";
      }
    });
    $("#tracker_clear").addEventListener("click", () => {
      const ok = window.confirm("Clear all leads stored in this browser?");
      if (!ok) return;
      localStorage.removeItem(STORAGE_KEY);
      renderTracker();
    });
  }

  function init() {
    if (!$("#leadgen_sprint_app")) return;
    bindEvents();
    recomputeOffer();
    recomputePricing();
    recomputeOutreach();
    renderTracker();
    fillLeadForm(null);
  }

  // DOM ready
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
