# Field Service 0.9 · Sidel and Arol Pilot

A local pilot for coordinating field service among Sidel, Arol, Arol's field technician, and the end customer. Sidel requests the service, Arol assigns the field technician and confirms the planned work, and the customer confirms plant access and availability. The field technician reviews the service brief and records the outcome.

## Open the pilot

Open the GitHub Pages HTTPS URL in Safari on iPhone, iPad, or Mac. You can also open `index.html` directly in a desktop browser for a local demonstration. The interface, forms, and examples are included in that file.

- For a walkthrough, select **Overview → View all 20 samples**. Open a featured case under **Examples to present** or scroll through the full list. The 20 fictional visits are also available by adding `#samples` to the GitHub Pages URL. Use the purple **Cancelled** filter to see cancellations with signed reasons.
- To run your own pilot, switch to **Sidel** and start a **New Service**. Use **Profile** in the top-right corner to complete each participant's section.
- Enter the hour and minute in the separate time fields. Use 24-hour time, such as `07` and `30` for 7:30 a.m.

## Install the app

- **iPhone and iPad**. Open the HTTPS site in Safari. Tap **Share → Add to Home Screen**, turn on **Open as Web App** if shown, then tap **Add**.
- **Mac**. Open the HTTPS site in Safari and choose **File → Add to Dock** when available.
- **Chrome and Edge**. Select **Install App** in Field Service and follow the browser's prompt or menu instructions.

You can use the app directly in Safari. Open the hosted app online once so its files can be cached for offline use. If you move records between a browser tab and the installed app, use **Backups** as Administrator to transfer a copy.

## Pilot profiles

| Profile | What it can change |
| --- | --- |
| Sidel | Creates the visit, sets its schedule, records parts shipments, and confirms the Sidel Form. |
| Arol | Assigns its field technician and confirms the technical scope, equipment, tools, and spare parts. |
| Customer | Records quantities physically received at the plant and confirms access, contact, and availability. |
| Technician | Updates the checklist and report. Closes the visit after Sidel, Arol, and the customer confirm. |
| Administrator | Reviews services and manages backups. |

Each profile can review the full service brief. Other profiles’ sections are read-only. Closing or cancelling a visit makes all sections read-only. The selector simulates permissions in the current browser and starts as Administrator when the page reloads.

Open visits from an earlier version require the new Customer confirmation. Previously closed visits keep their historical status. When Sidel saves a schedule change, the new date or time takes effect immediately and existing confirmations stay in place. A change to other general details, such as the scope or plant, reopens the three confirmations and retains the form answers.

## Track parts and review changes

Open **Parts Tracker** in a service. Sidel identifies each part and records the quantity and shipping date. The customer enters how many units are physically on site and the receipt date. Each participant can see which items are outstanding, including partial deliveries. Parts progress is separate from the existing form confirmations that determine readiness.

Open **Service History** to review the changes in a service, including the previous and new values, the time of the save, the active profile, and the name entered by the person making the change. A change to the schedule, an existing lead or technician assignment, or a parts record also needs a reason. For a walkthrough, open **FS-1048** in the sample services to see a revised visit date and a partial delivery. **FS-1056** shows Arol replacing its technician, and **FS-1049** includes a completed technician report.

Earlier pilot records retain their existing data. Updates made after upgrading begin their recorded history. The local pilot uses typed names and device storage. An IT rollout can tie each entry to a verified company account and a central, protected record.

## Cancel a service or export its brief

- Any of the four participant profiles can cancel an open visit. In the service brief, select **Cancel service**, enter the reason, type your name as the signature, and confirm. The cancellation record includes the profile and timestamp. The other three participant profiles receive an in-app notification with the signature and reason.
- Switch to another participant profile and open **Notifications** to see its inbox. The pilot simulates delivery in the same browser. Sending notifications to people on different devices requires shared hosting, accounts, and a notification service.
- Select **Download PDF** on a visit to download a report with the information entered, missing required fields, confirmation status, parts tracking, change history, and any cancellation record.

## Update GitHub Pages

1. Open the repository and select **Add file → Upload files**.
2. Upload the contents of this package to the repository root, including `index.html`, `manifest.webmanifest`, `sw.js`, `icons/`, `.nojekyll`, `README.md`, `build.py`, `.gitignore`, and `src/`.
3. Commit to the branch configured in **Settings → Pages**. After the Pages deployment succeeds, close any old Field Service tabs and installed-app windows, then reopen the same Pages URL online. Keeping the original URL and browser preserves the pilot records stored there.

## Keep and move visit records

Visits are saved in the current browser when local storage is available. A GitHub Pages deployment still keeps each browser's visits in its own storage. As **Administrator**, use **Backups** to export a JSON backup or import one from another browser or device. Keep backups containing real service records outside the repository.

Existing pilot backups can be imported into this English version. Technician names recorded in General Details in the earlier pilot move to the Arol form. The interface translates built-in choices, and text previously entered by users stays as entered.

## Edit and rebuild

Edit the files in `src/` and run `python build.py` with Python 3 to regenerate `index.html`. Commit the source and the regenerated HTML together.

`src/form-schema.mjs` defines the fields, `src/app.js` controls the interface, and `src/local-store.js` handles visit validation and storage. `src/notifications.js` shows cancellation notices by profile, and `src/pdf-report.js` generates the downloadable report. Visual assets are in `src/assets/`.

`manifest.webmanifest`, `sw.js`, and `icons/` provide installation and offline access when hosted. Update the cache version in `sw.js` when releasing a new version of the app.

## IT handoff

See the IT implementation section of **Preparation Guide**. A shared rollout across devices requires corporate identity, per-role access, shared storage, and a centrally protected change history.

Inter is distributed under the license in `src/licenses/`.
