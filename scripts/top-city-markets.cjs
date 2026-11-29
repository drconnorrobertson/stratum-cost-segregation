'use strict';

const fs = require('node:fs');
const path = require('node:path');
// Rows use 2025 Population Estimates Program place IDs. Housing counts use
// ACS 2020–2024 B25003 (tenure), B25024 (structure size) and B25034 (age).
// Null means the place does not occur in all three tables for that vintage.
const markets = require('../content/top-city-markets.json');
const origin = 'https://www.stratumcostsegregation.com';
const populationSource = 'https://www.census.gov/data/tables/time-series/demo/popest/2020s-total-cities-and-towns.html';
const discovery = '/cost-seg-discovery/';
const directory = '/locations/cities/';
const releaseDate = '2026-11-29';
const number = new Intl.NumberFormat('en-US');
const percent = new Intl.NumberFormat('en-US', {style: 'percent', maximumFractionDigits: 1});
const escape = text => String(text).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[char]);
const link = (url, label) => `<a href="${escape(url)}">${escape(label)}</a>`;
const list = links => `<ul>${links.map(item => `<li>${item}</li>`).join('')}</ul>`;
const table = (headers, rows) => `<table><thead><tr>${headers.map(header => `<th scope="col">${escape(header)}</th>`).join('')}</tr></thead><tbody>${rows.map(([label, value]) => `<tr><th scope="row">${escape(label)}</th><td>${escape(value)}</td></tr>`).join('')}</tbody></table>`;
const stateUrl = city => `${directory}${city.code.toLowerCase()}/`;
const cityUrl = city => `/${city.slug}/`;
const cityLabel = city => `${city.name}, ${city.code}`;
const censusTable = (city, id) => `https://data.census.gov/table/ACSDT5Y2024.${id}?g=160XX00US${city.geoid}`;

const scenarios = {
  house: {
    title: 'A furnished house with post-closing upgrades',
    facts: 'Consider a house bought with seller furnishings, followed by a driveway resurfacing and replacement appliances. Keep the settlement statement, signed seller inventory and post-closing receipts in separate groups. Mark whether the driveway work was a repair or a larger project for your preparer to evaluate.',
    review: 'Walk the site with the survey or parcel sketch and label the drive, fencing, detached structures and shared access. Record who owns each item and how it serves the rental. On the inside, match appliance serial numbers or photos to the inventory so replacement purchases do not overlap with acquired items.',
    report: 'Ask for an acquisition schedule tied to the purchase basis and a separate schedule for later additions. Have the preparer confirm when the dwelling and any later capital projects were ready for their intended use.',
  },
  small: {
    title: 'A small multifamily acquisition with shared systems',
    facts: 'Consider a four-unit property with three occupied units and a fourth under renovation. Make a unit-by-unit list of appliances, finishes and owner-funded work. Keep a separate list for shared systems, including central heat, the main electrical service and surfaces used by all tenants.',
    review: 'Use building plans or a floor sketch to match photos and invoices to each unit. If the seller bundled costs, request itemized contractor scopes and prior asset schedules if available. Identify any owner-occupied space, since an allocation of use may affect the portion analyzed.',
    report: 'Ask the study team how common elements and unit-specific assets are reconciled. Give your preparer the lease, vacancy and construction timeline, including when renovated space was available for rent.',
  },
  large: {
    title: 'A condo or apartment property with common amenities',
    facts: 'Consider a condo purchase that includes furniture and access to a shared garage, gym or courtyard. Identify which assets the buyer acquired, which the association owns and which the owner later bought. An association budget or special assessment can help explain work, but ownership documents and invoices are needed to understand its treatment.',
    review: 'Read the deed and declaration alongside the closing documents and furnished-property inventory. For a whole apartment building, use a rent roll, plan set and site survey to map unit equipment, tenant spaces and owner-controlled common assets.',
    report: 'Have the report identify its ownership boundaries and how the acquired inventory ties to the ledger. Ask your preparer to review any assessment, leasehold interest or separately deeded space before entering assets.',
  },
  older: {
    title: 'An older rental with work completed in several years',
    facts: 'Consider a property whose listing describes a full renovation, but whose records show separate electrical, roof and unit-finish projects. Request permits, contractor scopes and change orders. Organize the file by project, payer and completion date so an invoice for one completed phase is not attributed to another.',
    review: 'Use photos to distinguish retained components from replacements. Compare prior depreciation schedules with construction records, and flag costs already capitalized. For an older property where original invoices are missing, ask what documentation supports reconstructed quantities and costs.',
    report: 'Request a clear distinction between acquired assets and subsequent improvements. If a study is being considered after several years of depreciation, ask your CPA which implementation procedure applies and how prior reporting affects the decision.',
  },
};

function profile(city) {
  const area = cityLabel(city);
  const facts = [['July 2025 population estimate', number.format(city.population)]];
  let scenario = scenarios.house;
  let context = 'For this geography, the population estimate serves as the local reference. Start the property review with the recorded parcel, the building configuration and the owner’s acquisition documents.';
  let sources = [link(populationSource, 'Census Bureau 2025 city and town population estimates')];

  if (city.housing) {
    const [occupied, renters, all, one, small, large, older] = city.housing;
    const share = (count, total) => `${number.format(count)} (${percent.format(count / total)})`;
    facts.push(
      ['Renter-occupied units, share of occupied units', share(renters, occupied)],
      ['One-unit structures, share of all housing units', share(one, all)],
      ['Units in 2–19 unit structures, share of all housing units', share(small, all)],
      ['Units in structures with 20+ units, share of all housing units', share(large, all)],
      ['Housing units built before 1950, share of all housing units', share(older, all)],
    );
    context = `The Census survey estimates ${number.format(renters)} renter-occupied homes in ${area}, or ${percent.format(renters / occupied)} of occupied units. The latest structure and building-age estimates help you decide which records to gather first. These are citywide survey estimates for 2020–2024. They include a mix of ownership and vacancy statuses and carry sampling uncertainty. Individual property records control the study scope.`;
    if (older / all >= 0.22) {
      scenario = scenarios.older;
      context += ` With about ${percent.format(older / all)} of housing units built before 1950, an acquisition file with multiple renovation dates is a useful example to work through.`;
    } else if (large / all >= 0.18) {
      scenario = scenarios.large;
      context += ` Buildings with at least 20 units account for about ${percent.format(large / all)} of local housing units. If a condo or apartment is the subject property, clarify building and unit ownership first.`;
    } else if (small / all >= 0.20) {
      scenario = scenarios.small;
      context += ` Roughly ${percent.format(small / all)} of housing units are in structures with 2–19 units. Unit-by-unit documentation and the line between shared and dedicated systems can matter for these properties.`;
    } else {
      context += ` One-unit structures account for about ${percent.format(one / all)} of the city's housing units. For a house, the closing file and records for later work are a practical starting point.`;
    }
    sources = sources.concat([
      link(censusTable(city, 'B25003'), 'Census ACS B25003 · Housing tenure'),
      link(censusTable(city, 'B25024'), 'Census ACS B25024 · Units in structure'),
      link(censusTable(city, 'B25034'), 'Census ACS B25034 · Year structure built'),
    ]);
  }

  return `<section id="city-housing-profile"><h2>Housing profile for ${escape(area)}</h2>
  <p>${escape(context)}</p>${table(['Local housing measure', 'Census estimate'], facts)}
  <h3>${scenario.title}</h3><p>Illustrative study scenario for ${escape(city.name)} property owners.</p>
  <p>${scenario.facts}</p><p>${scenario.review}</p><p>${scenario.report}</p>
  <h3>Find the records for your address</h3>
  <p>Start with the parcel identifier on your deed or tax bill, especially if the mailing address and the property's municipality differ. Use the county or city assessor's parcel record to verify the building and land entries, and check the applicable permit office for work completed before your purchase. The assessor's figures can help explain the property record. Ask your preparer what valuation evidence supports the actual acquisition allocation.</p>
  ${list(sources)}</section>`;
}

function guide(city) {
  return `<section id="study-scope"><h2>What a study evaluates</h2>
  <p>Cost segregation starts with depreciable property basis. The report identifies building components and eligible shorter-life assets, explains the classification and reconciles the schedule to the costs under review. Land is excluded from depreciable basis. The return preparer uses the report and the taxpayer's facts to evaluate depreciation, including timing and any limitations.</p>
  <p>For a purchase, start with the closing statement, purchase contract, appraisal or other land-allocation evidence and any separate bill of sale. For new construction or improvements, organize contracts, draw schedules, change orders and final invoices. Tie payments and deposits to the underlying invoices so the same work appears only once.</p>
  <h3>Short-term and long-term rentals</h3>
  <p>For a furnished short-term rental, keep the furnishing inventory, personal-use days and the date the property became available for rent. Verify local operating requirements for the specific address with the applicable authority and association. For a long-term rental, provide the rent roll or leases, property improvements and any existing depreciation schedule. Record changes in use, ownership or rental availability for your preparer.</p>
  ${list([link('/short-term-rental-cost-segregation/', 'Short-term rental studies'), link('/long-term-rental-cost-segregation/', 'Long-term rental studies')])}
  </section>
  <section id="study-feasibility"><h2>Is a study worth commissioning?</h2>
  <p>Ask your preparer to compare tax timing with and without a study using the supported building basis, acquisition and service dates, expected holding period and your ability to use deductions. Include study and filing costs in that comparison. A sale can also change the economics because depreciation can affect the gain and recapture analysis.</p>
  <p>Confirm in writing what the study quote includes, who collects property evidence, how the report treats incomplete records and whether CPA follow-up is included. For an existing rental, bring your latest depreciation schedule before requesting an implementation quote.</p>
  ${list([link('/pricing/', 'Review study pricing and fees'), link('/resources/buyers/sample-cost-segregation-report-walkthrough/', 'See how a study report is organized'), link('https://www.irs.gov/pub/irs-pdf/p5653.pdf', 'IRS Cost Segregation Audit Technique Guide'), link('https://www.irs.gov/publications/p946', 'IRS Publication 946 · How to depreciate property')])}
  </section>
  <section class="cta-banner"><h2>Discuss your ${escape(city.name)} property</h2>
  <p>Bring the property type, acquisition or construction cost, building size, planned use and dates. Stratum can discuss the study scope and deliverables. Your tax preparer can assess how the study would apply to your return.</p>
  <a class="btn btn-gold" href="${discovery}">Book a Cost Seg Discovery Call</a></section>`;
}

module.exports = function buildTopCityMarkets(root) {
  const cities = markets.map(([slug, name, code, state, geoid, population, housing]) =>
    ({slug, name, code, state, geoid, population, housing}));
  if (cities.length !== 500 || new Set(cities.map(city => city.slug)).size !== 500) {
    throw new Error('Expected 500 unique city routes');
  }
  const cityGroups = Map.groupBy(cities, city => city.state);
  const groups = [...cityGroups].sort(([first], [second]) => first.localeCompare(second));
  const hubFile = path.join(root, 'locations/index.html');
  const hub = fs.readFileSync(hubFile, 'utf8');
  const header = hub.match(/<body[^>]*>([\s\S]+?)<main\b/)?.[1];
  const footer = hub.match(/<\/main>([\s\S]+?)<\/body>/)?.[1];
  if (!header || !footer) throw new Error('Location shell is missing navigation or footer');

  const sitemapFile = path.join(root, 'sitemap.xml');
  const sitemap = fs.readFileSync(sitemapFile, 'utf8');
  const routes = new Set();
  const marked = new Set();
  const write = (url, html) => {
    const target = path.join(root, url, 'index.html');
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, html);
    routes.add(url);
  };

  function page(url, heading, description, crumbs, content, serviceArea) {
    const canonical = origin + url;
    const title = heading + ' | Stratum';
    const graph = [{
      '@type': 'BreadcrumbList',
      itemListElement: [...crumbs, [heading, url]].map(([name, route], index) => ({
        '@type': 'ListItem', position: index + 1, name, item: origin + route,
      })),
    }];
    if (serviceArea) graph.push({
      '@type': 'Service', name: heading, url: canonical, serviceType: 'Cost segregation study',
      provider: {'@type': 'Organization', name: 'Stratum Cost Segregation', url: origin + '/'},
      areaServed: {'@type': 'City', name: serviceArea},
    });
    const markup = JSON.stringify({'@context': 'https://schema.org', '@graph': graph}).replace(/</g, '\\u003c');
    write(url, `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${escape(title)}</title><meta name="description" content="${escape(description)}">
<link rel="canonical" href="${canonical}"><meta property="og:url" content="${canonical}">
<meta property="og:title" content="${escape(title)}"><meta property="og:description" content="${escape(description)}">
<link rel="stylesheet" href="/style.css"><script type="application/ld+json">${markup}</script>
</head><body>${header}<main class="article">
<nav class="breadcrumbs" aria-label="Breadcrumb">${crumbs.map(([name, route]) => link(route, name)).join(' &rsaquo; ')}</nav>
<h1>${escape(heading)}</h1><p>${escape(description)}</p>${content}</main>${footer}</body></html>`);
  }

  const baseCrumbs = [['Home', '/'], ['Service areas', '/locations/']];
  const directoryCrumbs = [...baseCrumbs, ['City directory', directory]];
  const stateLinks = groups.map(([state, members]) => link(stateUrl(members[0]), `${state} (${members.length})`));
  const cityLinks = members => list([...members].sort((a, b) => a.name.localeCompare(b.name))
    .map(city => link(cityUrl(city), cityLabel(city))));

  page(directory, 'Cost Segregation by City', 'Find Stratum cost segregation study guides for 500 U.S. cities and municipalities. Browse by state to see local housing data, study examples and property records to gather.',
    baseCrumbs, `<h2>Browse by state</h2>${list(stateLinks)}
    <p>Coverage is based on the U.S. Census Bureau’s July 2025 place estimates, including consolidated-city balances and Urban Honolulu. ${link(populationSource, 'Census population estimates and methodology')}.</p>
    <p>Planning for a vacation rental outside these markets? ${link('/locations/', 'Browse Stratum’s vacation-rental service areas')}.</p>`);

  let updated = 0;
  for (const [state, members] of groups) {
    const groupUrl = stateUrl(members[0]);
    page(groupUrl, `Cost Segregation in ${state}`,
      `Browse ${members.length} local cost segregation ${members.length === 1 ? 'guide' : 'guides'} for ${state}. Each guide covers property records, study scope and questions for owners and their CPAs.`,
      directoryCrumbs, `<h2>City guides</h2>${cityLinks(members)}`);

    for (const city of members) {
      const url = cityUrl(city);
      const area = cityLabel(city);
      const related = members.filter(peer => peer !== city).slice(0, 4);
      const localLinks = `<aside aria-label="More city guides"><h2>Explore more city guides</h2>
      <p>${link(groupUrl, `Browse ${state} cities`)} · ${link(directory, 'Browse all 500 cities')}</p>
      ${related.length ? cityLinks(related) : ''}</aside>`;
      const file = path.join(root, url, 'index.html');
      const editorialFile = path.join(__dirname, '..', 'content', 'city-guides', city.slug + '.html');
      if (fs.existsSync(editorialFile)) {
        const article = fs.readFileSync(editorialFile, 'utf8');
        const paragraphs = [...article.matchAll(/<p>([\s\S]*?)<\/p>/g)];
        const visibleWords = paragraphs.flatMap(match =>
          match[1].replace(/<[^>]+>/g, ' ').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) || []);
        if (visibleWords.length < 2000 || !paragraphs.length) {
          throw new Error('Expanded city guide needs 2,000 words of body prose: ' + url);
        }
        const description = `Explore cost segregation in ${area} for rental and commercial property. Review local records, a worked example and questions to discuss with your CPA.`;
        const call = `<section class="cta-banner"><h2>Discuss your ${escape(city.name)} property</h2>
          ${link(discovery, 'Book a Cost Seg Discovery Call')}</section>`;
        page(url, `Cost Segregation in ${area}`, description,
          [...directoryCrumbs, [state, groupUrl]], article + profile(city) + call + localLinks, area);
        updated++;
      } else if (fs.existsSync(file)) {
        const current = fs.readFileSync(file, 'utf8');
        if (!current.includes('</main>') || !current.includes(origin + url)) {
          throw new Error('Existing location has an unexpected canonical or layout: ' + url);
        }
        if (/name=["']robots["'][^>]*content=["'][^"']*noindex/i.test(current)) {
          throw new Error('Existing location is marked noindex: ' + url);
        }
        const block = '<!-- city-profile:start -->' + profile(city) + localLinks + '<!-- city-profile:end -->';
        const clean = current.replace(/<!-- city-profile:start -->[\s\S]*?<!-- city-profile:end -->/, '');
        if (!clean.includes('id="city-housing-profile"')) {
          write(url, clean.replace('</main>', () => block + '</main>'));
        } else {
          routes.add(url);
        }
        updated++;
      } else {
        page(url, `Cost Segregation in ${area}`,
          `Explore cost segregation studies for rental property in ${area}. Review local housing data, property records, study scope and what to discuss with your CPA.`,
          [...directoryCrumbs, [state, groupUrl]], `<p>Stratum serves property owners in ${escape(area)} through its nationwide cost segregation service.</p>
          <p><a href="#city-housing-profile">See the local housing profile</a> · <a href="#study-feasibility">Evaluate study feasibility</a></p>
          ${profile(city)}${guide(city)}${localLinks}`, area);
      }
    }
  }

  const hubUrl = '/locations/';
  const hubEntry = `<section id="city-directory"><h2>Cost segregation city guides</h2>
    <p>Explore local housing data, property records and study considerations for 500 U.S. cities.</p>
    <p>${link(directory, 'Browse the city directory by state')}</p></section>`;
  const cleanHub = hub.replace(/<section id="city-directory">[\s\S]*?<\/section>/, '');
  write(hubUrl, cleanHub.replace(/(<\/h1>)/, (_, end) => end + hubEntry));

  const nextSitemap = sitemap.replace(/<url\b[^>]*>[\s\S]*?<\/url>/g, entry => {
    const url = entry.match(/<loc>([^<]+)<\/loc>/)?.[1];
    if (!url?.startsWith(origin) || !routes.has(url.slice(origin.length))) return entry;
    marked.add(url.slice(origin.length));
    return entry.includes('<lastmod>')
      ? entry.replace(/<lastmod>[^<]*<\/lastmod>/, `<lastmod>${releaseDate}</lastmod>`)
      : entry.replace('</url>', `<lastmod>${releaseDate}</lastmod></url>`);
  });
  const additions = [...routes].filter(route => !marked.has(route)).map(route =>
    `  <url><loc>${origin + route}</loc><lastmod>${releaseDate}</lastmod></url>`).join('\n');
  if (!nextSitemap.includes('</urlset>')) throw new Error('Expected a URL sitemap');
  fs.writeFileSync(sitemapFile, nextSitemap.replace('</urlset>', additions + '\n</urlset>'));
  console.log(`City guides: ${cities.length - updated} new, ${updated} updated, across ${groups.length} state directories`);
};
