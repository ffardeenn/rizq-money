# Rizq — Personal Money Plan

Rizq is a local-first Android Progressive Web App prototype for salary, budget, expense, subscription, goal, asset, and purchase tracking. It uses no paid AI API or bank connection. Its finance calculations run in the browser; questions needing deeper reasoning or current research can be reviewed and handed to an external AI or web search.

## What is included

- Salary received entry: records actual take-home, optional gross salary and tax withheld, and updates the active payroll profile.
- Editable payroll calendar: employer, pay frequency, usual payday, and next expected payday.
- Monthly budget with editable planning amounts and a safe-to-spend estimate.
- Manual expenses and CSV import, with duplicate rows skipped and imported categories marked for review.
- Recurring subscription tracking with price, cycle, next charge, payment note, and in-app renewal reminders.
- Goals, opportunity notes, assets and debts, ready for you to enter on your device.
- Purchase scenario check, external research handoff with an editable preview, and saved research notes.
- Encrypted, password-protected backup and restore.
- Offline app shell after first load; records stay in this browser’s local storage.

## Starting setup

The public app source contains no personal salary, budget, asset, goal, debt, or transaction values. New installs start with empty financial records; enter your own figures on your device. No actual bank transactions or payroll dates are invented.

## Run locally

Serve this directory from an HTTPS static host to install it as a PWA and enable secure browser features such as encrypted backup. A local development server can also serve it at `http://localhost` for preview. No build step or package installation is required.

For Android, open the HTTPS address in Chrome and choose **Install app** or **Add to Home screen**. The service worker caches the app shell after the first visit.

## Privacy, AI handoff, and reminders

- No credentials, CNIC, account numbers, or bank connections are requested. Financial records stay in this browser's local storage and are not sent to the hosting service by the app. The host may still receive routine web-server connection information such as IP address.
- External handoff is opt-in. The app previews the question and any selected context before opening Claude, ChatGPT, Gemini, or a web search URL. The user should verify the destination page filled the prompt correctly.
- The outside response is not automatically imported. Paste any useful answer into Research Notes with a source and check date.
- Subscription reminders are checked when the app opens. The app may show a browser notification when permission is granted, but reminders while the app is closed are not guaranteed without a push service.
- Clearing browser data or uninstalling the PWA can delete local records. Export an encrypted backup and keep its password safe. There is no password recovery.

## Important limits

This is a first version, not a connected bank or live investment service. Live tax, product, and market information must be checked through the linked official sources or an external research tool. Religious rulings are not issued by the app; disputed matters should be checked with the user’s chosen scholar or marja. The estimate feature relies on the entered budget and simple local rules; it is not a substitute for reviewing the full decision.
