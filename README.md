# Invoice Desk

[![CI](https://github.com/hindbakal/invoice-desk/actions/workflows/blank.yml/badge.svg)](https://github.com/hindbakal/invoice-desk/actions/workflows/blank.yml)
![Electron](https://img.shields.io/badge/Electron-45-47848f)
![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178c6)
![React](https://img.shields.io/badge/React-19-61dafb)
![SQLite](https://img.shields.io/badge/SQLite-offline-003b57)

Invoice Desk is a desktop app for freelancers and small businesses in Manitoba. It creates invoices in **English or French**, adds **GST (5%)** and **Manitoba PST/RST (7%)**, keeps everything **offline** in a local SQLite file, and exports a clean **PDF** ready to send.

*Français plus bas.*

![Dashboard](docs/dashboard-en.png)

## Features

- **Dashboard:** unpaid total, overdue invoices, amount paid this year, and the latest invoices.
- **Invoices:** line items with fractional quantities (hours), automatic numbers per year (INV-2026-0001), due date 30 days later by default, draft, sent and paid status.
- **Taxes:** GST and PST can each be switched on or off per invoice. Amounts are kept in integer cents and tax is rounded to the cent.
- **Bilingual:** the app switches between English and French, and each invoice has its own language, so a French client gets a French invoice (TPS, TVD, "1 décembre 2026", "2 912,00 $").
- **PDF export:** a printable Letter-size invoice, saved wherever you choose. See the [sample French invoice](docs/sample-invoice-fr.pdf).
- **Clients and business settings:** client addresses, your business name, address and GST number on every invoice.
- **Offline and private:** no account and no server. Data stays in one SQLite file on the computer.

| Invoice list | Invoice editor (French) |
|---|---|
| ![Invoice list](docs/invoices-en.png) | ![Invoice editor in French](docs/editor-fr.png) |

## How it's built

- **Electron 45** with a sandboxed renderer and a small preload bridge (`contextIsolation`, no Node.js in the page, strict Content Security Policy).
- **React 19 + TypeScript (strict)** for the interface, bundled with **esbuild**.
- **SQLite through sql.js** (WebAssembly), so the app needs no native module and builds the same on Windows, macOS and Linux. Invoices and their lines are saved in a transaction.
- **Pure, tested core:** tax maths, invoice numbering, money and date formats, the printable invoice and the data layer live in `src/core/` with no Electron code, so they run under **Vitest**.
- **25 unit tests** and a type check run on every push with **GitHub Actions**. A manual workflow builds the **Windows installer** with electron-builder and publishes it as a release.
- The README screenshots and the sample PDF are produced by the app itself (`INVOICE_DESK_SCREENSHOTS=docs npm start`).

## Run it locally

Requirements: Node.js 22.

```bash
git clone https://github.com/hindbakal/invoice-desk.git
cd invoice-desk
npm install
npm start
```

Other commands: `npm test` (unit tests), `npm run typecheck`, and `npm run dist` (installer for the current system, in `release/`).

## Project structure

```
src/core/          tax, money, numbering, translations, printable invoice, SQLite repository (no Electron)
src/main/          Electron main process (window, IPC, PDF export) and the preload bridge
src/renderer/      React interface: dashboard, invoices, invoice editor, clients, settings
tests/             Vitest unit tests
build.mjs          esbuild bundling
```

---

## En français

Invoice Desk est une application de bureau pour les travailleurs autonomes et les petites entreprises du Manitoba. Elle crée des factures en **français ou en anglais**, ajoute la **TPS (5 %)** et la **TVD du Manitoba (7 %)**, garde tout **hors ligne** dans un fichier SQLite local, et exporte la facture en **PDF**.

- Tableau de bord : impayés, factures en retard, montant payé cette année.
- Numérotation automatique, lignes avec quantités décimales (heures), états brouillon, envoyée et payée.
- Chaque facture a sa propre langue : un client francophone reçoit une facture en français.
- Electron, React, TypeScript strict, SQLite (sql.js), 25 tests unitaires et intégration continue avec GitHub Actions.

## Author

**Hind Bakal**, web and mobile application developer · [hindbakal.github.io](https://hindbakal.github.io) · [GitHub](https://github.com/hindbakal) · [LinkedIn](https://www.linkedin.com/in/hind-bakal-266a9b303)

Licensed under the [MIT License](LICENSE).
