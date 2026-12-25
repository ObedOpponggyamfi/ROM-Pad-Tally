# ROM Pad Tally

Records ore haulage trips leaving the Abore and Esaase ROM pads. It has two parts that share one database:

- **Android app** for tally clerks: pick the material, tap a truck, and the departure is recorded. It keeps working without internet and sends later.
- **Web dashboard** for Asanko and contractor supervisors: live board, tally sheets, corrections, sign-off, reports and setup.

## Try it

The online pages are in **test mode**: they open without a login, use made-up trips, and keep everything in the visitor's own browser.

- Dashboard: https://obedopponggyamfi.github.io/ROM-Pad-Tally/
- Clerk's screen: https://obedopponggyamfi.github.io/ROM-Pad-Tally/docs/clerk.html

Open both in the same browser and a trip recorded in one appears in the other. To bring back sign-in and the live database, set `TESTING=False` in `web/build.py`, run it, and push.

## Who can do what

| Role | Sees | Can do |
|---|---|---|
| Tally clerk | Own contractor | Record trips and stoppages |
| Contractor supervisor | Own contractor | Correct trips, manage trucks, sign off the day |
| Asanko management | All contractors | View and report |
| Asanko geology | All contractors | Open and close stockpiles |
| App admin | All contractors | Add people, trucks and materials |

The database enforces this through `app/rules.json`. A supervisor's sign-off locks the day for that contractor.

## Folders

- `app/` the Android app. `www/index.html` screens, `www/model.js` tally rules, `www/cloud.js` logins, live link and exports, `android/` the app shell
- `web/` dashboard source. `python3 web/build.py` makes `docs/index.html`
- `docs/` the pages that go online: `index.html` the dashboard, `clerk.html` the clerk's screen for testing. They hold no real names, trips or keys
- `test_all.py`, `test_mode.py`, `app/test/` tests of the phones, the dashboard and the test mode

## Kept out of this repository

These are in `ROM-Pad-Tally-project-keep-private.zip`. Never commit them.

- `app/keep-private/` the signing key and its password. Every app update must be signed with this key
- `app/www/names.js` the real truck and driver lists. Without it, the build uses the made-up `app/names.sample.js`

## Set up the live database (later)

1. Create a project at console.firebase.google.com.
2. Under Realtime Database, create a database in locked mode.
3. Open its Rules tab, paste in `app/rules.json` and publish.
4. Under Authentication, switch on Email/Password.
5. In the app, tap Connect, then "I am setting this up for the first time". Enter the database link and Web API key, and create the admin account straight away.
6. Put `docs/index.html` online, open it, sign in as admin, and copy the links from Setup.

## Build and test

```
sudo apt install default-jdk aapt dalvik-exchange zipalign apksigner libandroid-23-java
app/build.sh                      # makes the signed APK, needs app/keep-private/
python3 web/build.py              # makes docs/
cd app && npm install && node test/rules.js && cd ..
python3 test_all.py               # needs Python Playwright and Chrome
```

The tests use a stand-in for Firebase. The app has not yet been tried on real phones with a real Firebase project.
