// Payment config. Public values only. Empty paymentLink = demo unlock.
window.PAY = {
  app: 'over-by-over',
  testMode: true,
  paymentLink: '',          // e.g. https://buy.stripe.com/test_XXXX  (League Pro, USD 29, one-off per season)
  verifyUrl: '',
  plan: { name: 'League Pro', price: '$29', interval: 'per league, per season',
    perks: ['League table with net run rate', 'Career stats for every player', 'Unlimited matches and scorecards stay free'] }
};
