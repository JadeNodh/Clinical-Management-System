# Clinic website

A web version of the console program, with the same rules: patients book visits, doctors answer requests and write reports.

![A doctor's schedule](docs/schedule.png)

## Run it

You need Node.js 22 or newer.

```
npm install
npm run dev
```

Choose "Try as a doctor" or "Try as a patient", or log in to a sample account such as `dr.sample` or `maya.example` with the password `demo-clinic`. Open the site in two tabs to be a doctor in one and a patient in the other.

`npm run build` makes a single file, `dist/index.html`, that any web host can serve.

## How it is organised

| File | Purpose |
| --- | --- |
| `src/clinic.js` | The rules: accounts, double booking, visit status, reports |
| `src/dates.js` | Clinic days and how dates are shown |
| `src/password.js` | Salted password hashing (PBKDF2 with SHA-256) |
| `src/store.js` | Saving in the browser and keeping tabs in step |
| `src/pages/` | One file for each screen |

`npm test` checks the rules.

## Limits

This is a demo with no server. Everything is saved in the visitor's own browser, so nobody else sees it, and the login does not protect it from someone using the same browser. Do not enter real medical details. The clinic opens Monday to Friday at fixed half-hour times, while the console version accepts any date and time. The two versions do not share data.
