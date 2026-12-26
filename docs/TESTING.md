# Testing Alert App on an Android phone

This guide is for someone who wants to install the app on their own Android phone and try it.
It uses the `main` branch, which holds the complete app (screens, notifications, alarm, database and server functions).
The app talks to the shared Supabase **development** project. Never use real member data in it.

## 1. What you need

- A Windows computer (macOS and Linux work too: skip the Windows scripts and run the commands in step 5 by hand).
- An Android phone with Google Play services (no recent Huawei phone), and its USB cable.
- These tools installed:

  | Tool | Where to get it | Check it works (in a new command window) |
  |---|---|---|
  | Git | https://git-scm.com | `git --version` |
  | Node.js 24 LTS | https://nodejs.org | `node --version` shows v24 |
  | JDK 17 | https://adoptium.net (Temurin 17) | `java -version` shows 17 |
  | Android Studio | https://developer.android.com/studio | open it once and let it finish installing the SDK |

  After installing Android Studio, add these two user environment variables
  (Windows search: "Modifier les variables d'environnement pour votre compte" / "Edit environment variables for your account"):

  - New variable `ANDROID_HOME` = `C:\Users\<you>\AppData\Local\Android\Sdk`
  - Edit `Path`, add a line `C:\Users\<you>\AppData\Local\Android\Sdk\platform-tools`

  Close and reopen any command window afterwards. `adb version` should now work.

- Two private files, **sent to you by Sinda** (they are not in Git):
  - `.env`: the development Supabase address and public key.
  - `google-services.json`: the Firebase file for the Android package `com.eya.alertapp`.

## 2. Get the code (short folder on purpose)

On Windows the Android build fails if the project folder path is long,
so clone the project into `C:\na`:

```bat
git clone https://github.com/sinda-lazaar/Notif-APP.git C:\na
```

Then put the two private files in `C:\na\app\`:

```
C:\na\app\.env
C:\na\app\google-services.json
```

## 3. Prepare the phone

1. Settings → About phone → Software information → tap **Build number** 7 times. Developer options are now on.
2. Settings → Developer options → turn on **USB debugging**.
3. Plug the phone into the computer and unlock it.
4. When the phone asks **"Allow USB debugging?"**, tick **Always allow from this computer** and tap **Allow**.
   If no pop-up appears: in Developer options tap **Revoke USB debugging authorizations**, unplug, plug in again,
   and choose **File transfer** in the USB notification.

## 4. Fix long paths (Windows, once per computer)

Double-click `C:\na\scripts\windows\fix-long-paths.bat` and click **Yes** when Windows asks for administrator rights.
It turns on Windows long path support and updates the build tool `ninja.exe` used by Android Studio
(from the official ninja GitHub release; the old one is kept as `ninja-old.exe`).
Restart the computer when it says **Done**.

If it says `ninja.exe not found`, run step 5 once (it will fail but install the build tools), then come back to this step.

## 5. Build and install the app

Double-click `C:\na\scripts\windows\build-and-run.bat`.

- It installs the packages, lists the phones (yours must say `device`, not `unauthorized`), then builds.
- The first build takes 15 to 25 minutes. Later builds are much faster.
- When it asks **Select a device**, choose your phone (not the emulator) and press **Enter**.
- If the phone asks to install the app, tap **Install**.

At the end, **Alert App** opens on the phone. Keep the black window open: it serves the app's code to the phone.

Next time, you don't need to rebuild. Plug in the phone, double-click `scripts\windows\start-dev-server.bat`,
then open Alert App on the phone.

By hand (any system), from the `app` folder:

```bash
npm install
npx expo run:android --device   # first time, or after native changes
npx expo start --dev-client     # later times
```

To test the alarm on a locked phone with the app closed, install the release build. The development
build cannot start in that situation: its developer menu crashes with `App react context shouldn't be created before`.

```bash
npx expo run:android --device --variant release
```

## 6. Create your account

There is no screen yet for creating invitation codes, so the first accounts are set up by someone with access
to the Supabase development project (Sinda or Adem).

**The first tester (becomes a responsible):**

1. In the app, tap **I have an invitation code**. Enter any code of 6 characters or more (for example `START123`),
   your full name, your email and a password, then tap **Join**.
2. You'll see **"This invitation code is not valid"**. That's expected: your account exists now.
3. Send your email to Sinda. She runs this in the Supabase SQL editor of the development project:

   ```sql
   insert into public.members (id, full_name, role)
   select id, 'Your Name', 'responsible' from auth.users where email = 'you@example.com';
   ```

4. Close the app completely and open it again. You land on the alerts screen.

**More testers (members):** the responsible creates one code per person in the SQL editor:

```sql
insert into public.invitation_codes (code, role, created_by, expires_at)
select 'TEST0001', 'member', id, now() + interval '7 days'
from public.members where role = 'responsible' limit 1;
```

The new tester taps **I have an invitation code** and joins with `TEST0001`. Each code works once.

## 7. What to test

Use at least two phones: one responsible (sender) and one member (receiver).

| # | Test | Expected result |
|---|---|---|
| 1 | Log out, log in again | You come back to the right screen for your role. |
| 2 | Settings → **Set up this phone**: follow every step (notifications, alarms, battery) | Every line turns OK. |
| 3 | Responsible: **Send** a **normal** message to the member | The member gets a notification; the alert shows in their list. |
| 4 | Member: open it and tap **Seen** (a task also offers **Done**, a meeting offers **Yes** / **No**) | The sender's **Tracking** screen updates within seconds. |
| 5 | Member: **Refuse** with a reason | The sender sees the refusal and the reason. |
| 6 | Responsible: send an alert and don't answer it on the member's phone | It is sent again about once a minute, up to the alert's reminder limit (3 by default); then the sender is told. |
| 7 | Responsible: send an **urgent** alert while the member's phone is **locked and silent** | The phone rings like an alarm over the lock screen until the member answers or stops it. **Stop ringing and open** asks to unlock the phone first. |
| 8 | Member account: try to send an urgent alert | Not allowed: only responsibles send urgent alerts. |
| 9 | Settings → **Developer tools** → **Ring the alarm**, then **Stop ringing** | The alarm rings, then stops. |

For each test, note the phone model, Android version, what you did and what happened.
Send failures to Sinda with a screenshot, or open an issue with the bug report template.

## 8. If something goes wrong

| Problem | Fix |
|---|---|
| `Missing tool: node` (or java, adb) | Install it (step 1), then open a **new** window and try again. |
| `unauthorized` next to the phone | Accept the USB debugging pop-up on the phone (step 3). |
| `BUILD FAILED` | Double-click `scripts\windows\save-build-log.bat`. Send `C:\na\build-log.txt` to Sinda. |
| `ninja: error: mkdir(...): No such file or directory` | Path too long: do step 4, restart, build again. Check the project is in `C:\na`. |
| The app shows a red error screen about the server | Start `scripts\windows\start-dev-server.bat`, keep the cable plugged in, reopen the app. |
| The app says **The app is not set up** | `app\.env` is missing or empty. Put Sinda's file there and rebuild. |
| No notification arrives | Check Settings → Set up this phone in the app, and that `google-services.json` is in `app\`. |
