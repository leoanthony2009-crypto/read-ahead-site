/*
 * Bloom Reading Futures 2030: the pilot figures shown in the prospectus.
 * Planning assumptions, not results. This file is public: never add costs or budget figures here.
 */
(function (root) {
  var BLOOM_DATA = {
    pilot: { schools: 2, classesPerSchool: 1, pupilsPerClass: 30, readingLeads: 2, months: 12 }
  };

  // Every figure quoted in the page copy (rendered into [data-fig] spans)
  BLOOM_DATA.figures = function () {
    var p = BLOOM_DATA.pilot;
    return {
      schools: String(p.schools),
      classes: String(p.classesPerSchool),
      pupils: String(p.schools * p.classesPerSchool * p.pupilsPerClass),
      leads: String(p.readingLeads),
      months: String(p.months)
    };
  };

  if (typeof module !== "undefined" && module.exports) { module.exports = BLOOM_DATA; }
  else { root.BLOOM_DATA = BLOOM_DATA; }
})(this);
