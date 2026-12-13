# Rent Ledger Lite

A free, offline rent and expense tracker for small landlords. Add your tenants, record rent as it arrives, and the dashboard shows who is behind and by how much. Log repairs, insurance and other costs, and see a year summary by category and property.

It is one HTML file. No install, no account, no network calls. Your data stays in your browser on your device.

![status](https://github.com/frostivlabs/rent-ledger-lite/actions/workflows/ci.yml/badge.svg)

## Try it

Download `index.html` and open it in any browser.

## What it does

- Tenants with property, unit, monthly rent, due day, lease dates and deposit
- Rent: record each payment; balances work themselves out (rent charged so far minus payments)
- Dashboard: rent received vs due this month, and who is behind
- Expenses by category and property (repairs, insurance, property tax and more)
- Year report: income, expenses by category, net, and totals per property

## Free vs full

| | Free (this repo) | Full |
| --- | --- | --- |
| Tenants | up to 3 | unlimited |
| Expenses | up to 25 | unlimited |
| Dashboard, balances, year report | yes | yes |
| Saved on your device | yes | yes |
| Backup and restore | no | yes |
| CSV export (payments, expenses, year) | no | yes |
| Print-ready year report | no | yes |

The full version is a one-time purchase, no subscription: [get the full version](https://buy.polar.sh/polar_cl_9dEaIz7aOlO4BHjdDPogE91lv14yekBpH1lIP1clH9s).

## How balances work

Rent is charged on the due day of every month from the lease start up to today (and until the lease end, if set). Due days are limited to 1-28 so every month has one. A balance above zero means the tenant owes; below zero is a credit.

## Your data

Data is saved in this browser's local storage. Clearing browser data, or opening the file in a different browser or from a different folder, starts empty. The free version has no backup feature, so avoid clearing site data.

This is a record-keeping tool, not tax, accounting or legal advice.

## Develop

```
npm test        # unit tests (Node 20+, no dependencies)
npm run build   # regenerates index.html from src/
```

`src/core.cjs` holds the logic and `src/template.html` the interface. Do not edit `index.html` by hand; CI fails if it differs from the build.

## License

MIT. See `LICENSE`.
