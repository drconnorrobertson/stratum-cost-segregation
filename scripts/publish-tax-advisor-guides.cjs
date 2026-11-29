const fs = require('node:fs');
const path = require('node:path');
const cities = require('../content/tax-advisor/cities.json');
const states = require('../content/tax-advisor/states.json');
const markets = require('../content/top-city-markets.json');
const marketByGeoid = new Map(markets.map(([slug, , , , geoid, population, housing]) =>
  [geoid, { slug, population, housing }]));
const worksheet = require('./tax-advisor-worksheet.cjs');
const local = require('../content/tax-advisor/local.json');
const stateTopics = require('../content/tax-advisor/state-topics.json');

const base = 'https://www.stratumcostsegregation.com';
const ae = 'https://www.aetaxadvisors.com';
const hub = '/tax-advisors/';
const worksheetPath = hub + 'compare-proposals/';
const date = '2026-11-29';
const census = 'https://www.census.gov/data/tables/time-series/demo/popest/2020s-total-cities-and-towns.html';
const directory = 'https://irs.treasury.gov/rpo/rpo.jsf';
const irs = 'https://www.irs.gov/tax-professionals/choosing-a-tax-professional';
const localGovernment = 'https://www.usa.gov/state-taxes';
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const link = (url, label) => `<a href="${esc(url)}">${esc(label)}</a>`;
const worksheetLink = () => link(worksheetPath, 'Compare two tax advisor proposals');
const list = items => `<ul>${items.map(item => `<li>${item}</li>`).join('')}</ul>`;
const cityPath = city => `${hub}${city.slug}/`;
const statePath = state => `${hub}${state.toLowerCase()}/`;
const cityLabel = city => `${city.name}, ${city.state}`;
const number = value => value.toLocaleString('en-US');
const alphabetic = (a, b) => a.name.localeCompare(b.name, 'en');
const countyNames = new Intl.ListFormat('en-US');
const sourceLink = source => link(source[1], source[0]);

const scope = [
  ['Planning and implementation', 'A written plan that identifies the assumptions, timing, owner of each action and evidence that implementation is complete. Ask which recommendations depend on a filing or election, and who confirms that it happened.'],
  ['Tax preparation', 'A list of entities, returns and jurisdictions included in the quote, plus a separate estimate for amendments or work on prior years. Ask who signs the return, who answers notices and whether the firm will work with your current CPA.'],
  ['Property analysis', 'A proposed study scope, supporting records and the handoff to the return preparer. Ask who evaluates the deductions you can use, checks state treatment and models the effect of a later sale.'],
  ['Ongoing coverage', 'A clear fee, deliverables, deadlines and charges for extra work. Ask what happens when you add a location, sell a property or receive a notice after the engagement ends.']
];

function scopeTable() {
  return `<table><thead><tr><th scope="col">Work</th><th scope="col">What to request in writing</th></tr></thead>
  <tbody>${scope.map(([label, description]) => `<tr><th scope="row">${esc(label)}</th><td>${esc(description)}</td></tr>`).join('')}</tbody></table>`;
}

function nearbyCities(city) {
  const inState = cities.filter(peer => peer.state === city.state && peer.slug !== city.slug);
  return inState.sort((a, b) => {
    const overlap = peer => peer.counties.filter(county => city.counties.includes(county)).length;
    return overlap(b) - overlap(a) || a.rank - b.rank;
  }).slice(0, 4);
}

function rentalScenario(city, market) {
  const housing = market.housing;
  if (!housing) return '<p>For a purchase, use the deed and closing statement to identify the property interest. Ask the advisor what allocation, use and timing records they need before comparing depreciation options.</p>';
  const [occupied, renters, units, , small, large, older] = housing;
  const percentage = new Intl.NumberFormat('en-US', { style: 'percent', maximumFractionDigits: 1 });
  const formatShare = (count, total) => percentage.format(count / total);
  let example = 'For a single-family rental, ask whether the advisor will distinguish the acquisition from later repairs and improvements, then show each project’s date and supporting invoice in the handoff.';
  if (older / units >= 0.22) {
    example = `The survey also estimates that ${formatShare(older, units)} of local housing units were built before 1950. If you are buying an older property, give the advisor a dated history of additions and replacements. Ask which items the seller previously capitalized and how the new preparer will reconcile the acquired assets and later work.`;
  } else if (large / units >= 0.18) {
    example = `About ${formatShare(large, units)} of housing units are in structures with at least 20 units. For a rental condo, ask how ownership of common areas affects the study scope. Bring the declaration, deed, furnishings inventory and association assessment records for separate review.`;
  } else if (small / units >= 0.20) {
    example = `About ${formatShare(small, units)} of housing units are in structures with two to 19 units. For a small apartment purchase, give the advisor a unit-by-unit lease and renovation timeline. Ask how they would document shared systems and any owner-occupied space.`;
  }
  const tenure = link(`https://data.census.gov/table/ACSDT5Y2024.B25003?g=160XX00US${city.geoid}`, 'Census housing tenure');
  const structure = link(`https://data.census.gov/table/ACSDT5Y2024.B25024?g=160XX00US${city.geoid}`, 'units by structure size');
  const age = link(`https://data.census.gov/table/ACSDT5Y2024.B25034?g=160XX00US${city.geoid}`, 'building age');
  return `<p>The 2020–2024 American Community Survey estimates that renters occupy ${formatShare(renters, occupied)} of occupied housing units in ${esc(city.name)}. ${example} These citywide figures are survey estimates. Use your property records to make the actual decision. See ${tenure}, ${structure} and ${age}.</p>`;
}

function cityContent(city, market) {
  const [state, agencyUrl, agencyName] = states[city.state];
  const label = cityLabel(city);
  const counties = countyNames.format(city.counties);
  const stateTopic = stateTopics[city.state];
  const localTopic = local[city.slug];
  const peers = nearbyCities(city);
  const sharedCounty = peers.find(peer => peer.counties.some(county => city.counties.includes(county)));
  const censusProfile = `https://data.census.gov/profile?g=160XX00US${city.geoid}`;
  const addressExample = city.counties.length > 1
    ? `Compare the parcel or workplace address with the county and city records before you combine receipts. For instance, keep separate entries for operations in ${esc(city.counties[0])} and ${esc(city.counties[1])}. Ask which return, registration or withholding review needs each address.`
    : `Start with the parcel or workplace address in ${esc(counties)}. ${sharedCounty ? `For example, an operation in ${esc(sharedCounty.name)} can share a county with ${esc(city.name)} and still be in a different municipality. ` : ''}Ask the advisor to verify city boundaries, especially if the business uses a mailing address in ${esc(city.name)} for activity elsewhere.`;

  return `<p class="tax-guide-lead">The best tax advisor for your situation should be able to explain what they would do for your business or rental, where you may need to file, and who will carry out the plan. Use this guide to compare providers serving ${esc(label)}, including AE Tax Advisors’ nationwide practice.</p>
  <section aria-labelledby="local-review">
    <h2 id="local-review">What to check in ${esc(city.name)} before you hire</h2>
    <p>The Census Bureau identifies ${esc(counties)} in its county breakdown for ${esc(city.name)}. ${addressExample}</p>
    ${localTopic ? `<p>${esc(localTopic[2])} ${sourceLink(localTopic)}.</p>` : ''}
    ${stateTopic ? `<p>${esc(stateTopic[2])} ${sourceLink(stateTopic)}.</p>` : `<p>Ask the advisor to use ${link(agencyUrl, agencyName)} with your activity and tax year in hand. Have them confirm registrations, returns and estimated payments for each entity and document any city or county offices that need a follow-up. Keep the most recent registration and filing confirmations so the new advisor can identify gaps and duplicate accounts.</p>`}
    <p>On your first call, give the advisor four location details: where you live, where each entity operates, where employees perform work and where every rental sits. If any of those changed during the year, include the date. For remote work, bring the employee work locations and payroll registers. For rental platforms, ask who checks booking statements against any lodging taxes collected by the platform or by you.</p>
  </section>
  <section>
    <h2>Compare a real example before you choose</h2>
    <h3>Adding a second location or hiring across state lines</h3>
    <p>Suppose your business has one operation in ${esc(city.name)} and plans to ${sharedCounty ? `open a second site in ${esc(sharedCounty.name)}` : 'hire someone who works outside the state'}. Give each advisor the expected start date, addresses, payroll estimates and expected receipts by activity. Ask for the first three actions they would take, the records they need and which party owns implementation. Look for a concrete answer that distinguishes payroll setup, registration and tax filing. A proposal should explain follow-up even if your bookkeeper or payroll provider handles it.</p>
    <h3>Buying or renovating a rental in ${esc(city.name)}</h3>
    <p>Bring the closing statement, parcel details, itemized renovation invoices, the date the property was available for rent and any expected sale date. Ask how the advisor would compare your existing depreciation schedule with a study scenario, then identify the preparer who would implement the result. Request a projection with federal and state treatment shown separately and assumptions you can review. For an existing rental, bring the prior depreciation schedule and discuss how a change would be reported before you hire a study provider.</p>
    ${rentalScenario(city, market)}
    <p>${link('/' + market.slug + '/', `Review cost segregation in ${city.name}`)} or ${link('/pricing/', 'review separate study pricing')} before requesting a proposal.</p>
  </section>
  <section>
    <h2>Put competing quotes on the same scope</h2>
    <p>Give each provider the same facts and ask for a written breakdown. Record the price for the services you expect to use in the first year, including filings and outside specialists. Compare that total against the advisor’s process for turning recommendations into completed work.</p>
    ${scopeTable()}
    <p>${worksheetLink()} against the same fee categories, filings and implementation scope.</p>
    <p>Ask for a sample deliverable with client details removed. A decision-ready plan should show the alternatives considered, factual assumptions, the next dates and who owns each task. A list of ideas can help you start a discussion. A written implementation assignment tells you what is due and who is responsible.</p>
  </section>
  <section>
    <h2>Verify credentials and who handles your work</h2>
    <p>Ask who will prepare and sign your return, who leads planning and who can represent you if a notice arrives. Look up relevant listed credentials in the ${link(directory, 'IRS preparer directory')} and verify a CPA or attorney license with the issuing authority. The IRS directory includes preparers with select credentials and qualifications. Use the ${link(irs, 'IRS guide to choosing a tax professional')} to check the scope of a credential and what to expect from a paid preparer.</p>
    <p>Before sharing complete returns or account details, confirm the firm’s secure document process and who has access. Bring an entity list, a short description of the decision and deadline, and the jurisdictions you already know about to an initial conversation.</p>
  </section>
  <section class="tax-guide-panel">
    <h2>Discuss your plan with AE Tax Advisors</h2>
    <p>AE Tax Advisors provides nationwide tax planning for business owners and real estate investors. Stratum publishes this guide and performs property-level cost segregation studies. Ask AE about advisory scope, the handoff to your preparer and how your ${esc(state)} facts affect the proposed work.</p>
    <p>${link(ae + '/compare/', 'Compare advisory approaches and published scope')}</p>
    <a class="btn btn-gold" href="${ae}/discovery/">Book an AE Tax Advisors call</a>
  </section>
  <section>
    <h2>Questions to ask before signing</h2>
    <details><summary>Do I need a tax advisor with an office in ${esc(city.name)}?</summary><p>Ask any advisor serving you to explain the location-specific part of your engagement, identify which filings they handle and put the scope in writing. If you need to meet in person, verify the office address and meeting availability directly.</p></details>
    <details><summary>Can I use a tax advisor and keep my current CPA?</summary><p>Ask both professionals to confirm who signs returns, updates depreciation and implements elections or changes. Put the assignments and dates in writing so an action does not fall between firms.</p></details>
    <details><summary>What makes a tax advisor a good fit for a business owner or landlord?</summary><p>Look for experience with the actual decision you face, transparent fees, relevant credentials and a written handoff. Have each advisor explain the first step using your activity, jurisdictions and deadlines.</p></details>
  </section>
  <section>
    <h2>${esc(city.name)} sources and related guides</h2>
    <p>The Census Bureau estimated ${number(city.population)} residents in July 2025, compared with ${number(city.previous)} in July 2024. This place ranks ${city.rank} in the Census table used for coverage. Use the sources below to confirm geography and review current guidance for your filing year.</p>
    ${list([link(census, 'Census Bureau population ranking and county data'), link(censusProfile, city.name + ' Census profile'), link(agencyUrl, agencyName), link(localGovernment, 'USAGov state and local tax contacts')])}
    <p>${link(statePath(city.state), `All ${state} city guides`)}</p>
    ${peers.length ? `<h3>${sharedCounty ? 'Related cities by county and state' : 'Other cities in ' + esc(state)}</h3>${list(peers.map(peer => link(cityPath(peer), `Tax advisor guide for ${peer.name}`))) }` : ''}
  </section>`;
}

module.exports = function publishTaxAdvisorGuides(output) {
  const cityPaths = new Set(cities.map(cityPath));
  if (cities.length !== 500 || cityPaths.size !== 500 ||
      cities.some((city, index) => !states[city.state] || !city.counties.length ||
        !/^\d{7}$/.test(city.geoid) || marketByGeoid.get(city.geoid)?.population !== city.population ||
        city.rank !== index + 1 ||
        (index && city.population > cities[index - 1].population))) {
    throw Error('Invalid Census tax advisor city coverage');
  }

  const homeFile = path.join(output, 'index.html');
  const home = fs.readFileSync(homeFile, 'utf8');
  const nav = home.match(/<nav class="nav"[\s\S]*?<\/nav>/)?.[0];
  const footer = home.match(/<footer class="footer"[\s\S]*?<\/footer>/)?.[0];
  if (!nav || !footer) throw Error('Missing Stratum navigation or footer');
  const sitemapFile = path.join(output, 'sitemap.xml');
  let xml = fs.readFileSync(sitemapFile, 'utf8');
  const published = new Set();

  function publish(route, title, description, heading, trail, body, type) {
    const canonical = base + route;
    const crumbs = [['/', 'Stratum'], ...trail, [route, heading]];
    const structured = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': type, headline: heading, name: heading, url: canonical, description,
          datePublished: date, inLanguage: 'en-US',
          publisher: { '@type': 'Organization', name: 'Stratum Cost Segregation', url: base + '/' } },
        { '@type': 'BreadcrumbList', itemListElement: crumbs.map(([url, name], index) => ({
          '@type': 'ListItem', position: index + 1, name, item: base + url
        })) }
      ]
    };
    const html = `<!doctype html>
<html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">
<meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(description)}">
<meta property="og:type" content="${type === 'Article' ? 'article' : 'website'}">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/assets/tax-advisor-guides.css">
<script defer src="/assets/shared-site-navigation.js"></script>
<script type="application/ld+json">${JSON.stringify(structured).replace(/</g, '\\u003c')}</script>
</head><body>${nav}
<main class="tax-guide" id="main-content">
<nav aria-label="Breadcrumb"><ol>${crumbs.slice(0, -1).map(([url, name]) => `<li>${link(url, name)}</li>`).join('')}<li aria-current="page">${esc(heading)}</li></ol></nav>
<h1>${esc(heading)}</h1>
${body}
</main>${footer}</body></html>`;
    const file = path.join(output, route.slice(1), 'index.html');
    if (published.has(canonical) || fs.existsSync(file) || xml.includes(`<loc>${canonical}</loc>`)) {
      throw Error('Tax advisor guide collides with existing URL: ' + canonical);
    }
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, html);
    published.add(canonical);
  }

  const allStates = Object.keys(states).sort((a, b) => states[a][0].localeCompare(states[b][0], 'en'));
  publish(hub, 'How to Find the Best Tax Advisor | 500 City Guides', 'Compare tax advisors for a business or rental property. Browse 500 city guides with local tax resources, credential checks, scope questions and an introduction to AE Tax Advisors.', 'Find the Best Tax Advisor for Your Situation', [],
    `<p class="tax-guide-lead">Find your city, check which jurisdictions matter, and take a consistent set of questions to every tax advisor you interview.</p>
    <section><h2>Browse 500 cities by state</h2><ul class="tax-guide-grid">${allStates.map(state => {
      const count = cities.filter(city => city.state === state).length;
      return `<li>${link(statePath(state), states[state][0])} <span>(${count})</span></li>`;
    }).join('')}</ul></section>
    <section><h2>Start with the work you need</h2><p>Write down the decision, its deadline, which entities it affects and the expected end product. Ask each advisor for pricing and responsibility in the same categories.</p>${scopeTable()}<p>${worksheetLink()} with a printable worksheet.</p></section>
    <section><h2>How this directory was built</h2><p>Coverage uses the 500 largest incorporated places in the July 2025 Census Bureau ranking. Some entries use the Census-defined portion of a consolidated city. Population determines coverage. The guides explain how to evaluate providers and introduce AE Tax Advisors’ nationwide planning services. Stratum publishes the directory and provides separate cost segregation studies.</p>
    ${list([link(census, 'Census Bureau ranking'), link(irs, 'IRS guidance for choosing a tax professional'), link(ae + '/', 'AE Tax Advisors')])}</section>`,
    'CollectionPage');

  publish(worksheetPath, 'Tax Advisor Proposal Comparison Worksheet | Stratum',
    'Compare two tax advisor quotes, calculate known first-year fees and record what each firm will file and implement. Print or save your comparison.',
    'Tax Advisor Proposal Comparison Worksheet', [[hub, 'Tax advisor guides']], worksheet, 'WebPage');

  for (const code of allStates) {
    const [name, agencyUrl, agencyName] = states[code];
    const group = cities.filter(city => city.state === code).sort(alphabetic);
    publish(statePath(code), `Tax Advisor Guides for ${name} | Stratum`,
      `Explore tax advisor guides for ${name}, including city-level jurisdiction questions, official tax resources and how to compare a written engagement.`,
      `Tax Advisor Guides for ${name}`, [[hub, 'Tax advisor guides']],
      `<p class="tax-guide-lead">Choose your city to prepare for a business or rental tax planning conversation in ${esc(name)}.</p>
      <section><h2>City guides</h2><ul class="tax-guide-grid">${group.map(city => `<li>${link(cityPath(city), city.name)}</li>`).join('')}</ul></section>
      <section><h2>${esc(name)} tax resources</h2><p>Use ${link(agencyUrl, agencyName)} to find the forms or agencies relevant to your tax year. Bring current and prior work, residence and property addresses to your advisor.</p>
      ${stateTopics[code] ? `<p>${esc(stateTopics[code][2])} ${sourceLink(stateTopics[code])}.</p>` : ''}
      <p>${link(localGovernment, 'Find county and municipal tax contacts')} or ${link(directory, 'check preparer credentials through the IRS directory')}.</p></section>`,
      'CollectionPage');
  }

  for (const city of cities) {
    const label = cityLabel(city);
    const market = marketByGeoid.get(city.geoid);
    publish(cityPath(city), `How to Find the Best Tax Advisor in ${label}`,
      `Compare tax advisors serving ${label}. Check local and state tax resources, prepare questions for business or rental planning, and evaluate AE Tax Advisors.`,
      `How to Find the Best Tax Advisor in ${label}`,
      [[hub, 'Tax advisor guides'], [statePath(city.state), states[city.state][0]]], cityContent(city, market), 'Article');
    const marketFile = path.join(output, market.slug, 'index.html');
    const marketHtml = fs.readFileSync(marketFile, 'utf8');
    if (!marketHtml.includes('</main>')) throw Error('Missing main content for ' + market.slug);
    const related = `<p>Comparing help with the broader tax plan? ${link(cityPath(city), `See how to choose a tax advisor in ${city.name}`)}.</p>`;
    fs.writeFileSync(marketFile, marketHtml.replace('</main>', related + '</main>'));
  }

  for (const route of ['/', '/locations/', '/about/']) {
    const file = path.join(output, route.slice(1), 'index.html');
    const html = fs.readFileSync(file, 'utf8');
    const card = `<aside class="tax-guide-discovery" aria-label="Tax advisor guides" style="max-width:1120px;margin:30px auto;padding:20px"><h2>How to choose a tax advisor</h2><p>Compare advisory scope and check local tax resources for your business or rental. ${link(hub, 'Browse the city-by-city tax advisor guides')}.</p></aside>`;
    if (!/<footer\b/i.test(html)) throw Error('Missing footer at ' + route);
    fs.writeFileSync(file, html.replace(/<footer\b/i, tag => card + tag));
    xml = xml.replace(/<url>\s*<loc>(.*?)<\/loc>([\s\S]*?)<\/url>/g, (entry, url, tail) => {
      if (url !== base + route) return entry;
      if (/<lastmod>/.test(tail)) return entry.replace(/<lastmod>(.*?)<\/lastmod>/,
        (_, prior) => `<lastmod>${prior > date ? prior : date}</lastmod>`);
      return entry.replace('</url>', `<lastmod>${date}</lastmod></url>`);
    });
  }

  if (published.size !== cities.length + allStates.length + 2 || !xml.includes('</urlset>')) {
    throw Error('Unexpected tax advisor sitemap coverage');
  }
  const entries = [...published].map(url => `  <url><loc>${url}</loc><lastmod>${date}</lastmod></url>`).join('\n');
  fs.writeFileSync(sitemapFile, xml.replace('</urlset>', entries + '\n</urlset>'));
  for (const asset of ['tax-advisor-guides.css', 'tax-advisor-worksheet.js']) {
    fs.copyFileSync(path.join(__dirname, '../assets', asset), path.join(output, 'assets', asset));
  }
  console.log(`Published ${cities.length} city tax advisor guides and ${allStates.length + 1} directories, and a proposal worksheet`);
};
