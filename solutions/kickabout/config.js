// Payment config. Public values only. Empty paymentLink = demo unlock.
window.PAY = {
  app: 'kickabout',
  testMode: true,
  paymentLink: '',          // e.g. https://buy.stripe.com/test_XXXX  (Organiser Pro, USD 2.99 / month)
  verifyUrl: '',
  plan: { name: 'Kickabout Pro', price: '$2.99', interval: 'per month',
    perks: ['3 or 4 teams with winner stays on', 'Golden Boot and season stats', 'Keeper-aware balanced teams'] }
};
