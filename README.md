# COACH AHMED
Private single-coach training workspace. Firebase Authentication and Cloud Firestore provide identity and persistence. No client accounts. Never put passwords or administrator credentials in this repository.

## Run and deploy
Use Node 22+, npm and Java for emulator tests.
1. Run `npm ci`, `npm test`, `npm run test:rules`, and `npm run build`.
2. Serve `web/` on localhost or HTTPS. A prebuilt browser bundle is included. Routes use URL hashes for static hosting.
3. In Firebase project `coach-ahmed-fcecf`, enable Email/Password, provision the specified coach account, and create the default Firestore Standard database. Choose production mode.
4. Sign in to Firebase CLI with a project administrator account. Publish the reviewed policy with `npx firebase deploy --only firestore:rules,firestore:indexes --project coach-ahmed-fcecf`. Alternative: paste the complete firestore.rules file into Firestore Database → Rules → Publish. RTDB is unused.
5. GitHub Pages can serve the site via the included Pages Actions workflow. Set Settings → Pages → Source to GitHub Actions if automatic activation is unavailable. Alternative from an authorized machine: `npx firebase deploy --only hosting --project coach-ahmed-fcecf`.
6. The coach enters only a password on an initial private access screen. The Firebase client configuration, the account email, and the allowed UID are public identifiers. The rules enforce access. Lock workspace signs out the local browser. For recovery use Firebase Authentication's administrative password-reset process; revoke refresh tokens/disable the account for a lost device and consider existing token lifetime. Do not create accounts for clients.
7. Firestore Spark quotas apply. Photo upload is optional and requires Blaze, an active Cloud Storage bucket, authorized browser CORS for SDK blob reads and publishing `storage.rules`. No billing change is made by the application.

## Exercise catalog
The bundled JSON contains 880 unique normalized names and 880 unique IDs from the public-domain [free-exercise-db](https://github.com/yuhonas/free-exercise-db) dataset. It includes names, muscle group, equipment and category. This counts distinct names, not an independent audit of all aliases. The source license is in DATA-LICENSE.md. To rebuild, download `dist/exercises.json` at revision `1932bd844ae839ec2d9bcdc95be43f49636ee0d4` and run `python scripts/catalog.py /path/to/exercises.json`. Coach-created items are additional shared Firestore records.

## Data and behavior
Private records are under coaches/{uid}/{collection}/{id}. Movement IDs and physical machine IDs are separate. Workouts retain the label and unit seen at logging time. Per-client comparable histories derive from completed sets, normalized kg and actual source dates. Record corrections recompute on read. Warm-ups are excluded from heaviest records. No Cloud Functions deployment is needed for these workflows. Conflicting document revisions fail rather than silently overwrite. A single Firestore transaction reserves calendar days for an entire recurring booking. One linked draft per appointment and atomic completion prevent duplicate attendance. Package use is derived from completed appointments, allocating earlier eligible packages first. Reversing attendance recalculates balances. The Firestore SDK uses memory caching on shared devices. The app currently subscribes to coach-level collections and is intended for a small workspace.

## Scope
Implemented private access, dashboard, client profiles and archiving, daily/weekly/monthly/agenda lists, minute-level booking and recurring appointments, a workout logger with per-machine history, custom exercises/machines, completed-set corrections, records, timed and distance efforts, measurements, permission-based private photos when Storage is enabled, simple programs, tasks, notes, attendance, package balances, and scoped printable/CSV set reports. The four avatars are in web/assets as transparent PNG and WebP. Source photos are excluded from the public repository.

Advanced master-spec items still needing development include graphical drag/resize calendar and group bookings, series-wide editing, full offline conflict recovery across devices, complex multi-day program assignment/versioning, all requested analytic charts and record types, large-history pagination/indexed summaries, full backup/restore and audited destructive cleanup. Do not claim full master-spec acceptance or production validation based only on emulator tests.
