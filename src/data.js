// Fixed data for a new world. Every name is fictional. Each new game randomises prices and fundamentals
// around these values (stocks.js), so no two worlds are the same.

export const START_CASH = 1000000; // pennies (£10,000)
export const DAYS = 30;
// Game modes (owner): everything, sports betting only, or investing only. The world is the same; each mode shows
// only its own markets and news. Sports only: 7 days, £1,000, no loan. Each mode keeps its own records.
export const MODES = {
  all: { id: 'all', name: 'The Edge', tag: 'Invest and bet across every market', short: 'Invest and bet on everything', days: 30, cash: 1000000, loan: true, invest: true, sports: true },
  sports: { id: 'sports', name: 'Sports Challenge', tag: 'Sports betting only: 11 sports, predictions and risk', short: 'Bet on 11 sports', days: 7, cash: 100000, loan: false, invest: false, sports: true },
  invest: { id: 'invest', name: 'Investor Challenge', tag: 'Shares, commodities, crypto, property and start-ups', short: 'Markets only, no sports', days: 30, cash: 1000000, loan: true, invest: true, sports: false },
};
export const modeOf = G => MODES[(G && G.mode) || 'all'] || MODES.all;
export const startOf = G => (G && G.P && G.P.start) || START_CASH;

// Buy/sell spread, charged on each side of a trade.
export const SPREAD = { share: 0.0025, commodity: 0.003 }; // crypto spreads are per coin (COINS)
// Bookmaker margin on odds (football and prediction markets).
export const MARGIN = 0.06;

// Intelligence sources. rel: how often an item from this source turns out true.
// react: how much of a claimed move the price takes at the morning open, before you can trade.
// Loan (owner): borrow up to £10,000, interest charged every day at the close (0.12% plus the base rate's daily share)
// and added to what you owe. Repay any amount any time. Above `warn` (what you owe against your cash plus shares,
// commodities and coins) new buys, bets and investments stop until you repay enough to get back under.
export const LOAN = { max: 1000000, daily: 0.0012, warn: 0.75 };

export const SOURCES = {
  confirmed: { label: 'Confirmed', rel: 0.95, react: 0.8 },
  analyst: { label: 'Analyst', rel: 0.7, react: 0.5 },
  rumour: { label: 'Rumour', rel: 0.5, react: 0.4 },
  data: { label: 'Official data', rel: 1, react: 0 },
};

// s: sensitivity to rate surprises, consumer confidence, oil, regulation and growth.
// pe: typical price to earnings (sets shares in issue for profitable companies). sh: shares in issue (billions). rev: revenue (£bn). mg: profit margin. gr: revenue growth. debt: debt to equity.
// div: dividend per payment (share of price) and the day it's paid.
export const COMPANIES = [
  { id: 'NXR', pe: 24, name: 'Nexora Technologies', sector: 'Technology', p: 84.2, sh: 1.8, rev: 9.6, mg: 0.21, gr: 0.12, debt: 0.35, vol: 0.021, beta: 1.2, s: { rate: -0.5, conf: 0.2, oil: 0, reg: -0.4, growth: 0.5 } },
  { id: 'CTX', pe: 60, name: 'Cortex AI', sector: 'AI', p: 142.5, sh: 0.9, rev: 3.1, mg: 0.09, gr: 0.38, debt: 0.2, vol: 0.034, beta: 1.5, s: { rate: -0.9, conf: 0.1, oil: 0, reg: -1, growth: 0.6 } },
  { id: 'SYN', pe: 0, name: 'Synapse Labs', sector: 'AI', p: 23.8, sh: 2.2, rev: 1.4, mg: -0.04, gr: 0.55, debt: 0.6, vol: 0.045, beta: 1.6, s: { rate: -1.1, conf: 0.1, oil: 0, reg: -1.2, growth: 0.6 } },
  { id: 'ALB', pe: 8, name: 'Albion Mutual Bank', sector: 'Banking', p: 6.12, sh: 28, rev: 22, mg: 0.24, gr: 0.04, debt: 1.8, vol: 0.014, beta: 1.1, s: { rate: 0.8, conf: 0.3, oil: 0, reg: -0.2, growth: 0.6 }, div: 0.012, divDay: 9 },
  { id: 'HBL', pe: 7, name: 'Harbourline Bank', sector: 'Banking', p: 3.48, sh: 31, rev: 14, mg: 0.17, gr: 0.02, debt: 2.4, vol: 0.019, beta: 1.3, s: { rate: 0.9, conf: 0.4, oil: 0, reg: -0.2, growth: 0.8 }, div: 0.015, divDay: 19 },
  { id: 'MRF', pe: 11, name: 'Marlow & Finch', sector: 'Retail', p: 2.86, sh: 20, rev: 11.5, mg: 0.06, gr: 0.02, debt: 0.9, vol: 0.016, beta: 0.9, s: { rate: -0.4, conf: 1, oil: -0.1, reg: 0, growth: 0.5 }, div: 0.01, divDay: 14 },
  { id: 'BCT', pe: 28, name: 'Brightcart', sector: 'Retail', p: 41.6, sh: 2.6, rev: 7.8, mg: 0.05, gr: 0.16, debt: 0.5, vol: 0.026, beta: 1.2, s: { rate: -0.5, conf: 1.3, oil: -0.1, reg: -0.1, growth: 0.6 } },
  { id: 'NSE', pe: 7, name: 'Northsea Energy', sector: 'Energy', p: 5.94, sh: 14, rev: 26, mg: 0.14, gr: 0.03, debt: 0.7, vol: 0.018, beta: 0.8, s: { rate: 0, conf: 0, oil: 0.75, reg: -0.2, growth: 0.3 }, div: 0.02, divDay: 22 },
  { id: 'VIR', pe: 16, name: 'Vireo Health', sector: 'Healthcare', p: 31.4, sh: 4.4, rev: 13, mg: 0.16, gr: 0.06, debt: 0.4, vol: 0.012, beta: 0.6, s: { rate: -0.2, conf: 0, oil: 0, reg: -0.3, growth: 0.1 }, div: 0.008, divDay: 5 },
  { id: 'HLX', pe: 0, name: 'Helix Therapeutics', sector: 'Healthcare', p: 12.75, sh: 3.1, rev: 0.6, mg: -0.3, gr: 0.4, debt: 0.3, vol: 0.048, beta: 0.9, s: { rate: -0.6, conf: 0, oil: 0, reg: -0.8, growth: 0.2 } },
  { id: 'VLT', pe: 18, name: 'Volta Motors', sector: 'Automotive', p: 58.9, sh: 3.3, rev: 18, mg: 0.07, gr: 0.11, debt: 1.1, vol: 0.03, beta: 1.4, s: { rate: -0.8, conf: 0.8, oil: -0.3, reg: -0.3, growth: 0.8 } },
  { id: 'LRK', pe: 9, name: 'Larkfield Homes', sector: 'Property', p: 9.4, sh: 6, rev: 4.2, mg: 0.15, gr: 0.03, debt: 1.5, vol: 0.02, beta: 1.1, s: { rate: -1.4, conf: 0.6, oil: 0, reg: -0.1, growth: 0.6 }, div: 0.014, divDay: 12 },
  { id: 'SKW', pe: 14, name: 'Skyward Travel', sector: 'Travel', p: 7.35, sh: 9, rev: 6.5, mg: 0.08, gr: 0.09, debt: 1.2, vol: 0.025, beta: 1.3, s: { rate: -0.4, conf: 1.1, oil: -0.4, reg: 0, growth: 0.7 } },
  { id: 'ACR', pe: 6, name: 'Aerocrest Airlines', sector: 'Travel', p: 4.1, sh: 12, rev: 15, mg: 0.05, gr: 0.05, debt: 2, vol: 0.028, beta: 1.3, s: { rate: -0.5, conf: 0.9, oil: -0.8, reg: 0, growth: 0.7 } },
  { id: 'SOL', pe: 30, name: 'Solenne Renewables', sector: 'Renewables', p: 18.3, sh: 5, rev: 2.9, mg: 0.11, gr: 0.22, debt: 1.3, vol: 0.03, beta: 1.1, s: { rate: -1, conf: 0.1, oil: 0.3, reg: 0.6, growth: 0.4 } },
];

// Commodities by group (owner's list, 16). sym: badge. Daily drivers: m (market mood), g (growth news), rt (rate surprises);
// follow: a share of other commodities' moves (silver follows gold, corn follows wheat). Supply news moves them too (news.js).
export const COM_GROUPS = ['Precious metals', 'Energy', 'Industrial metals', 'Agriculture'];
// Company profiles (owner: "more information like the start-ups"). city (head office), founded, staff (thousands),
// ceo, tag (one line), who (customers), model (how it makes money), edge, rivals (fictional, outside the game).
export const CO_INFO = {
  NXR: { city: 'Reading', founded: 1998, staff: 21, ceo: 'Helen Achebe', tag: 'Cloud software and data centres for large companies.', who: 'Banks, retailers and governments', model: 'Multi-year software subscriptions and cloud hosting fees.', edge: 'Customers rarely switch: moving years of data is costly and risky.', rivals: ['Stratus Systems', 'Corelink'] },
  CTX: { city: 'London', founded: 2016, staff: 3.4, ceo: 'Marcus Lindqvist', tag: 'AI models that companies build products on.', who: 'Software firms and large companies adding AI to their products', model: 'Charges per use of its AI models, plus enterprise licences.', edge: 'Among the most capable models; a long waiting list of corporate customers.', rivals: ['Mindforge', 'Openline AI'] },
  SYN: { city: 'Cambridge', founded: 2019, staff: 1.1, ceo: 'Dr Anya Petrova', tag: 'AI chips and software for robots and self-driving machines.', who: 'Carmakers, drone makers and robotics firms', model: 'Sells chips and charges licence fees on its software. Still loss-making while it scales.', edge: 'Its chips use a fraction of the power of rivals\' designs.', rivals: ['Quantix', 'Edgeworks'] },
  ALB: { city: 'Edinburgh', founded: 1871, staff: 38, ceo: 'James Holloway', tag: 'A high-street bank: mortgages, savings and current accounts.', who: 'Around 9 million households and small businesses', model: 'Earns the gap between what it charges borrowers and pays savers, plus fees.', edge: 'A big base of loyal savers gives it cheap funding.', rivals: ['Crownway Bank', 'Meridian Building Society'] },
  HBL: { city: 'Bristol', founded: 1902, staff: 24, ceo: 'Fiona Garside', tag: 'A business and buy-to-let lender with a big mortgage book.', who: 'Landlords, small firms and homebuyers', model: 'Lending margins on mortgages and business loans.', edge: 'Specialist lending where big banks are cautious, at higher rates.', rivals: ['Crownway Bank', 'Keystone Lending'] },
  MRF: { city: 'Manchester', founded: 1884, staff: 62, ceo: 'Robert Ainsley', tag: 'A department store chain: clothing, home and food halls.', who: 'Mid-market shoppers across the UK', model: 'Sells goods in 280 stores and online, earning a margin on each sale.', edge: 'A trusted brand and prime town-centre sites.', rivals: ['Hartwell & Co', 'Ellery\'s'] },
  BCT: { city: 'Leeds', founded: 2011, staff: 9.5, ceo: 'Sam Okonjo', tag: 'An online marketplace for groceries and household goods.', who: 'Busy households ordering weekly shops', model: 'Margin on goods sold, delivery fees and a paid membership.', edge: 'Next-day delivery to 90% of the UK from its own warehouses.', rivals: ['Basketly', 'Fetch'] },
  NSE: { city: 'Aberdeen', founded: 1974, staff: 7.2, ceo: 'Duncan Moray', tag: 'An oil and gas producer in the North Sea.', who: 'Refiners and energy traders', model: 'Sells the oil and gas it produces at market prices.', edge: 'Low-cost fields with years of reserves; pays a high dividend.', rivals: ['Caledon Oil', 'Fathom Energy'] },
  VIR: { city: 'London', founded: 1952, staff: 31, ceo: 'Dr Priya Raman', tag: 'Medicines for heart disease, diabetes and asthma.', who: 'Health services and pharmacies worldwide', model: 'Sells patented medicines; new drugs replace ones losing patents.', edge: 'Steady sales of established medicines; people need them in any economy.', rivals: ['Novacure', 'Ashby Pharma'] },
  HLX: { city: 'Oxford', founded: 2014, staff: 0.6, ceo: 'Dr Tomas Weber', tag: 'Gene therapies for rare inherited diseases.', who: 'Specialist hospitals, if its treatments are approved', model: 'No products on sale yet: it spends on trials and hopes to win approvals.', edge: 'A treatment in the final stage of trials, with few alternatives for patients.', rivals: ['Genova Bio', 'Celvia'] },
  VLT: { city: 'Coventry', founded: 2009, staff: 14, ceo: 'Elena Marsh', tag: 'Electric cars and vans, built in the Midlands.', who: 'Drivers and delivery fleets', model: 'Sells vehicles; adds software upgrades and servicing.', edge: 'Long range at a mid-market price; strong fleet orders.', rivals: ['Kestrel Motors', 'Arden EV'] },
  LRK: { city: 'York', founded: 1967, staff: 4.8, ceo: 'Graham Peel', tag: 'A housebuilder: family homes on new estates.', who: 'First-time buyers and families moving up', model: 'Buys land, builds homes and sells them; profit depends on house prices and costs.', edge: 'A large bank of land with planning permission.', rivals: ['Oakbridge Homes', 'Thistle Homes'] },
  SKW: { city: 'Brighton', founded: 2003, staff: 6.1, ceo: 'Nadia Farouk', tag: 'Package holidays and city breaks, booked online.', who: 'UK families and couples', model: 'Margin on holidays it packages; earns more in summer.', edge: 'Its app and price-matching win repeat customers.', rivals: ['Sunward', 'Atlas Holidays'] },
  ACR: { city: 'Manchester', founded: 1995, staff: 11, ceo: 'Paul Devereux', tag: 'A low-cost airline flying to 120 European destinations.', who: 'Holidaymakers and business travellers', model: 'Ticket sales plus fees for bags and seats. Fuel is its biggest cost.', edge: 'Low costs and many routes from regional airports.', rivals: ['SkyBridge', 'Alpine Air'] },
  SOL: { city: 'Glasgow', founded: 2008, staff: 2.3, ceo: 'Morag Kinnear', tag: 'Builds and runs wind and solar farms.', who: 'Energy suppliers buying power on long contracts', model: 'Sells electricity; many projects get government-backed prices.', edge: 'A pipeline of approved wind farms ready to build.', rivals: ['Northwind', 'Greenfield Power'] },
};

// Commodity profiles (owner). tag: one line; uses; from: where it comes from; buyers.
export const COM_INFO = {
  GOLD: { tag: 'The classic safe haven: held when investors get nervous.', uses: 'Jewellery (about half), investment bars and coins, and central bank reserves.', from: 'China, Australia, Russia and Canada', buyers: 'Jewellers, investors and central banks' },
  SILVER: { tag: 'Half precious metal, half industrial metal.', uses: 'Solar panels, electronics and jewellery; also held as an investment.', from: 'Mexico, Peru and China, mostly as a by-product of other mines', buyers: 'Solar and electronics makers, jewellers, investors' },
  PLAT: { tag: 'A rare metal that cleans car exhausts.', uses: 'Diesel exhaust catalysts, jewellery, and in future hydrogen fuel cells.', from: 'South Africa (about 70%) and Russia', buyers: 'Carmakers, jewellers and chemical firms' },
  PALL: { tag: 'Platinum\'s sister metal, used in petrol car exhausts.', uses: 'Catalytic converters in petrol and hybrid cars (over 80%).', from: 'Russia and South Africa', buyers: 'Carmakers' },
  OIL: { tag: 'The world\'s main fuel, priced by the Brent benchmark.', uses: 'Petrol, diesel and jet fuel, plastics and chemicals.', from: 'The US, Saudi Arabia, Russia and the North Sea', buyers: 'Refiners, airlines, shipping and chemical firms' },
  GAS: { tag: 'Heating and power fuel that swings with the weather.', uses: 'Home heating, electricity generation and industry.', from: 'Norway, the North Sea and imported shipments of liquefied gas', buyers: 'Energy suppliers, power stations and factories' },
  URAN: { tag: 'Fuel for nuclear power stations.', uses: 'Nuclear reactor fuel.', from: 'Kazakhstan, Canada and Australia', buyers: 'Power companies running nuclear plants' },
  COPPER: { tag: 'Known as the metal with a PhD in economics: it tracks growth.', uses: 'Wiring, buildings, electric cars and power grids.', from: 'Chile, Peru and the Congo', buyers: 'Builders, electrical and car makers' },
  ALUM: { tag: 'The light metal: cans, cars and planes.', uses: 'Packaging, transport, buildings and power lines.', from: 'China (over half), India and Russia; smelting needs huge amounts of power', buyers: 'Carmakers, packaging and building firms' },
  LITH: { tag: 'The battery metal behind electric cars.', uses: 'Rechargeable batteries for cars, phones and power storage.', from: 'Australia, Chile and China', buyers: 'Battery makers and carmakers' },
  NICK: { tag: 'Used in stainless steel and high-range batteries.', uses: 'Stainless steel (about two-thirds) and electric car batteries.', from: 'Indonesia (about half) and the Philippines', buyers: 'Steelmakers and battery makers' },
  WHEAT: { tag: 'The world\'s most traded food crop.', uses: 'Bread, pasta and animal feed.', from: 'China, India, Russia, the US and Europe', buyers: 'Millers, food makers and importing countries' },
  CORN: { tag: 'Food, animal feed and fuel.', uses: 'Animal feed, food, and ethanol for petrol.', from: 'The US, China and Brazil', buyers: 'Farmers, food makers and ethanol plants' },
  COFFEE: { tag: 'A tropical crop at the mercy of the weather.', uses: 'Coffee: about 2 billion cups are drunk a day.', from: 'Brazil (about a third), Vietnam and Colombia', buyers: 'Roasters and coffee chains' },
  COCOA: { tag: 'The bean behind chocolate, grown by small farmers.', uses: 'Chocolate and cocoa products.', from: 'Ivory Coast and Ghana (about 60%)', buyers: 'Chocolate makers' },
  SUGAR: { tag: 'Sweetener and biofuel, from cane and beet.', uses: 'Food and drink, and ethanol fuel in Brazil.', from: 'Brazil, India and Thailand', buyers: 'Food and drink makers, ethanol plants' },
};

export const COMMODITIES = [
  { id: 'GOLD', name: 'Gold', grp: 'Precious metals', sym: 'Au', unit: 'ounce', p: 2180, vol: 0.008, m: -0.25, rt: -0.06 },
  { id: 'SILVER', name: 'Silver', grp: 'Precious metals', sym: 'Ag', unit: 'ounce', p: 25.4, vol: 0.013, follow: { GOLD: 0.7, COPPER: 0.25 } },
  { id: 'PLAT', name: 'Platinum', grp: 'Precious metals', sym: 'Pt', unit: 'ounce', p: 760, vol: 0.013, m: 0.15, follow: { GOLD: 0.35 } },
  { id: 'PALL', name: 'Palladium', grp: 'Precious metals', sym: 'Pd', unit: 'ounce', p: 820, vol: 0.019, m: 0.2, follow: { PLAT: 0.5 } },
  { id: 'OIL', name: 'Brent crude oil', grp: 'Energy', sym: 'Oil', unit: 'barrel', p: 78, vol: 0.017, m: 0.3 },
  { id: 'GAS', name: 'Natural gas', grp: 'Energy', sym: 'Gas', unit: 'therm', p: 0.92, vol: 0.03, m: 0.2 },
  { id: 'URAN', name: 'Uranium', grp: 'Energy', sym: 'U', unit: 'pound', p: 68, vol: 0.018, m: 0.05 },
  { id: 'COPPER', name: 'Copper', grp: 'Industrial metals', sym: 'Cu', unit: 'tonne', p: 8650, vol: 0.012, m: 0.6, g: 0.15 },
  { id: 'ALUM', name: 'Aluminium', grp: 'Industrial metals', sym: 'Al', unit: 'tonne', p: 1820, vol: 0.011, m: 0.5, g: 0.12 },
  { id: 'LITH', name: 'Lithium', grp: 'Industrial metals', sym: 'Li', unit: 'tonne', p: 10400, vol: 0.025, m: 0.4, g: 0.1 },
  { id: 'NICK', name: 'Nickel', grp: 'Industrial metals', sym: 'Ni', unit: 'tonne', p: 13200, vol: 0.017, m: 0.5, g: 0.12 },
  { id: 'WHEAT', name: 'Wheat', grp: 'Agriculture', sym: 'Wh', unit: 'tonne', p: 190, vol: 0.014 },
  { id: 'COFFEE', name: 'Coffee', grp: 'Agriculture', sym: 'Cof', unit: 'pound', p: 2.85, vol: 0.021 },
  { id: 'COCOA', name: 'Cocoa', grp: 'Agriculture', sym: 'Coc', unit: 'tonne', p: 6400, vol: 0.024 },
  { id: 'CORN', name: 'Corn', grp: 'Agriculture', sym: 'Crn', unit: 'tonne', p: 160, vol: 0.013, follow: { WHEAT: 0.45 } },
  { id: 'SUGAR', name: 'Sugar', grp: 'Agriculture', sym: 'Sug', unit: 'tonne', p: 420, vol: 0.015, follow: { CORN: 0.15 } },
];

// Fictional cryptocurrencies. spread: liquidity (the cost of each trade). reg: exposure to regulation.
// conf and adopt: starting market confidence and adoption (0 to 1). users: active users (millions).
export const COINS = [
  { id: 'LMC', name: 'Lumencoin', p: 31200, vol: 0.032, spread: 0.004, reg: 0.6, conf: 0.75, adopt: 0.85, users: 46, about: 'The oldest and most widely held coin.' },
  { id: 'AUX', name: 'Aurex', p: 1840, vol: 0.042, spread: 0.005, reg: 0.8, conf: 0.65, adopt: 0.7, users: 21, about: 'A smart-contract network used by many apps.' },
  { id: 'PYX', name: 'Pyxel', p: 6.4, vol: 0.058, spread: 0.008, reg: 1, conf: 0.5, adopt: 0.45, users: 6.5, about: 'A gaming and payments token with fast-growing use.' },
  { id: 'NMB', name: 'Nimbus Chain', p: 0.84, vol: 0.065, spread: 0.01, reg: 1.1, conf: 0.4, adopt: 0.35, users: 3.1, about: 'A newer network promising cheaper transactions.' },
  { id: 'KTC', name: 'Kitecoin', p: 0.063, vol: 0.085, spread: 0.012, reg: 1.3, conf: 0.35, adopt: 0.2, users: 1.4, about: 'A meme coin driven by online communities.' },
];

// Coin profiles (owner: "more information like the start-ups"). launched, tag, use (what it's for), who (users),
// how (how the network works), edge, rivals (fictional), supply in millions (circulating, max; 0 = no cap), team,
// top10 (share held by the 10 largest wallets), devs (active developers), listings (exchanges).
export const COIN_INFO = {
  LMC: { launched: 2011, tag: 'The original store of value: digital gold with a fixed supply.', use: 'Saving and moving large sums without a bank.', who: 'Long-term holders, funds and some payment firms',
    how: 'Proof of work: miners compete to add blocks every 10 minutes. Slow, but very secure.', edge: 'The oldest, most trusted network, with the most holders and the deepest trading.', rivals: ['Aurex', 'Silverchain'],
    supply: [19.6, 21], team: 'No company: run by volunteer developers', top10: 6, devs: 110, listings: 'Every major exchange' },
  AUX: { launched: 2015, tag: 'A world computer: apps and contracts that run on the network.', use: 'Running apps, lending, trading and digital collectibles.', who: 'App builders and their users',
    how: 'Proof of stake: holders lock up coins to secure the network and earn about 4% a year.', edge: 'The most apps and developers; most new crypto projects build on it.', rivals: ['Nimbus Chain', 'Solace'],
    supply: [120, 0], team: 'A non-profit foundation funds development', top10: 22, devs: 480, listings: 'Every major exchange' },
  PYX: { launched: 2020, tag: 'In-game money that players can cash out.', use: 'Buying items in games and paying small amounts quickly.', who: 'Gamers and game studios',
    how: 'Proof of stake, built for thousands of tiny payments a second at very low fees.', edge: 'Deals with 40 game studios; usage grows when popular games launch.', rivals: ['Questcoin', 'Arcadia'],
    supply: [2100, 5000], team: 'A company in Singapore with 120 staff', top10: 38, devs: 65, listings: 'Most large exchanges' },
  NMB: { launched: 2022, tag: 'Cheaper, faster transactions than Aurex, for the same apps.', use: 'The same apps as Aurex, at a fraction of the fee.', who: 'Cost-conscious traders and new apps',
    how: 'A newer design that processes many transactions in parallel. Fast, but less tested.', edge: 'Fees under a penny; some popular apps have moved over from Aurex.', rivals: ['Aurex', 'Solace'],
    supply: [5000, 10000], team: 'A venture-backed start-up', top10: 47, devs: 90, listings: 'Some large exchanges' },
  KTC: { launched: 2023, tag: 'A meme coin with a dog mascot and a loud online following.', use: 'Mostly trading and online tipping.', who: 'Retail traders and social media communities',
    how: 'Runs as a token on Aurex. Nothing new technically.', edge: 'A big, loyal community; prices jump when celebrities mention it.', rivals: ['Doggo', 'Pepecash'],
    supply: [120000, 0], team: 'Anonymous founders', top10: 61, devs: 4, listings: 'A few exchanges' },
};

// Property developers (fictional) and project names. Places are real; nothing else is.
export const DEVELOPERS = ['Ashgrove Developments', 'Calder & Wynn', 'Northstone Homes', 'Brickfield Partners', 'Merrow Estates', 'Tallis Property Group'];
export const PLACES = ['Manchester', 'Leeds', 'Bristol', 'Glasgow', 'Birmingham', 'Cardiff', 'Edinburgh', 'Liverpool', 'Brighton', 'Newcastle', 'Nottingham', 'Sheffield'];
export const SCHEMES = ['Riverside Quarter', 'Canal Wharf', 'Station Yard', 'The Ropeworks', 'Mill Lane', 'Harbour Point', 'Foundry Court', 'Park Gate', 'The Old Dairy', 'Kingsway Exchange'];
export const PROP_TYPES = ['apartments', 'student housing', 'offices', 'a logistics warehouse', 'a retail park', 'later-living homes'];

// The niche for each kind of scheme: who it's for, how investors get paid back (exit), what drives demand,
// its size (units: [min, max, noun]) and the value per unit (£k, before a city's price level).
export const PROP_INFO = {
  apartments: { who: 'Young professionals renting or buying their first home', exit: 'The flats are sold to buyers and landlords as they complete; sales repay investors.',
    demand: 'Rents and house prices in the city, and how easily buyers can get mortgages.', units: [80, 220, 'flats'], per: 260, pre: 'Pre-sold' },
  'student housing': { who: 'University students wanting purpose-built rooms', exit: 'Sold on completion to a student housing operator, who runs it for the rental income.',
    demand: 'Student numbers at the local universities, and how short the city is of beds.', units: [300, 600, 'beds'], per: 85, pre: 'Pre-let to a university' },
  offices: { who: 'Companies looking for modern, energy-efficient offices', exit: 'Let to tenants, then sold to a property fund once occupied.',
    demand: 'Demand for good-quality offices: firms are moving to fewer but better buildings.', units: [60, 200, '000 sq ft'], per: 450, pre: 'Pre-let' },
  'a logistics warehouse': { who: 'Online retailers and delivery firms', exit: 'Let on a long lease, then sold to an investor for the rental income.',
    demand: 'Online shopping and firms holding more stock near cities.', units: [150, 400, '000 sq ft'], per: 140, pre: 'Pre-let' },
  'a retail park': { who: 'Discount supermarkets, DIY and homeware chains', exit: 'Shops are let on long leases and the park is sold to an investor.',
    demand: 'Out-of-town shopping is holding up better than high streets.', units: [6, 12, 'shop units'], per: 2400, pre: 'Pre-let' },
  'later-living homes': { who: 'Over-65s moving to smaller homes with care on site', exit: 'Homes are sold to residents as they complete; an operator runs the care services.',
    demand: 'An ageing population and a shortage of homes designed for later life.', units: [60, 140, 'homes'], per: 330, pre: 'Pre-sold' },
};
// Each city's market: price level (1 = UK average for these schemes) and a line on local demand.
export const CITY_INFO = {
  Manchester: [1.05, 'One of the fastest-growing city centres, with lots of new building competing for buyers.'],
  Leeds: [0.95, 'A big financial and legal job market; less new supply than Manchester.'],
  Bristol: [1.2, 'High prices and tight planning keep new homes in short supply.'],
  Glasgow: [0.85, 'Lower prices and a large student population.'],
  Birmingham: [0.95, 'Big regeneration projects and a new rail link are drawing firms and people.'],
  Cardiff: [0.85, 'A steady market with government and university jobs.'],
  Edinburgh: [1.2, 'High prices, strong tourism and a shortage of land in the centre.'],
  Liverpool: [0.8, 'Low prices and high rental yields; demand varies a lot by area.'],
  Brighton: [1.25, 'Expensive and short of space, with many London commuters.'],
  Newcastle: [0.8, 'Affordable, with two big universities.'],
  Nottingham: [0.85, 'Two universities and a growing number of graduate jobs.'],
  Sheffield: [0.8, 'Affordable, with a large student population and new city-centre schemes.'],
};

// Fictional start-ups. tag: the one-line pitch. who: the niche (customers). problem, model (how it makes money),
// edge (what's different), mkt: UK market size (£bn), rivals: fictional competitors, use: what the money is for.
export const STARTUPS = [
  { name: 'Fernway', sector: 'Climate tech', city: 'Bristol', what: 'Software that cuts energy use in office buildings.', tag: 'Smart controls that tune heating, cooling and lighting room by room.',
    who: 'Owners and managers of mid-sized office blocks', problem: 'Offices heat and light empty rooms; energy is often the biggest bill after rent.', model: 'Monthly subscription per building, priced by floor area.',
    edge: 'Fits existing building systems without new hardware, so set-up takes days, not months.', mkt: 3.2, rivals: ['Ambient Grid', 'Thermalogic'], use: 'Sales team and a first office in Germany.' },
  { name: 'Quillo', sector: 'Fintech', city: 'Leeds', what: 'An app that automates bookkeeping for sole traders.', tag: 'Snap a receipt and your tax return writes itself.',
    who: 'Sole traders: plumbers, hairdressers, freelancers', problem: 'Bookkeeping eats evenings and mistakes on tax returns cost fines.', model: 'Monthly subscription, plus a fee for filing tax returns.',
    edge: 'Links to bank accounts and sorts spending automatically; approved for digital tax filing.', mkt: 1.4, rivals: ['Ledgerly', 'TaxTidy', 'Booksy'], use: 'Marketing and a payroll feature.' },
  { name: 'Brightpath Robotics', sector: 'Robotics', city: 'Cambridge', what: 'Warehouse robots that pick and pack orders.', tag: 'Robot arms that pick mixed items from shelves at human speed.',
    who: 'Online retailers and third-party warehouses', problem: 'Warehouses struggle to hire pickers, especially at peak times.', model: 'Robots leased per month, with a fee per item picked.',
    edge: 'Its grippers handle soft and odd-shaped items that most robots drop.', mkt: 5.8, rivals: ['Pickwell', 'Ostra Automation'], use: 'Building 40 more robots for customer pilots.' },
  { name: 'Tandem Health', sector: 'Health tech', city: 'Manchester', what: 'Remote monitoring for patients after surgery.', tag: 'Wearable patches that let patients recover at home, watched by nurses.',
    who: 'NHS trusts and private hospitals', problem: 'Patients stay in hospital for checks they could do at home, blocking beds.', model: 'Contracts with hospitals, paid per patient monitored.',
    edge: 'Already approved as a medical device, which takes rivals years.', mkt: 2.1, rivals: ['Vitalink', 'WardWatch'], use: 'Clinical evidence and NHS sales.' },
  { name: 'Loopcart', sector: 'Retail tech', city: 'London', what: 'Reusable packaging for online grocery deliveries.', tag: 'Crates and bags that come back with the next delivery.',
    who: 'Online grocers and meal-kit companies', problem: 'Single-use packaging is costly and new rules charge firms for waste.', model: 'Fee per delivery for the packaging, cleaning and tracking.',
    edge: 'Tracks every crate, so fewer go missing; one grocer already uses it in two cities.', mkt: 0.9, rivals: ['ReBox', 'Circuli'], use: 'Washing centres in three more cities.' },
  { name: 'Mossbank Energy', sector: 'Energy', city: 'Glasgow', what: 'Home batteries leased to households.', tag: 'No upfront cost: store cheap night-time power and use it at peak.',
    who: 'Homeowners with solar panels or electric cars', problem: 'Home batteries cost thousands upfront, so few households buy them.', model: 'Monthly lease, plus a share of savings from selling power back to the grid.',
    edge: 'Runs the batteries together as a virtual power plant and earns from the grid.', mkt: 4.5, rivals: ['Voltshare', 'HomeCell', 'Brightwatt'], use: 'Batteries for 2,000 more homes.' },
  { name: 'Parlay Learning', sector: 'Education', city: 'Edinburgh', what: 'AI tutoring for secondary-school maths.', tag: 'A tutor in every pocket that spots exactly where a pupil is stuck.',
    who: 'Secondary schools, and parents paying directly', problem: 'Private tutoring is expensive and teachers can\'t give every pupil one-to-one time.', model: 'Licences sold to schools per pupil, and a family subscription.',
    edge: 'Built with maths teachers; matched to the exam boards\' syllabuses.', mkt: 1.1, rivals: ['Mathsy', 'TutorLoop'], use: 'Science subjects and school sales.' },
  { name: 'Sablefin', sector: 'AI', city: 'London', what: 'Tools that check AI models for errors before release.', tag: 'Crash tests for AI: find the failures before customers do.',
    who: 'Banks, insurers and software firms using AI', problem: 'New rules make firms prove their AI is safe and fair, and most can\'t yet.', model: 'Annual software licences, priced by the number of models checked.',
    edge: 'Founders built testing tools at a big AI lab; its reports match regulators\' checklists.', mkt: 2.6, rivals: ['Veritas AI', 'ModelGuard', 'Clearbench'], use: 'Engineers and a US sales office.' },
];

export const TEAMS = [
  ['Halvern City', 'HAL'], ['Redmoor Athletic', 'RED'], ['Ashvale Rovers', 'ASH'], ['Kestle United', 'KES'],
  ['Valeport', 'VAL'], ['Northmere Town', 'NOR'], ['Elmstead Wanderers', 'ELM'], ['Port Saxby', 'POR'],
  ['Thornfield Forge', 'THO'], ['Greywater Albion', 'GRE'],
];

// Economy: long-run level, daily pull back to it, and daily noise.
export const ECON = { I: { mu: 2.8, k: 0.04, s: 0.05 }, G: { mu: 1.3, k: 0.04, s: 0.05 } };
