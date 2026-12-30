# Alfred on iPhone — native app + home-screen widget

Goal: get Alfred onto your iPhone as a real app, then add a **home-screen
widget** that shows your streak, next goal, wins, and today's progress.

You chose: **Mac + free Apple ID** (no paid Developer Program yet). This guide
is written for exactly that. Everything here runs on *your Mac* — Claude can
write the code, but Apple requires macOS + Xcode to build iOS, so the build
steps are yours to run. Claude will pair with you on any errors.

---

## Reality check (please read once)

Because it's a **free Apple ID** (Personal Team), three things are true:

1. **The app re-installs every 7 days.** Free provisioning profiles expire after
   a week. You just plug in and press Run again in Xcode to refresh another week.
   (A paid Apple Developer account, ~$99/yr, removes this and unlocks TestFlight
   so you'd never plug in again — optional, later.)
2. **No "App Groups."** That's the normal way an app shares data with its widget,
   and it's paid-only. So our widget pulls your data **over the network** instead
   — the app publishes a tiny JSON snapshot, the widget fetches it. Works fine.
3. **You need:** this Mac, **Xcode** (free, from the Mac App Store), your iPhone +
   a cable (or same Wi-Fi), and your Apple ID signed into Xcode.

---

## Phase A — Alfred as a native app on your phone

Capacitor is already set up in this repo. Two small decisions first, then build.

### A0. Point the app at your real site (one-time)

`capacitor.config.ts` currently loads a Lovable preview URL. Change `server.url`
to **your live Vercel URL** so the native app always shows the real, up-to-date
Alfred:

```ts
// capacitor.config.ts
const config: CapacitorConfig = {
  appId: 'com.YOURNAME.alfred',        // any unique reverse-domain; see A2
  appName: 'Alfred',
  webDir: 'dist',
  server: {
    url: 'https://YOUR-APP.vercel.app',  // <-- your real deployed URL
    cleartext: false,
  },
};
```

(Alternative: delete the whole `server` block to **bundle** the built `dist/`
so the app is fully offline/self-contained. Then you re-run `cap sync` + rebuild
whenever you want the app to pick up new web changes. Loading the Vercel URL is
simpler for staying current; bundling is better offline. Either works.)

### A1. Generate the iOS project (Terminal, on your Mac)

```bash
# from the repo root, on the branch with this guide:
git fetch origin
git checkout claude/alfred-app-0xxm2n

bun install            # or: npm install
bun run build          # produces dist/

npx cap add ios        # creates the ios/ Xcode project (first time only)
npx cap sync ios        # copies web + plugins into it
npx cap open ios        # opens Xcode
```

If `npx cap add ios` complains about CocoaPods, install it once:
`sudo gem install cocoapods` (or `brew install cocoapods`), then re-run.

### A2. Sign it with your free Apple ID (in Xcode)

1. In Xcode's left sidebar, click the blue **App** project → select the **App**
   target → **Signing & Capabilities** tab.
2. **Team:** pick your Apple ID (it'll say "(Personal Team)"). If it's not there:
   Xcode → Settings → Accounts → **+** → add your Apple ID.
3. **Bundle Identifier:** change it to something unique to you, e.g.
   `com.yourname.alfred`. (Must match `appId` in `capacitor.config.ts`.)
4. Xcode shows "Waiting / Registering" then a green checkmark.

### A3. Run it on your iPhone

1. Plug in your iPhone (unlock it, tap **Trust** if asked).
2. Top bar of Xcode: pick your iPhone as the run destination.
3. Press **▶ Run**.
4. First launch, iPhone blocks it: go to **Settings → General → VPN & Device
   Management → [your Apple ID] → Trust**. Re-open Alfred.

✅ Alfred is now an app on your home screen. (If it ever says the app "could not
be verified" after a week — that's the 7-day expiry; just press Run again.)

---

## Phase B — the home-screen widget

The widget is a separate **Widget Extension** target. It fetches a small JSON
snapshot of your stats and renders them.

### B1. Create the public snapshot location (Supabase dashboard — 2 min)

1. Open your Supabase project → **Storage** → **New bucket** → name it `widget`
   → toggle **Public bucket** ON → Create.
2. That's it — files in it are readable at:
   `https://zsmnhphdagevtdooqpqp.supabase.co/storage/v1/object/public/widget/<file>`

### B2. Make the app publish the snapshot (web code — Claude adds this)

The app writes `widget/<your-token>.json` whenever your data changes. `<token>`
is a random id unique to you, shown in Alfred under Settings so you can copy it
into the widget once. Snapshot shape:

```json
{
  "streak": 12,
  "nextGoal": "Save $15,000",
  "nextGoalPct": 41,
  "winsCount": 7,
  "goalsDone": 3,
  "goalsTotal": 10,
  "updatedAt": 1767200000000
}
```

> Claude will wire this publisher into the app in the next step once the bucket
> exists. (Kept out until the bucket is live so nothing errors in your deployed
> app.)

### B3. Add the Widget Extension (Xcode)

1. **File → New → Target…** → search **Widget Extension** → Next.
2. Product Name: `AlfredWidget`. **Uncheck** "Include Live Activity". You can
   leave "Include Configuration Intent" unchecked for a simple static widget.
   → Finish → **Activate** the scheme when prompted.
3. Select the new **AlfredWidgetExtension** target → Signing & Capabilities →
   set **Team** to your Apple ID and give it a unique Bundle ID too
   (e.g. `com.yourname.alfred.widget`).
4. Replace the generated `AlfredWidget.swift` with the code in **B4**, and put
   your snapshot URL in the `SNAPSHOT_URL` constant.

### B4. The widget code (`AlfredWidget.swift`)

```swift
import WidgetKit
import SwiftUI

// Paste YOUR snapshot URL here (from Alfred → Settings → Widget token):
let SNAPSHOT_URL = "https://zsmnhphdagevtdooqpqp.supabase.co/storage/v1/object/public/widget/REPLACE_WITH_YOUR_TOKEN.json"

struct Snapshot: Decodable {
    var streak: Int = 0
    var nextGoal: String = "Set a goal"
    var nextGoalPct: Int = 0
    var winsCount: Int = 0
    var goalsDone: Int = 0
    var goalsTotal: Int = 0
}

struct AlfredEntry: TimelineEntry {
    let date: Date
    let snap: Snapshot
}

struct Provider: TimelineProvider {
    func placeholder(in context: Context) -> AlfredEntry {
        AlfredEntry(date: Date(), snap: Snapshot(streak: 12, nextGoal: "Save $15,000", nextGoalPct: 41, winsCount: 7, goalsDone: 3, goalsTotal: 10))
    }
    func getSnapshot(in context: Context, completion: @escaping (AlfredEntry) -> Void) {
        completion(placeholder(in: context))
    }
    func getTimeline(in context: Context, completion: @escaping (Timeline<AlfredEntry>) -> Void) {
        fetchSnapshot { snap in
            let entry = AlfredEntry(date: Date(), snap: snap ?? Snapshot())
            // refresh ~ every 30 min
            let next = Calendar.current.date(byAdding: .minute, value: 30, to: Date())!
            completion(Timeline(entries: [entry], policy: .after(next)))
        }
    }
    private func fetchSnapshot(_ done: @escaping (Snapshot?) -> Void) {
        guard let url = URL(string: SNAPSHOT_URL) else { done(nil); return }
        URLSession.shared.dataTask(with: url) { data, _, _ in
            guard let data = data, let snap = try? JSONDecoder().decode(Snapshot.self, from: data) else { done(nil); return }
            done(snap)
        }.resume()
    }
}

struct AlfredWidgetEntryView: View {
    var entry: Provider.Entry
    var body: some View {
        let s = entry.snap
        ZStack {
            LinearGradient(colors: [Color(red: 0.16, green: 0.10, blue: 0.24),
                                    Color(red: 0.10, green: 0.07, blue: 0.16)],
                           startPoint: .topLeading, endPoint: .bottomTrailing)
            VStack(alignment: .leading, spacing: 6) {
                HStack {
                    Text("🔥 \(s.streak)").font(.system(size: 22, weight: .bold))
                    Spacer()
                    Text("\(s.winsCount) wins").font(.system(size: 12)).opacity(0.7)
                }
                Spacer()
                Text(s.nextGoal).font(.system(size: 14, weight: .semibold)).lineLimit(1)
                ProgressView(value: Double(s.nextGoalPct) / 100.0)
                    .tint(Color(red: 0.72, green: 0.45, blue: 0.95))
                Text("\(s.goalsDone)/\(s.goalsTotal) goals done").font(.system(size: 11)).opacity(0.6)
            }
            .padding(14)
            .foregroundColor(.white)
        }
    }
}

@main
struct AlfredWidget: Widget {
    let kind = "AlfredWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: Provider()) { entry in
            if #available(iOS 17.0, *) {
                AlfredWidgetEntryView(entry: entry).containerBackground(.clear, for: .widget)
            } else {
                AlfredWidgetEntryView(entry: entry)
            }
        }
        .configurationDisplayName("Alfred")
        .description("Your streak, next goal, and progress.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
```

### B5. Put it on your home screen

Build/Run again, then long-press the home screen → **+** → search **Alfred** →
add the widget. It'll show placeholder data until the snapshot is published
(B2) and the `SNAPSHOT_URL` token is set.

---

## Where Claude helps next

- Wire the **snapshot publisher** into the app (once the `widget` bucket exists).
- Add a **Settings → Widget** panel in Alfred that shows your token + the exact
  `SNAPSHOT_URL` to paste into `AlfredWidget.swift`.
- Debug any Xcode signing / build errors with you.
- Later (optional): add a day/night **Lock Screen** widget, or move to a paid
  account for TestFlight (no more weekly re-signing).

Tell Claude when Phase A is running on your phone and we'll do Phase B together.
