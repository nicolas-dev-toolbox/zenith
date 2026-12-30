# Contributing

Everyone is welcome, with or without code. Questions and ideas go to the [discussions](https://github.com/nicolas-dev-toolbox/zenith/discussions).

## Without code

| You can | How |
|---|---|
| Report something that does not work | In the app: Settings, Report a problem. It fills in the version and the phone. Or [open an issue](https://github.com/nicolas-dev-toolbox/zenith/issues/new/choose) |
| Report a wrong picture or 3D model | The same place. A photo or a link that shows the right one helps a lot |
| Fix a translation | Edit the file of your language in [`android/languages`](android/languages): English on the left, your language on the right |
| Add a language | Copy `android/languages/es.json` under the code of your language and translate the right-hand side. A half-finished file is a fine start: open the pull request, we finish it together |
| Offer a 3D model or a livery | Say which one and where it comes from. Its licence must allow sharing ([MODELS.md](MODELS.md)) |

## With code

You need Linux (or WSL), no Android Studio. The list of packages is in the [README](README.md#build).

```bash
cd android
bash build.sh     # makes zenith.apk
bash check.sh     # must be green, about one minute
```

- `AGENTS.md` holds the map of the code and its rules. It is written for AI assistants and just as useful to people.
- Good first changes: issues marked [good first issue](https://github.com/nicolas-dev-toolbox/zenith/labels/good%20first%20issue), a text, a translation, an aircraft fact in `glossary.js`.
- For anything bigger than a fix, open an issue first, so that nobody works for nothing.
- One subject per pull request. Interface change: add a screenshot. New text: add it to `languages/`, or say that you need help with it.
- To have an AI agent add models regularly, start from [resources/scheduled-task.txt](resources/scheduled-task.txt).

Pull requests are read by the owner, who merges them and publishes the releases.

## Never in a commit

A key, a token, a signing file, a real position, a list of real passages.

By contributing you agree that your code is released under GPL-2.0-or-later, and that you have the right to share any file you add.
