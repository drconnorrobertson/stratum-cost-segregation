const research = require('./content/competitor-comparisons/december-buyer-research.json');
const pricing = require('./content/study-pricing.json');

const escape = value => String(value).replace(/[&<>"']/g, character =>
  ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[character]));

const alternativesPath = key => '/compare/' + key + '-alternatives/';
const pricingPath = key => '/compare/' + key + '-pricing/';
const directPath = key => '/compare/' + key + '-vs-stratum/';

function providerBlock(key) {
  const provider = research.providers[key];
  if (!provider) return '';
  return `<section aria-labelledby="provider-scope"><h2 id="provider-scope">What to compare with ${escape(provider.name)}</h2>
    <p>${escape(provider.decision)}</p>
    <p>${escape(provider.offer)} <a href="${escape(provider.source)}">Provider information checked December 15, 2026</a>.</p>
    <p><strong>Ask before signing:</strong> ${escape(provider.question)}</p></section>`;
}

function shortlist() {
  const rows = Object.entries(research.providers).map(([key, provider]) =>
    `<tr><th scope="row">${escape(provider.name)}</th><td>${escape(provider.offer)} <a href="${escape(provider.source)}">${escape(provider.name)} source</a></td>
      <td>${escape(provider.question)}</td><td><a href="${alternativesPath(key)}">${escape(provider.name)} alternatives</a><br>
      <a href="${directPath(key)}">${escape(provider.name)} vs Stratum</a><br><a href="${pricingPath(key)}">${escape(provider.name)} pricing</a></td></tr>`).join('');
  return `<section aria-labelledby="provider-shortlist"><h2 id="provider-shortlist">Compare cost segregation companies by study scope</h2>
    <p>Start with the work you need. A standalone property study, a software report and a study coordinated with your existing advisory firm can carry different responsibilities for you and your CPA.</p>
    <p>Stratum publishes this guide and sells engineering-based studies at <a href="/pricing/">$1 per square foot with a $2,000 minimum per property</a>. For a 1,800-square-foot rental the study fee is $2,000. For a 4,200-square-foot property it is $4,200. Use the same property scope when comparing written quotes.</p>
    <div class="table-scroll"><table><caption>Provider information checked December 15, 2026</caption>
    <thead><tr><th>Provider</th><th>Published offering</th><th>What to confirm</th><th>Comparison guides</th></tr></thead>
    <tbody>${rows}</tbody></table></div>
    <p>Ask for a redacted report showing how asset classifications are supported and how allocated costs reconcile to the project total. See the <a href="https://www.eitc.irs.gov/pub/irs-access/p5653_accessible.pdf#page=31">IRS guide to study documentation</a> and <a href="/compare/quote-checklist/">use the quote checklist</a> with each provider.</p>
    <p><a href="/compare/cost-segregation-specialists/">Browse cost segregation specialists by study type and fee</a></p>
    <p><a class="button" data-discovery href="${pricing.bookingPath}">${pricing.cta}</a></p></section>`;
}

function reviewedOn(slug) {
  const provider = slug.replace(/-(?:alternatives|vs-stratum)$/, '');
  return ['', 'alternatives', 'cost-segregation-specialists'].includes(slug) || research.providers[provider] ? research.reviewed : '';
}

const specialistAlternatives = {
  'caliber-cost-segregation': ['re-cost-seg', 'wecostseg', 'cost-seg-smart', 'maven-cost-segregation'],
  wecostseg: ['re-cost-seg', 'basis-cost-segregation', 'maven-cost-segregation', 'cost-seg-smart'],
  smartcostseg: ['cost-seg-smart', 're-cost-seg', 'basis-cost-segregation', 'morris-cost-seg-consultants'],
  'morris-cost-seg-consultants': ['cssi', 'madison-specs', 'maven-cost-segregation', 'caliber-cost-segregation']
};

function specialistsPage(providers, evidence) {
  const keys = [...research.specialists, 're-cost-seg', 'seneca-cost-segregation',
    'basis-cost-segregation', 'cost-seg-smart', 'maven-cost-segregation', 'cssi'];
  const rows = keys.map(key => {
    const provider = providers.find(item => item.slug === key);
    return `<tr><th scope="row">${escape(provider.name)}</th><td>${escape(provider.fit)}</td>
      <td>${escape(evidence[key]?.price || 'Request a fee for the proposed study.')}</td>
      <td><a href="${pricingPath(key)}">${escape(provider.name)} pricing</a><br>
      <a href="${alternativesPath(key)}">${escape(provider.name)} alternatives</a><br>
      <a href="${directPath(key)}">Compare with Stratum</a></td></tr>`;
  }).join('');
  return `<section><h2>Shortlist a specialist for your property</h2>
    <p>These firms offer standalone cost segregation studies or reviewed reports. Some also offer related services. Stratum publishes this comparison and offers engineering-based studies at <a href="/pricing/">$1 per square foot with a $2,000 minimum per property</a>.</p>
    <div class="table-scroll"><table><caption>Specialist providers and published fee context</caption>
    <thead><tr><th>Provider</th><th>What buyers compare</th><th>Fee context</th><th>Research guides</th></tr></thead>
    <tbody>${rows}</tbody></table></div>
    <h3>Small rentals and short-term rentals</h3><p>Compare a reviewed residential report with a scoped property study. Confirm eligible basis, square footage, unit count and treatment of improvements before using an entry price.</p>
    <h3>Commercial buildings and portfolios</h3><p>Ask for the number of buildings and site visits included, how each schedule ties to the asset ledger, and who supports it after filing.</p>
    <p><a href="/compare/quote-checklist/">Use the same quote checklist for each provider</a>.</p></section>`;
}

module.exports = {providerBlock, shortlist, reviewedOn, specialistAlternatives, specialistsPage};
