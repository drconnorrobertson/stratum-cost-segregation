const fs = require('node:fs');
const path = require('node:path');

const reviewed = '2026-12-15';
const irsGuide = 'https://www.irs.gov/pub/irs-pdf/p5653.pdf';
const guides = [
  {
    slug: 'remote-vs-on-site-cost-segregation',
    title: 'Remote vs. On-Site Cost Segregation Studies',
    description: 'Compare property evidence, access and inspection fees before choosing a remote or on-site cost segregation study.',
    intro: 'Ask each study firm how it will verify the quantities and uses that drive its analysis. Some properties have current plans and good photographs. Others need a walkthrough to resolve conflicting construction records or distinguish tenant systems from building-wide systems.',
    rows: [
      ['Acquired single-family rental', 'Closing records, room and exterior photographs, improvement invoices', 'Who checks the measurements and fills gaps in the photo record?'],
      ['Occupied apartments', 'Unit layouts, renovation vintages, common areas and a property manager available for access', 'Which units will be seen and how are inaccessible units and exceptions recorded?'],
      ['Industrial or medical property', 'Plans, equipment schedules and access to specialized systems', 'Who verifies the systems in use and how is travel priced if an on-site visit is added?']
    ],
    example: 'Two providers quote the same fourplex. One proposes a video walkthrough with the manager. The other quotes an in-person visit. Give both the same unit list and flag the unit with a different remodel date. Ask how each method will document that unit, and request the added fee if access requires a second visit.',
    links: [['small-property-cost-segregation-companies', 'Compare firms for small rentals'], ['cost-seg-atlas-vs-cost-seg-smart', 'Compare Atlas and Cost Seg Smart deliverables'], ['re-cost-seg-pricing', 'Review R.E. Cost Seg inspection tiers']]
  },
  {
    slug: 'cost-segregation-audit-support-comparison',
    title: 'Compare Cost Segregation Audit Support Terms',
    description: 'Check written responses, workpapers, representation, time limits and exclusions in a cost segregation study contract.',
    intro: 'Ask for the exact contract language before assigning a dollar value to audit support. Verify who answers a technical question about the report, who communicates with the examiner, and how long the provider keeps the evidence.',
    rows: [
      ['Written technical response', 'Methodology, asset classifications and cost support', 'Who prepares the response, what is the turnaround, and how many rounds are included?'],
      ['Workpaper access', 'Source records, quantities, cost calculations and reconciliation', 'Can the CPA obtain the file, and what are the retention and notice terms?'],
      ['Representation or meeting attendance', 'Scope of communication with the examiner and the role of the filing CPA', 'Who is authorized to attend or represent the taxpayer, and what is separately charged?']
    ],
    example: 'Suppose an examiner asks why certain electrical improvements were grouped with equipment. Read the proposal for who can reproduce the classification rationale, locate the underlying quantities and send a written explanation to your CPA. Then ask who handles any formal response for the taxpayer.',
    links: [['cost-segregation-company-reviews', 'Evaluate provider reviews'], ['cost-seg-atlas-vs-stratum', 'Compare the Atlas export with a Stratum study'], ['quote-checklist', 'Review the written proposal checklist']]
  },
  {
    slug: 'cost-segregation-portfolio-sampling',
    title: 'Cost Segregation Portfolio Sampling and Fees',
    description: 'Compare per-building studies and sampling proposals for rental portfolios, apartments, and recurring acquisitions.',
    intro: 'A portfolio quote should identify which properties will be studied, which share a proposed sampling method, and how the final schedules reconcile to the owner’s asset ledger. Similar floor plans can still have different costs, remodels and site improvements.',
    rows: [
      ['Group properties', 'Layout, building age, use and renovation history', 'What makes a building eligible for the group, and what triggers its removal?'],
      ['Document coverage', 'Sampled properties, exceptions, and observations from inaccessible areas', 'How is the sample selected and how are outliers handled?'],
      ['Deliver schedules', 'Building-level basis, entity and placed-in-service periods', 'Do costs reconcile for each property and can the CPA update each entity’s books?']
    ],
    example: 'A buyer acquires six apartment buildings. Four use one layout and underwent the same renovation program. The other two have different systems and undocumented tenant work. Ask the provider to price the common work and the two exceptions explicitly. Require a property-by-property schedule even if parts of the investigation can be shared.',
    links: [['commercial-cost-segregation-companies', 'Compare commercial and multifamily providers'], ['cbiz-vs-stratum', 'Compare portfolio coordination with CBIZ and Stratum'], ['cost-segregation-specialists', 'Review specialist study options']]
  },
  {
    slug: 'cost-segregation-study-turnaround',
    title: 'Cost Segregation Study Turnaround and Rush Fees',
    description: 'Compare when a cost segregation timeline starts, what delays delivery, and what a rush fee actually covers.',
    intro: 'A quoted timeline has value once you know its starting event and what the provider will deliver. Ask for a date tied to complete intake, the site visit, or another defined milestone, and reserve time for your CPA to review the final schedules.',
    rows: [
      ['Complete intake', 'Closing statement, site records, asset ledger and named contact', 'Who confirms completeness and what happens if an invoice arrives late?'],
      ['Rushed delivery', 'Report, schedules, technical review and corrections', 'Does the fee accelerate a draft or the full reviewed report, and what happens if the date slips?'],
      ['CPA implementation', 'Scheduled handoff, reconciliation and follow-up', 'How much review time is reserved before the filing deadline?']
    ],
    example: 'If your CPA needs the final schedules on a Friday, ask the provider to work backward from that handoff date. Confirm which documents must be accepted before the clock starts and whether weekend or holiday days count. Ask for the rush charge in writing alongside the standard price and delivery date.',
    links: [['caliber-cost-segregation-pricing', 'Review Caliber pricing and rush add-ons'], ['re-cost-seg-pricing', 'Review R.E. Cost Seg tiers'], ['cost-segregation-company-pricing', 'Compare published vendor fees']]
  }
];

module.exports = function buildStudyGuides({page, out}) {
  const anchor = ([slug, title]) => `<a href="/compare/${slug}/">${title}</a>`;
  const directory = `<section><h2>Compare the work behind a cost segregation quote</h2><ul>${guides.map(guide => `<li>${anchor([guide.slug, guide.title])}</li>`).join('')}</ul></section>`;
  for (const guide of guides) {
    const rows = guide.rows.map(([label, evidence, question]) => `<tr><th scope="row">${label}</th><td>${evidence}</td><td>${question}</td></tr>`).join('');
    page(guide.slug, guide.title, guide.description,
      `<section><h2>What to compare before signing</h2><p>${guide.intro}</p>
       <div class="table-scroll"><table><thead><tr><th>Decision</th><th>What to review</th><th>Question for the proposal</th></tr></thead><tbody>${rows}</tbody></table></div></section>
       <section><h2>Example buyer decision</h2><p>${guide.example}</p>
       <p>For report documentation, cost reconciliation and study methodology, see the <a href="${irsGuide}">IRS Cost Segregation Audit Technique Guide</a>.</p></section>
       <section><h2>Continue comparing proposals</h2><ul>${guide.links.map(item => `<li>${anchor(item)}</li>`).join('')}</ul></section>`,
      [{source: irsGuide, reviewed}]);
  }

  const atlasLinks = `<section><h2>Compare Cost Seg Atlas outputs</h2>
    <p>${anchor(['cost-seg-atlas-vs-cost-seg-smart', 'Cost Seg Atlas vs Cost Seg Smart'])} covers educational analysis and a provider-delivered study. ${anchor(['cost-seg-atlas-vs-stratum', 'Cost Seg Atlas vs Stratum'])} covers the evidence and handoff for a scoped study.</p></section>`;
  for (const slug of ['', 'alternatives', 'cost-seg-atlas-pricing', 'cost-seg-atlas-alternatives', 'cost-seg-smart-pricing']) {
    const file = path.join(out, 'compare', slug, 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    fs.writeFileSync(file, html.replace('<section class="connection">', (slug ? atlasLinks : directory + atlasLinks) + '<section class="connection">'));
  }
};

module.exports.atlasEvidence = function atlasEvidence(slug) {
  if (slug !== 'cost-seg-atlas-vs-stratum' && slug !== 'cost-seg-atlas-vs-cost-seg-smart') return '';
  const cp = slug === 'cost-seg-atlas-vs-stratum'
    ? 'For a 1,700-square-foot property, Stratum’s published study fee is $2,000. Ask Stratum how its report will reconcile the basis, document a later remodel and support your CPA after delivery.'
    : 'Cost Seg Smart shows $495 for an eligible single-family rental, STR or condo purchased below $300,000. Ask which tier covers your exact property and what property evidence is checked before delivery. <a href="https://costsegsmart.com/pricing/">Cost Seg Smart fee schedule</a>.';
  return `<section><h2>Compare the deliverables before the dollar amounts</h2>
    <p>Atlas lists a $395 educational analysis and describes an export with supporting records. Its pricing page specifies that the analysis is unsigned. Ask your CPA if they would use it for preliminary review and what separate study work they would require. <a href="https://costseg.2911tech.com/pricing">Atlas pricing and product scope</a>.</p>
    <p>${cp}</p>
    <p>Give both providers the same example: a rental with closing documents and $40,000 of later improvements. Ask whether the analysis keeps the acquisition and improvements in distinct schedules, who verifies the inputs, and what document your CPA can retain.</p></section>`;
};
