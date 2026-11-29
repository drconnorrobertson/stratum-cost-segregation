const fs = require('node:fs');
const path = require('node:path');

const origin = 'https://www.stratumcostsegregation.com';
const hub = '/cost-segregation-questions/';
const booking = '/cost-seg-discovery/';
const date = '2026-11-29';
const data = path.join(__dirname, '../content/cost-segregation-questions');
const esc = value => String(value).replace(/[&<>"']/g, char => ({
  '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
}[char]));
const link = (url, label) => `<a href="${esc(url)}">${esc(label)}</a>`;
const list = links => `<ul>${links.map(item => `<li>${link(item.url, item.label)}</li>`).join('')}</ul>`;
const slugify = value => value.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
const book = '<p><a class="btn btn-gold" href="' + booking + '">Book a Cost Seg Discovery Call</a></p>';
const words = html => (html.replace(/<[^>]*>/g, ' ').match(/[\p{L}\p{N}]+(?:[’'-][\p{L}\p{N}]+)*/gu) || []).length;

module.exports = function publishCostSegregationQuestions(output) {
  const home = fs.readFileSync(path.join(output, 'index.html'), 'utf8');
  const nav = home.match(/<nav class="nav"[\s\S]*?<\/nav>/)?.[0];
  const footer = home.match(/<footer class="footer"[\s\S]*?<\/footer>/)?.[0];
  if (!nav || !footer) throw Error('Missing shared Stratum navigation');
  const fileFor = url => path.join(output, url.slice(1), 'index.html');
  const sitemap = path.join(output, 'sitemap.xml');
  let xml = fs.readFileSync(sitemap, 'utf8');
  const entries = new Set();
  const linked = new Map();

  const inventory = ['questions-a.json', 'questions-b.json'].flatMap(file =>
    JSON.parse(fs.readFileSync(path.join(data, file), 'utf8')));
  const questionTopics = new Map(inventory.map(({question, topic}) => [question, topic]));
  if (inventory.length !== 1000 || new Set(inventory.map(item => slugify(item.question))).size !== 1000 ||
      inventory.some(item => !item.question.endsWith('?') || !item.topic)) {
    throw Error('Expected 1,000 distinct questions in the editorial inventory');
  }

  const answerDir = path.join(data, 'answers');
  const articles = fs.readdirSync(answerDir).filter(file => file.endsWith('.json')).sort().map(file => {
    const slug = path.basename(file, '.json');
    const answer = JSON.parse(fs.readFileSync(path.join(answerDir, file), 'utf8'));
    const topic = questionTopics.get(answer.question);
    if (!topic) throw Error('Published question is missing from the inventory: ' + answer.question);
    return { ...answer, topic, url: hub + slug + '/' };
  });

  const groups = Map.groupBy(articles, article => article.topic);
  const topicPath = topic => hub + 'topics/' + slugify(topic) + '/';
  const activeTopics = new Set([...groups].filter(([, pages]) => pages.length >= 4).map(([topic]) => topic));
  const topicLink = topic => ({url: topicPath(topic), label: topic});

  function write(url, title, description, body, article = false) {
    const file = fileFor(url);
    const canonical = origin + url;
    if (entries.has(canonical) || fs.existsSync(file) || xml.includes(`<loc>${canonical}</loc>`)) {
      throw Error('Existing cost segregation answer URL ' + url);
    }
    const crumbs = [{ '@type': 'ListItem', position: 1, name: 'Stratum', item: origin + '/' }];
    crumbs.push({ '@type': 'ListItem', position: 2, name: 'Cost segregation questions', item: origin + hub });
    if (url !== hub) crumbs.push({ '@type': 'ListItem', position: 3, name: title, item: canonical });
    const structured = {
      '@context': 'https://schema.org',
      '@graph': [
        { '@type': article ? 'Article' : 'CollectionPage', headline: title, description, url: canonical,
          datePublished: date, inLanguage: 'en-US',
          publisher: { '@type': 'Organization', name: 'Stratum Cost Segregation', url: origin + '/' } },
        { '@type': 'BreadcrumbList', itemListElement: crumbs }
      ]
    };
    const breadcrumb = `<nav aria-label="Breadcrumb"><ol><li>${link('/', 'Stratum')}</li>${url !== hub
      ? `<li>${link(hub, 'Cost segregation questions')}</li><li aria-current="page">${esc(title)}</li>`
      : '<li aria-current="page">Cost segregation questions</li>'}</ol></nav>`;
    const markup = `<!doctype html><html lang="en"><head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
<title>${esc(title)} | Stratum</title><meta name="description" content="${esc(description)}">
<link rel="canonical" href="${canonical}">
<meta property="og:url" content="${canonical}"><meta property="og:title" content="${esc(title)}">
<meta property="og:description" content="${esc(description)}"><meta property="og:type" content="${article ? 'article' : 'website'}">
<link rel="stylesheet" href="/style.css"><link rel="stylesheet" href="/assets/tax-advisor-guides.css">
<script defer src="/assets/shared-site-navigation.js"></script>
<script type="application/ld+json">${JSON.stringify(structured).replace(/</g, '\\u003c')}</script>
</head><body>${nav}<main class="tax-guide">${breadcrumb}<h1>${esc(title)}</h1>${body}</main>${footer}</body></html>`;
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, markup);
    entries.add(canonical);
  }

  if (new Set(articles.map(article => slugify(article.question))).size !== articles.length) {
    throw Error('Duplicate published cost segregation questions');
  }
  const articleUrls = new Set(articles.map(article => article.url));
  for (const article of articles) {
    if (!article.question.endsWith('?') || !article.description || words(article.html) < 2000 ||
        !article.sources?.length || article.related?.length < 2) {
      throw Error('Incomplete direct answer at ' + article.url);
    }
    if (article.sources.some(source => new URL(source.url).protocol !== 'https:')) {
      throw Error('Invalid primary source at ' + article.url);
    }
    for (const item of article.related) {
      if (!item.url.startsWith('/') || (!articleUrls.has(item.url) && !fs.existsSync(fileFor(item.url)))) {
        throw Error('Missing Stratum reference ' + item.url + ' from ' + article.url);
      }
      const references = linked.get(item.url) || [];
      references.push({url: article.url, label: article.question});
      linked.set(item.url, references);
    }
    const relatedPaths = new Set(article.related.map(item => item.url));
    const peers = articles.filter(peer => peer.url !== article.url &&
      (peer.topic === article.topic || peer.related.some(item => relatedPaths.has(item.url))))
      .map(peer => ({ peer, common: peer.related.filter(item => relatedPaths.has(item.url)).length }))
      .sort((a, b) => b.common - a.common)
      .slice(0, 4).map(({peer}) => ({url: peer.url, label: peer.question}));
    const headings = [];
    const answer = article.html.replace(/<h2>(.*?)<\/h2>/gis, (_, text) => {
      const id = 'question-' + (headings.length + 1);
      headings.push({id, text});
      return `<h2 id="${id}">${text}</h2>`;
    });
    const contents = '<details><summary>Jump to a follow-up question</summary><ul>' +
      headings.map(({id, text}) => `<li><a href="#${id}">${text}</a></li>`).join('') +
      '</ul></details>';
    const category = activeTopics.has(article.topic) ? [topicLink(article.topic)] : [];
    write(article.url, article.question, article.description,
      `<article>${answer.replace('</p>', '</p>' + contents)}</article>
      <section><h2>Want help reviewing your property file?</h2><p>Bring the property type, the study scope and the records you already have to a discovery call.</p>${book}</section>
      <section><h2>Which sources support this answer?</h2>${list(article.sources)}</section>
      <section><h2>What should I read next?</h2>${list([...peers, ...article.related, ...category, {url: hub, label: 'Browse all published cost segregation answers'}])}</section>`, true);
  }

  for (const topic of activeTopics) {
    const items = groups.get(topic).map(({url, question}) => ({url, label: question}));
    write(topicPath(topic), topic + ' Questions', 'Explore cost segregation questions about ' + topic.toLowerCase() +
      ', with direct answers, working examples and source materials.',
      `<section><h2>Which question are you working through?</h2>${list(items)}</section>
      <section><h2>Want to discuss your property?</h2>${book}</section>`);
  }

  write(hub, 'Cost Segregation Questions and Answers',
    'Get direct answers to practical cost segregation questions. Review source records, worked examples and questions to take to your return preparer.',
    `<p class="tax-guide-lead">Get a direct answer, work through the records and see what to ask your cost segregation provider or return preparer.</p>${book}
    ${[...groups].map(([topic, pages]) => `<section><h2>${esc(topic)}</h2>${list(pages.slice(0, 5)
      .map(page => ({url: page.url, label: page.question})))}
      ${activeTopics.has(topic) ? `<p>${link(topicPath(topic), 'Browse all ' + topic.toLowerCase() + ' questions')}</p>` : ''}</section>`).join('')}
    <section><h2>Where should I start?</h2>${list([
      {url: '/pricing/', label: 'Study pricing and scope'},
      {url: '/rental-owner-guide/', label: 'Rental owner guide and tools'},
      {url: '/resources/', label: 'Stratum resource center'}
    ])}</section>`);

  for (const url of ['/', '/resources/']) {
    const items = linked.get(url) || [];
    items.push({url: hub, label: 'Browse cost segregation questions and answers'});
    linked.set(url, items);
  }
  for (const [url, items] of linked) {
    const file = fileFor(url);
    const html = fs.readFileSync(file, 'utf8');
    const closing = /<\/main>/i.test(html) ? /<\/main>/i : /<footer\b/i;
    if (!closing.test(html)) throw Error('No insertion point for cost segregation questions at ' + url);
    const shown = items.slice(0, 6);
    if (items.length > shown.length && !shown.some(item => item.url === hub)) {
      shown.push({url: hub, label: 'Browse all published cost segregation answers'});
    }
    const section = `<aside aria-label="Related cost segregation questions" style="max-width:960px;margin:24px auto;padding:16px"><h2>Cost segregation questions and answers</h2>${list(shown)}</aside>`;
    fs.writeFileSync(file, html.replace(closing, match => section + match));
    xml = xml.replace(/<url>\s*<loc>(.*?)<\/loc>([\s\S]*?)<\/url>/g, (entry, loc) => {
      if (loc !== origin + url) return entry;
      if (/<lastmod>/.test(entry)) return entry.replace(/<lastmod>(.*?)<\/lastmod>/,
        (_, prior) => `<lastmod>${prior > date ? prior : date}</lastmod>`);
      return entry.replace('</url>', `<lastmod>${date}</lastmod></url>`);
    });
  }
  if (!xml.includes('</urlset>')) throw Error('Invalid sitemap for cost segregation questions');
  fs.writeFileSync(sitemap, xml.replace('</urlset>', [...entries].map(url =>
    `  <url><loc>${url}</loc><lastmod>${date}</lastmod></url>`).join('\n') + '\n</urlset>'));
  console.log(`Published ${articles.length} fully written cost segregation answers`);
};
