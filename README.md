# Radar Harga Pangan

Food prices in Indonesia as a 3D map, and tools that turn them into shopping decisions. Nine staple foods, 34 provinces, every month since January 2020. The site is in Indonesian.

**Live: [radar-harga-pangan-iota.vercel.app](https://radar-harga-pangan-iota.vercel.app)**

![A 3D map of Indonesia made of pillars, taller and more orange where chili is expensive](docs/home.png)

In November 2026 a kilo of curly chili cost Rp42,500 in Bali and Rp137,500 in Maluku.

## What you can do

| Page | Question it answers |
| --- | --- |
| Peta | Where is it cheap, where is it expensive, and how did that change? |
| Dapat segini | How much does the same money buy in two provinces? Shown as falling 3D food, with real collisions |
| Cek harga | Is the price a seller asks normal? |
| Belanjaan | What does my shopping list cost, here and in the other provinces? |
| Musim | Which months are usually cheap? |
| Perkiraan | In what range will next month's price fall? |
| Cara kerja | Where the numbers come from and what they cannot tell |

## The forecast that did not make it

A ridge model on recent changes, distance to the national price and last year's level was tested against the simplest guess: next month costs the same as this month. The rule was that it had to win in 95 of 100 redraws of the months from 2022 to 2024.

It passed for none of the nine foods. So the site does not claim to know whether prices will rise or fall. It shows a range instead, tested on 2025 and 2026.

| Food | Error, same as now | Error, model | Real price inside the 80% range |
| --- | --- | --- | --- |
| Curly chili | 18.0% | 17.2% | 73% |
| Shallot | 11.9% | 11.4% | 83% |
| Garlic | 4.2% | 4.4% | 80% |
| Rice | 0.8% | 0.9% | 84% |
| Eggs | 3.5% | 3.5% | 83% |
| Chicken | 6.8% | 6.2% | 73% |
| Beef | 1.1% | 1.3% | 77% |
| Cooking oil | 1.0% | 1.3% | 91% |
| Sugar | 1.1% | 1.2% | 86% |

The error is the average distance from the real price. Curly chili could only be tested on 4 months.

## Data

[Indonesia Food Prices](https://data.humdata.org/dataset/wfp-food-prices-for-indonesia) by the World Food Programme, from BPS and PIHPS Bank Indonesia, CC BY-IGO. A province price is the median of its markets. Map borders are from Natural Earth, public domain.

Good to know:

- Prices are monthly. The site always shows the month.
- Curly chili has no data from July 2023 to June 2026. Bird's eye chili stopped in May 2024 and is left out.
- In five months few markets reported. They are marked, and not used for seasons or forecasts.
- The source changed its price type from "aggregate" to "actual" in 2024.

A scheduled workflow downloads the file once a month, checks it, rebuilds the data and commits it. If a check fails, the site keeps the old data.

## Run it

```bash
npm install
npm run dev     # http://localhost:3000
npm test
npm run build   # static site in out/
```

To rebuild the data, download `wfp_food_prices_idn.csv` from the link above:

```bash
pip install -r pipeline/requirements.txt
python pipeline/build.py <folder with the file>
```

`pipeline/map.py` makes the pillar grid from the Natural Earth provinces file and only has to run once. It also needs matplotlib.

## Built with

Next.js, TypeScript, Three.js, Rapier, Python, pandas and scikit-learn. No server, no accounts, no tracking.

Not affiliated with WFP, BPS or Bank Indonesia. Made by [Okan Athallah Maredith](https://github.com/reithvxz).
