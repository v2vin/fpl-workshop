# Video: how to pick and confirm your FPL team

Directions for recording a short phone-shaped screen video (about 60–90 seconds) that shows a
league member how to pick their FPL team in the app and confirm it with the team-name code. It
uses the **local** copy of the app, the Firebase emulators and a made-up account, so nothing
touches the live site or anyone's real data.

Written to be followed by a person or by a Claude skill that can run shell commands and drive a
browser.

## Ground rules

- Use only `http://localhost:5173`. Never open or change `fpl-workshop.web.app` for this.
- Use only the made-up demo account. Never sign in to a real Google or FPL account in the
  recording browser, and never type real passwords.
- Renaming a team on FPL cannot happen locally. The helper script plays FPL's part (step 6,
  scene 6), and the rename itself is filmed separately or shown as a caption (scene 5).
- In the live app the check runs a few times a day. The demo confirms in seconds, so the
  narration must say "within a few hours", not "instantly".

## 1. Prerequisites (once)

All commands run from the app folder:

```bash
cd /Users/vitumbikovinkhumbo/Documents/source/repos/private/fpl-workshop/fpl-workshop
```

- Java 21 must be on the PATH for the emulators: `source ~/.zshrc` first if `java -version`
  fails (see the Homebrew `openjdk@21` line in `~/.zshrc`).
- Dependencies installed: `npm install`.
- Google Chrome, for the recording.

## 2. Start the local app

1. Start Vite and the emulators, and leave it running:

   ```bash
   source ~/.zshrc && npm run dev
   ```

   Wait for `All emulators ready` in the output. (In the Claude desktop app's browser pane the same
   thing is the `dev` launch configuration.)

2. In a second terminal, load the current league and the gifts into the emulator:

   ```bash
   npm run sync:fpl:emulator
   npm run seed:gifts:emulator
   ```

3. Open `http://localhost:5173` and check the league table shows real teams.

## 3. Reset before every take

```bash
node scripts/demo-team-video.mjs reset
```

This removes every team pick, account record, saved email and emulator sign-in from the local
emulator only. Then, in the browser on `http://localhost:5173`, sign out if signed in, run
`sessionStorage.clear()` in the console (it remembers "Later" taps), and reload.

`node scripts/demo-team-video.mjs status` shows the current picks at any time.

## 4. Browser and recorder

- Chrome window, bookmarks bar hidden, page zoom 100%.
- Phone size: open DevTools (⌥⌘I), turn on the device toolbar (⇧⌘M), pick **iPhone 12 Pro**
  (390 × 844) or set 390 × 844 by hand. Undock DevTools into its own window so it is out of shot.
- Record with macOS: ⇧⌘5 → **Record Selected Portion**, drawn tightly around the phone frame.
  Stop with the stop button in the menu bar.
- Do the sign-in (step 5) before pressing record, so the video starts on the app.

## 5. Sign in as the demo account (before recording)

**Option A — through the sign-in screen (Chrome, by hand):**

1. Tap **Sign in** in the header. A window titled "Sign-in with Google.com" opens; this is the
   emulator's stand-in for Google.
2. Tap **Add new account**, enter display name `Demo Manager` and email
   `demo.manager@example.com`, then **Sign in with Google.com**.

This window says "Auth Emulator", which real users never see, so keep it out of the video.

**Option B — for automated browsers where that window does not open:**

```bash
node scripts/demo-team-video.mjs token
```

It prints a short snippet. Paste the whole snippet into the browser console on
`http://localhost:5173`; it answers `signed in as Demo Manager`.

## 6. Shot list

Start recording on the Table page, signed in, with the "Which team is yours?" card showing.

| #   | On screen                                                                        | Action                                                                                    | Suggested narration                                                                                           |
| --- | -------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| 1   | Table page; card **Which team is yours?** at the top                             | Pause two seconds                                                                         | "After you sign in with Google, the app asks which team is yours."                                            |
| 2   | **Your team** list                                                               | Choose **Mlimi Wa Soya · Soya Pieces**, tap **That's me**                                 | "Pick your name from the league list. Teams someone has already picked say taken."                            |
| 3   | **Is this you?** with the name and team                                          | Tap **Yes, that's my team**                                                               | "Check it's you, then confirm. One team per person."                                                          |
| 4   | **Prove it's your team** — "Add -FPL-123 to your team name" and a suggested name | Tap **Copy**; it changes to **Copied**                                                    | "Now prove it's yours. The app gives you a code and the name to use. Tap Copy."                               |
| 5   | _Not in the local app_                                                           | Film separately on a phone, or show a caption                                             | "In the FPL app or on the FPL site, rename your team to that name and save."                                  |
| 6   | Same screen                                                                      | Off camera, run `node scripts/demo-team-video.mjs confirm`; the card disappears by itself | "The app checks FPL a few times a day. When it sees the code, you're confirmed. No need to do anything else." |
| 7   | Bottom bar → **Cabinet**, scroll to **Your account**                             | Show **Your team … Confirmed**                                                            | "Your Cabinet now says Confirmed."                                                                            |
| 8   | Same                                                                             | Pause on the badge                                                                        | "Once it says Confirmed, change your team name back. That's it."                                              |

Notes for the shots:

- The code is three random digits, different every take; the suggested name always matches it.
- If the team name plus code is longer than 20 characters, the app suggests a shortened name and
  says so. Soya Pieces fits, so it is a clean example.
- Optional extra shot before scene 6: open **Cabinet**; the same code and Copy button also sit
  under **Not confirmed yet** in **Your account**, which is where members can find it later.
- Optional closing line: "Can't rename your team? Send FPL Workshop a screenshot from your
  logged-in FPL account instead."

## 7. After recording

```bash
node scripts/demo-team-video.mjs reset
```

Stop `npm run dev` with Ctrl-C when finished. Nothing needs undoing on the live site.

## Troubleshooting

| Problem                                            | Fix                                                                                                       |
| -------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| No "Which team is yours?" card                     | "Later" was tapped: run `sessionStorage.clear()` and reload. Or a team is already picked: reset (step 3). |
| Team list is empty                                 | Run `npm run sync:fpl:emulator` while `npm run dev` is up.                                                |
| Soya Pieces says taken                             | A previous take is still there: reset (step 3).                                                           |
| `The emulators are not running`                    | Start `npm run dev` (step 2) and wait for `All emulators ready`.                                          |
| `Nothing to confirm`                               | Pick the team first (scenes 2–3); the code must be showing.                                               |
| `confirm` fails with an address-in-use error       | Something else is on port 8765; close it and run `confirm` again.                                         |
| The sign-in window opens in the same tab and stops | The browser blocks pop-ups; use option B in step 5.                                                       |
