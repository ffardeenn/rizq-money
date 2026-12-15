# Rizq — Personal Money Plan

Rizq is a local-first Android Progressive Web App prototype for salary, budget, expense, subscription, goal, asset, and purchase tracking. It uses no paid AI API or bank connection. Its finance calculations run in the browser; questions needing deeper reasoning or current research can be reviewed and handed to an external AI or web search.

## What is included

- Salary received and other-income entries: record take-home, source, date, and optional note; logged income updates the cash balance.
- Editable payroll calendar: employer, pay frequency, usual payday, and next expected payday.
- Priority-first payday allocation preview with explicit confirmation; due days break ties within the priority order. Missing essential targets stay visibly unset and block allocation rather than being treated as zero.
- Home-screen next moves are calculated on-device from the user's own income, targets, spending, goals, and recurring charges. They can flag missing essentials, unassigned income, overspent targets, an unset reserve, a goal gap, and recurring costs; they never transfer money or change targets automatically.
- Editable monthly targets, include/exclude controls, priority, and due day; each category shows planned target, assigned amount, actual spending, and remaining amount.
- A cash breakdown separates total account balance, remaining plan commitments, goal earmarks, and free cash. Paycheck allocation uses unallocated current-month income rather than reallocating the full account balance.
- Optional target suggestions average up to three completed months of local expense history. Suggestions only fill the edit form; they are saved only after review.
- Manual expenses and CSV import, with duplicate rows skipped and imported categories marked for review.
- Recurring subscription tracking with price, cycle, next charge, payment note, and in-app renewal reminders.
- Editable goals with targets, current savings, dates, and a shortfall estimate after unpaid plan costs and other earmarked goals; manual cash balance, opportunity notes, assets and debts.
- Local extra-funds suggestions prioritize the recorded plan and goals. They never move or invest money automatically.
- On-device app feedback/request list with statuses and an optional reviewed copy/open handoff to ChatGPT. It cannot modify the app by itself.
- Purchase scenario check, external research handoff with an editable preview, and saved research notes.
- Encrypted, password-protected backup and restore.
- Offline app shell after first load; records stay in this browser's local storage. The app requests persistent browser storage where supported and protects unreadable saved data from being overwritten by a blank state.

The cash figure is an account-balance snapshot that includes savings earmarked for goals. Recording new salary/other income increases it; recording a new expense decreases it. Transfers to goals leave total cash unchanged. If you enter old transactions, update the snapshot afterward to avoid applying those changes twice. An income entry is not assigned to categories until you review and confirm the allocation; unallocated income remains visible in Plan.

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
