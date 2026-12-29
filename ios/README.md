# Zénith on iPhone

iOS 16.4 or later. Same screens, cards and 3D as on Android, in a Swift shell. No paid Apple account needed.

> Trial version. It runs in Apple's simulator, where it caught real aircraft. Not yet tried on a real iPhone, and catching with the app in the background still has to be confirmed: please [open an issue](../../../issues) with what you see.

## Install, for free

1. Get `Zenith.ipa` from the [latest release](../../../releases/latest). If it is not there, open the [latest green iOS run](../../../actions/workflows/ios.yml?query=branch%3Amain+is%3Asuccess), download **Zenith-iPhone** under *Artifacts* and unzip it (GitHub asks you to sign in, a free account is enough).
2. On a computer (Windows or Mac), install [Sideloadly](https://sideloadly.io) or [AltStore](https://altstore.io) and plug in the iPhone.
3. Open `Zenith.ipa` with it. It signs the app with your own free Apple ID and installs it.
4. On the iPhone: Settings > General > VPN & Device Management > your Apple ID > Trust. Then Settings > Privacy & Security > Developer Mode.

With a free Apple ID, Apple makes the app expire after **7 days**. Refresh it before that with the same tool: your cards stay. Do not delete the app, or save a copy first (Settings > Backup copy).

## Catch aircraft with the app closed

Settings > App closed > Complete my collection, then allow the position **Always**. Leave Zénith in the background: if you swipe it up in the app switcher, iOS stops it. iOS may also put it to sleep by itself after some hours, or when memory runs low; it resumes when you move or open the app. The blue location sign on the status bar means it is watching. Expect a noticeable battery cost.

## Coming from Android

Settings > Backup copy makes a file on one phone and restores it on the other, both ways.

## Build it yourself

On a Mac with Xcode and Node:

```bash
bash ios/build.sh                # Zenith.ipa, unsigned
bash ios/build.sh simulator && bash ios/walkthrough.sh    # simulator walk-through: screenshots and log in ios/walkthrough
```

No Mac: fork the repository, enable Actions, run the **iOS** workflow. For AI assistants: see [AGENTS.md](../AGENTS.md#ios).
