/* Simple ROI/pricing calculator (no deps). */
(function () {
  function money(n) {
    if (!Number.isFinite(n)) return "$0";
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: "USD",
      maximumFractionDigits: 0,
    }).format(n);
  }

  function num(id) {
    var el = document.getElementById(id);
    if (!el) return 0;
    var v = parseFloat(el.value);
    return Number.isFinite(v) ? v : 0;
  }

  function setOut(html) {
    var out = document.getElementById("calcOut");
    if (!out) return;
    out.innerHTML = html;
  }

  function calc() {
    var pricePerLead = num("pricePerLead");
    var leadsPerMonth = num("leadsPerMonth");
    var fulfillmentCost = num("fulfillmentCost");
    var adSpend = num("adSpend");
    var hoursPerMonth = num("hoursPerMonth");

    var revenue = pricePerLead * leadsPerMonth;
    var totalCost = fulfillmentCost + adSpend;
    var profit = revenue - totalCost;
    var hourly = hoursPerMonth > 0 ? profit / hoursPerMonth : 0;
    var margin = revenue > 0 ? (profit / revenue) * 100 : 0;
    var breakevenLeads = pricePerLead > 0 ? Math.ceil(totalCost / pricePerLead) : 0;

    setOut(
      [
        "Revenue: " + money(revenue),
        "Costs:   " + money(totalCost) + " (fulfillment + ads)",
        "Profit:  " + money(profit),
        "Margin:  " + (Number.isFinite(margin) ? margin.toFixed(0) : "0") + "%",
        "Profit/hr: " + money(hourly),
        "Breakeven leads: " + breakevenLeads,
      ].join("<br/>")
    );
  }

  function init() {
    var btn = document.getElementById("calcBtn");
    if (btn) btn.addEventListener("click", calc);

    // Calculate once on load (if inputs exist).
    if (
      document.getElementById("pricePerLead") &&
      document.getElementById("leadsPerMonth")
    ) {
      calc();
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", init);
  } else {
    init();
  }
})();
