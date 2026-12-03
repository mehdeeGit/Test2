// Payment config. Public values only: a Stripe Payment Link URL is safe to publish.
// Leave paymentLink empty until the Stripe account exists; the app then offers a demo unlock.
window.PAY = {
  app: 'cuatropadel',
  testMode: true,
  paymentLink: '',          // e.g. https://buy.stripe.com/test_XXXX  (Organiser Pro, EUR 4.99 / month)
  verifyUrl: '',            // e.g. /solutions/sports/api/pay/verify  (Cloudflare Worker in apps/payments)
  plan: { name: 'CuatroPadel Pro', price: '€4.99', interval: 'per month',
    perks: ['Mexicano: new pairs from the standings every round', 'Up to 12 courts', 'TV leaderboard', 'Player levels 0–7 that follow every game'] }
};
