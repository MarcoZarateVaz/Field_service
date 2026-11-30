# Field Service · Sidel and Arol Local Pilot

A local pilot for preparing field service visits. Sidel confirms site details, contacts, access, and safety requirements. Arol confirms the equipment, scope, and tools. The technician reviews the consolidated visit sheet and records the outcome after both confirmations.

## Open the pilot

Open `index.html` in Chrome or Edge. The interface, forms, and examples are included in that file. The forms work offline.

- For a walkthrough, select **Preparation Guide → Browse sample services**. The 20 fictional visits are also available by adding `#samples` to the GitHub Pages URL.
- To run your own pilot, select **New Service** and complete the **Sidel Form**, **Arol Form**, and **Technician Report** tabs for the same visit.
- Enter the hour and minute in the separate time fields. Use 24-hour time, such as `07` and `30` for 7:30 a.m.

## Update GitHub Pages

1. Open the repository and select **Add file → Upload files**.
2. Upload the contents of this package to the repository root, including `index.html`, `README.md`, `build.py`, `.gitignore`, and `src/`.
3. Commit to the branch configured in **Settings → Pages**. After the Pages deployment succeeds, open the site and refresh it.

## Keep and move visit records

Visits are saved in the current browser when local storage is available. A GitHub Pages deployment still keeps each browser's visits in its own storage. Use **Backups** to export a JSON backup and import it in another browser or device. Keep backups containing real service records outside the repository.

Existing pilot backups can be imported into this English version. The interface translates built-in choices, and text previously entered by users stays as entered.

## Edit and rebuild

Edit the files in `src/` and run `python build.py` with Python 3 to regenerate `index.html`. Commit the source and the regenerated HTML together.

`src/form-schema.mjs` defines the fields, `src/app.js` controls the interface, and `src/local-store.js` handles visit validation and storage. Visual assets are in `src/assets/`.

## IT handoff

See the IT implementation section of **Preparation Guide**. A shared rollout across devices requires corporate identity, per-role access, shared storage, and an audit history.

Inter is distributed under the license in `src/licenses/`.
