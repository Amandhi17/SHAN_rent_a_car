// Money in and money out, shared by the Expenses page, the Income report and the dashboard.
// Safe in the browser and on the server.

export const EXPENSE_CATEGORIES = [
  ['fuel', 'Fuel'],
  ['service', 'Service & repairs'],
  ['parts', 'Tyres & parts'],
  ['wash', 'Cleaning & washing'],
  ['insurance', 'Insurance'],
  ['licence', 'Licence & tax'],
  ['lease', 'Lease / loan'],
  ['salary', 'Salaries & drivers'],
  ['rent', 'Rent & office'],
  ['bills', 'Bills (power, water, phone)'],
  ['ads', 'Advertising'],
  ['other', 'Other'],
];
export const CATEGORY_LABEL = Object.fromEntries(EXPENSE_CATEGORIES);
// Suggestions shown while typing the expense type (the owner can type anything)
export const TYPE_SUGGESTIONS = EXPENSE_CATEGORIES.map(([, label]) => label).filter((l) => l !== 'Other');
// The expense type as typed by the owner (older rows saved a category instead)
export const expenseType = (x) => String(x.type || CATEGORY_LABEL[x.category] || 'Other').trim();
export const PAY_METHODS = ['Cash', 'Bank transfer', 'Card'];

