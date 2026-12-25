# Mobile Keyboard Toolbar for Logseq

Adds a row of editing buttons above the iPhone or Android keyboard in the **Logseq web app**, like the ones in the native iPhone app.

<img src="screenshot.png" width="300" alt="Logseq on an iPhone, with a row of editing buttons above the keyboard">

## Is this for you?

| | |
|---|---|
| **Logseq version** | The DB version, at [app.logseq.com](https://app.logseq.com). It has not been tested with file-based (Markdown) graphs. |
| **Where it runs** | The web app, in Safari (iPhone) or Chrome (Android), or added to your Home Screen. You don't need it in the native iPhone app, which has its own toolbar. |
| **Tested on** | iPhone with iOS 26. Android 16 with Chrome and the Gboard keyboard, on an emulator. Other Android keyboards and iPad are untested. |

This is an unofficial community plugin. It is not made by the Logseq team.

## Install on an iPhone

1. Open [app.logseq.com](https://app.logseq.com) in Safari. Tap **Share**, then **Add to Home Screen**.
2. Open Logseq **from the new Home Screen icon**, and do the remaining steps there. The Home Screen app and Safari keep separate storage, so plugins and local notes do not carry over between them.
3. In Logseq's settings, turn on **Developer mode**.
4. Open **Plugins**, tap the **⋮** menu, and choose **Load plugin from web url**. If ⋮ is cut off at the right edge, try turning the phone sideways.
5. Clear the address already in the box, paste this one, and tap **Install**:

   ```
   https://puzzleheaded555.github.io/logseq-mobile-toolbar/
   ```

6. Tap a line in your notes. The buttons appear above the keyboard.

To use it in Safari without the Home Screen icon, follow steps 3 to 6 in Safari.

## Install on Android

1. Open [app.logseq.com](https://app.logseq.com) in Chrome.
2. Follow steps 3 to 6 of the iPhone instructions above.
3. For an icon on your Home screen, open Chrome's **⋮** menu and tap **Add to Home screen**.

## The buttons

| Button | What it does |
|---|---|
| ← → | Outdent or indent the line |
| ☑ | Cycle the line through its TODO states |
| `#` | Type `#` and open the tag list |
| `[[ ]]` | Add a page link and open page search. If text is selected, turn it into a link. |
| `/` | Type `/` and open the command menu |
| Camera | Add a photo or file from your library, camera or Files |
| ↶ ↷ | Undo or redo |

`#`, `[[ ]]` and `/` add a space first when the cursor is right after a word, because Logseq only opens its tag and command menus at the start of a word.

To hide the keyboard, tap the ✓ that iOS shows just above it, or use Android's Back button or gesture.

## Updating

Close Logseq fully and open it again. A new version can take about 10 minutes to reach your phone.

## Good to know

- **Back up your notes.** Notes stored only in the browser can be cleared by your phone when space runs low. Sync them, or export a copy regularly.
- **A letter can occasionally go missing** if you type at the exact moment a line is moving after an indent or outdent. The phone drops that key press before the page sees it. A short pause avoids it.
- **There is no audio recording button.** It depends on the native app.
- **A Logseq update could break the toolbar**, because it uses some of Logseq's internal functions.

## Troubleshooting

- **No buttons:** make sure you are editing a line, and that you installed the plugin in the same place you are using it (Home Screen app or Safari). Then close Logseq fully and reopen it.
- **Install fails:** check that the box contains only the address above, starting with `https://`.
- **Something else:** [open an issue](https://github.com/PuzzleHeaded555/logseq-mobile-toolbar/issues) with your phone model, its iOS or Android version, your keyboard app if you use Android, and what you tapped.

## Privacy

The toolbar does not collect or send your notes. Its files load from GitHub Pages, and Logseq's plugin library loads from the jsDelivr CDN. Like any plugin of this kind, it runs inside the Logseq page, so it could technically read what is there. The code is short and has no build step: see [toolbar.js](toolbar.js).

## Development

- `package.json`: the plugin's details
- `index.html`: the plugin's entry point, which loads `toolbar.js` into the Logseq page
- `toolbar.js`: the toolbar itself. Buttons are listed in `BUTTONS` near the top.

To try changes, serve the folder with any web server that sends an `Access-Control-Allow-Origin` header, then load its address with **Load plugin from web url**.

To publish a release, update `version` in `package.json`, then push a matching tag such as `v0.4.0`. GitHub packages it automatically.

## License

[MIT](LICENSE)
