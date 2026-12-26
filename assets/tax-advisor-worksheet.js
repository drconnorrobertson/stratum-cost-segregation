'use strict';

const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' });
for (const proposal of document.querySelectorAll('[data-proposal]')) {
  const amounts = [...proposal.querySelectorAll('input[type="number"]')];
  const unknown = proposal.querySelector('input[type="checkbox"]');
  const output = proposal.querySelector('output');
  const update = () => {
    if (amounts.some(input => !input.validity.valid)) {
      output.textContent = 'Enter a valid nonnegative amount for each quoted fee.';
      return;
    }
    const quoted = amounts.filter(input => input.value !== '');
    if (!quoted.length) {
      output.textContent = 'Enter quoted fees to see a subtotal.';
      return;
    }
    const cents = quoted.map(input => Math.round(input.valueAsNumber * 100));
    const totalCents = cents.reduce((sum, value) => sum + value, 0);
    if (quoted.some(input => !Number.isFinite(input.valueAsNumber) || input.valueAsNumber < 0) ||
        cents.some(value => !Number.isSafeInteger(value)) || !Number.isSafeInteger(totalCents)) {
      output.textContent = 'Entered fees exceed the supported calculation range. Confirm the amounts before comparing proposals.';
      return;
    }
    const total = totalCents / 100;
    output.textContent = usd.format(total) +
      (unknown.checked || quoted.length < amounts.length ? ' known subtotal. Confirm any unpriced work.' : ' total for entered fees.');
  };
  proposal.addEventListener('input', update);
  update();
}
document.querySelector('[data-print-worksheet]').addEventListener('click', () => window.print());
