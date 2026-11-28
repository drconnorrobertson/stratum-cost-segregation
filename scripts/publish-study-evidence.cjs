const fs = require('node:fs');
const path = require('node:path');
const guides = require('../content/study-evidence-guides.json');

const origin = 'https://www.stratumcostsegregation.com';
const edition = '2026-11-28';
const routePrefix = '/resources/study-evidence/';
const source = 'https://www.irs.gov/pub/irs-pdf/p5653.pdf';
const escape = value => value.replace(/[&<>"']/g, character => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
})[character]);

module.exports = function publishStudyEvidence(output) {
  const sitemap = path.join(output, 'sitemap.xml');
  let xml = fs.readFileSync(sitemap, 'utf8');
  const directory = path.join(output, 'resources', 'study-evidence');
  const organization = {'@type': 'Organization', name: 'Stratum Cost Segregation', url: origin};
  const links = [];

  for (const [slug, title, description, example, process] of guides) {
    const route = routePrefix + slug + '/';
    const url = origin + route;
    const target = path.join(directory, slug, 'index.html');
    if (fs.existsSync(target) || xml.includes('<loc>' + url + '</loc>')) {
      throw new Error('Duplicate study evidence page: ' + route);
    }
    const schema = {
      '@context': 'https://schema.org',
      '@graph': [
        {'@type': 'Article', headline: title, description, mainEntityOfPage: url, author: organization, publisher: organization, datePublished: edition, citation: source},
        {'@type': 'BreadcrumbList', itemListElement: [
          {'@type': 'ListItem', position: 1, name: 'Home', item: origin + '/'},
          {'@type': 'ListItem', position: 2, name: 'Resources', item: origin + '/resources/'},
          {'@type': 'ListItem', position: 3, name: title, item: url},
        ]},
      ],
    };
    const html = `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${escape(title)} | Stratum Cost Segregation</title>
<meta name="description" content="${escape(description)}">
<link rel="canonical" href="${url}"><link rel="stylesheet" href="/style.css">
<script type="application/ld+json">${JSON.stringify(schema).replaceAll('<', '\\u003c')}</script></head>
<body><main class="article">
<nav aria-label="Breadcrumb" class="breadcrumbs"><a href="/">Home</a> / <a href="/resources/">Resources</a></nav>
<h1>${escape(title)}</h1><p>${escape(description)}</p>
<h2>Worked example</h2><p>${escape(example)}</p>
<h2>What to put in the review file</h2><p>${escape(process)}</p>
<p><a href="${source}">IRS Cost Segregation Audit Technique Guide</a></p>
<p><a href="/resources/#study-evidence-guides">Browse more study evidence guides</a> · <a href="/pricing/">Review study fees and scope</a></p>
</main></body></html>`;
    fs.mkdirSync(path.dirname(target), {recursive: true});
    fs.writeFileSync(target, html);
    links.push('<li><a href="' + route + '">' + escape(title) + '</a></li>');
    xml = xml.replace('</urlset>', '<url><loc>' + url + '</loc><lastmod>' + edition + '</lastmod></url>\n</urlset>');
  }

  const hub = path.join(output, 'resources', 'index.html');
  const current = fs.readFileSync(hub, 'utf8');
  if (current.split('</main>').length !== 2) throw new Error('Expected one resources main element');
  const section = '<section aria-labelledby="study-evidence-guides"><h2 id="study-evidence-guides">Cost segregation study evidence guides</h2><ul>' + links.join('') + '</ul></section>';
  fs.writeFileSync(hub, current.replace('</main>', section + '</main>'));
  fs.writeFileSync(sitemap, xml);
  console.log('Published ' + guides.length + ' study evidence guides');
};
