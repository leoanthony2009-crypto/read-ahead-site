/*
 * Bloom Reading Futures 2030 — single source of truth for every figure
 * rendered in the flipbook. All values are ILLUSTRATIVE PLANNING
 * ASSUMPTIONS from the Bloom strategy (budget carried forward from V3.0),
 * not validated costs and not committed funds.
 *
 * Totals and percentages are NEVER typed by hand: js/flipbook.js renders
 * them from these arrays and tools/check_figures.js verifies them.
 */
(function (root) {
  var BLOOM_DATA = {
    currency: "TT$",
    // Annual illustrative six-school operating budget (spec section 3, page 6)
    budget: [
      // fn = budget function used for the "by function" split on page 6.
      // Client instruction (Dec 2026): no individual pay is shown. The strategy's
      // separate leadership and administration lines are combined into one
      // staffing line (the sum of those two V3.0 lines). Employer on-costs stay
      // their own line, grouped with operations.
      { id: "staffing",   label: "Programme staffing (leadership and administration)", amount: 312000, fn: "staffing" },
      { id: "coaching",   label: "Literacy coaching",        amount: 80000,  fn: "delivery" },
      { id: "resources",  label: "School resources",         amount: 40000,  fn: "delivery" },
      { id: "evaluation", label: "Independent evaluation",   amount: 40000,  fn: "evaluation" },
      { id: "travel",     label: "Travel and logistics",     amount: 24000,  fn: "delivery" },
      { id: "comms",      label: "Communications",           amount: 15000,  fn: "operations" },
      { id: "governance", label: "Governance and operations", amount: 24000, fn: "operations" },
      { id: "oncosts",    label: "Employer on-costs",        amount: 40000,  fn: "operations" },
      { id: "contingency",label: "Contingency",              amount: 57500,  fn: "reserve" }
    ],
    // Order and wording of the by-function line on page 6
    functions: [
      { id: "staffing",   label: "staffing" },
      { id: "delivery",   label: "delivery in schools" },
      { id: "operations", label: "on-costs, operations and communications" },
      { id: "evaluation", label: "evaluation" },
      { id: "reserve",    label: "contingency" }
    ],
    expectedBudgetTotal: 632500,
    // Hypothetical funding mix. NO FUNDS ARE COMMITTED.
    fundingMix: [
      { id: "anchor",     label: "Anchor sponsor",            amount: 250000 },
      { id: "intl",       label: "International grants",      amount: 150000 },
      { id: "philanthropy", label: "Local philanthropy",      amount: 100000 },
      { id: "corporate",  label: "Additional corporate",      amount: 100000 },
      { id: "community",  label: "Community and diaspora",    amount: 32500 }
    ],
    developmentPhase: 90000,          // separate 90-day development phase
    expectedCombined: 722500,         // operating + development, assuming no duplication
    tenSchoolAlternative: 744700,     // annual, NOT additive to the six-school figure
    pilot: { schools: 6, pupilsPerSchool: 30, targetedMin: 24, targetedMax: 48, readingLeads: 6, months: 12 }
  };

  // Derived values (computed, never hand-typed)
  BLOOM_DATA.sum = function (rows) {
    return rows.reduce(function (t, r) { return t + r.amount; }, 0);
  };
  BLOOM_DATA.pct = function (part, whole, dp) {
    var f = Math.pow(10, dp === undefined ? 1 : dp);
    return Math.round((part / whole) * 100 * f) / f;
  };
  // Total of the rows whose function is fnId
  BLOOM_DATA.fnTotal = function (fnId) {
    return BLOOM_DATA.budget.filter(function (r) { return r.fn === fnId; })
      .reduce(function (t, r) { return t + r.amount; }, 0);
  };
  // Every derived figure quoted in the page copy (rendered into [data-fig] spans)
  BLOOM_DATA.figures = function () {
    var D = BLOOM_DATA, total = D.sum(D.budget), mixTotal = D.sum(D.fundingMix);
    var pupils = D.pilot.schools * D.pilot.pupilsPerSchool;
    var anchor = D.fundingMix.filter(function (m) { return m.id === "anchor"; })[0].amount;
    return {
      budgetTotal: D.fmt(total),
      devPhase: D.fmt(D.developmentPhase),
      combined: D.fmt(total + D.developmentPhase),
      tenSchool: D.fmt(D.tenSchoolAlternative),
      perPupil: D.fmt(Math.round(total / pupils)),
      anchorShare: D.pct(anchor, mixTotal, 1).toFixed(1),
      fnSplit: D.functions.map(function (f) { return f.label + " " + D.pct(D.fnTotal(f.id), total, 1).toFixed(1) + "%"; }).join(" · "),
      schools: String(D.pilot.schools),
      pupils: String(pupils),
      targeted: D.pilot.targetedMin + "–" + D.pilot.targetedMax,
      leads: String(D.pilot.readingLeads),
      months: String(D.pilot.months)
    };
  };
  BLOOM_DATA.fmt = function (n) {
    return String(n).replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  };

  if (typeof module !== "undefined" && module.exports) { module.exports = BLOOM_DATA; }
  else { root.BLOOM_DATA = BLOOM_DATA; }
})(this);
