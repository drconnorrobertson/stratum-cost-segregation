const fees = ['Planning fee', 'Implementation fee', 'Tax return fees', 'Other known fees'];
const questions = [
  ['Which filing jurisdictions are in scope?', 'List who confirms each state or city registration and who prepares each return. Include new offices, remote employees and rentals outside your home state.'],
  ['How will we compare the alternatives?', 'Request a baseline and an implementation scenario using the same forecast. Ask the advisor to show what changes if the timing, income or planned sale changes.'],
  ['Who delivers each step and by when?', 'Ask for the person or firm responsible for each election, filing, payroll change and preparer handoff. Record the proof of completion you will receive.'],
  ['What happens after delivery?', 'Check the written scope for update meetings, notice support, additional entity charges and fees for amendments or prior-year work.'],
  ['Which fees are still open?', 'Ask which work needs a separate quote, who bills for it and when you will know the amount. Make that decision before signing if the unknown cost could change your choice.']
];

function proposal(label) {
  return `<fieldset data-proposal>
  <legend>Proposal ${label}</legend>
  <label>Firm or label<input type="text" maxlength="100" autocomplete="off"></label>
  ${fees.map(fee => `<label>${fee} ($)<input type="number" min="0" step="0.01" inputmode="decimal"></label>`).join('')}
  <label><input type="checkbox"> One or more costs still need a quote</label>
  <output aria-live="polite">Enter quoted fees to see a subtotal.</output>
  <label>Included filings and deliverables<textarea rows="3"></textarea></label>
  <label>Who implements the plan and when?<textarea rows="3"></textarea></label>
  <label>Open questions<textarea rows="3"></textarea></label>
</fieldset>`;
}

module.exports = `<p class="tax-guide-lead">Compare two tax advisor proposals against the same scope and get a first-year subtotal for each. Use the written proposals to fill in the fees and name who will do the work.</p>
<section>
  <h2>Compare written proposals</h2>
  <p>Enter zero when the written proposal confirms a fee is included or does not apply. Leave unquoted line items blank so you can see that the total is incomplete. Entries stay on this page. Print or save as PDF before closing it.</p>
  <div class="tax-advisor-proposals">${proposal('A')}${proposal('B')}</div>
  <button type="button" class="btn btn-gold" data-print-worksheet>Print or save the comparison</button>
  <noscript><p>Use your browser’s print command to save this worksheet and add up the quoted fees manually.</p></noscript>
</section>
<section>
  <h2>Ask both firms the same questions</h2>
  <dl>${questions.map(([question, why]) => `<dt><strong>${question}</strong></dt><dd><p>${why}</p></dd>`).join('')}</dl>
</section>
<section>
  <h2>Example with an unpriced return</h2>
  <p>Suppose one firm quotes $4,000 for planning and $1,200 for implementation, with a separate filing fee still to come. Its known subtotal is $5,200. A second firm quotes $6,000 for the same planning and implementation plus the relevant returns. The first proposal costs less only if its comparable filing work comes in below $800. Ask both firms to list the actual entities, returns and jurisdictions before comparing those figures. These amounts illustrate the comparison and are separate from actual provider fees.</p>
  <p>Check the names and scope of the people handling your engagement using the <a href="https://www.irs.gov/tax-professionals/choosing-a-tax-professional">IRS guidance on choosing a tax professional</a>. For city and state issues to raise, <a href="/tax-advisors/">find your city guide</a>.</p>
</section>
<script defer src="/assets/tax-advisor-worksheet.js"></script>`;
