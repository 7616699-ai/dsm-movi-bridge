# DSM Movi Bridge 0.2.0

A small, free, open-source browser extension that lets you play videos directly
from Synology DSM File Station using the separately installed MoviPlayer
extension. Right-click a video, choose **Open with > Video Player**, and the
existing DSM player tab becomes a MoviPlayer tab.

No copying links, full-file pre-download, separate desktop player, media-server
deployment, or changes to DSM are needed. The player streams bytes from the
File Station API using the existing authenticated DSM browser session.

## Requirements

- Synology DSM with File Station and its built-in Video Player menu.
- Brave or another Chromium-based desktop browser supporting Manifest V3
  (Chromium 106+). Basic playback has been verified in Brave and Google Chrome.
- A **trusted HTTPS** DSM connection, with a valid certificate. Do not disable
  certificate checks or browser security.
- [MoviPlayer](https://chromewebstore.google.com/detail/movi-player/ckleeigcopjnpehkjokijokjegknfgej),
  installed separately. The bridge was developed against MoviPlayer 0.4.1.

The original bridge (0.1.0) was tested on DS220+ and DS425+, DSM 7.4.1,
Brave on Ubuntu, with H.264 and HEVC. On December 22, 2026, the original user
confirmed that 0.2.0 plays videos from both NAS devices and that both configured
addresses and playback survive a Brave restart. All 12 automated tests pass.

## Confirmed compatibility

| NAS | DSM | Operating system | Browser | Basic playback |
| --- | --- | --- | --- | --- |
| DS220+ | 7.4.1 | Ubuntu | Brave | Confirmed by maintainer |
| DS425+ | 7.4.1 | Ubuntu | Brave | Confirmed by maintainer |
| DS920+ | 7.4.1-90080 Update 2 | Windows 11 | Chrome | Confirmed by independent community tester |

On December 22, 2026, an independent tester reported successful playback on
DS920+ via **File Station > Open with > Video Player**. An MKV file that
produced an audio error with the bridge disabled played correctly with it
enabled.

These results confirm basic playback in the reported environments, not
every codec, player control, browser or permission-revocation scenario.
Other NAS models remain unverified. See [TESTING.md](TESTING.md).

## Install

1. Install MoviPlayer from its official store listing.
2. Download this repository using **Code > Download ZIP**, then extract it into
   a permanent local folder. Select its `extension/` directory in step 4.
   If using a separate installation ZIP, select the folder containing its
   `manifest.json` instead.
3. Open `brave://extensions` (or `chrome://extensions`).
4. Enable Developer mode, click **Load unpacked**, and select the folder
   containing `manifest.json`.
5. Click DSM Movi Bridge in the browser's extension menu to open its settings.
6. Add your full DSM HTTPS origin, for example `https://nas.example.com:5001`.
   Accept the browser's permission request for that hostname.
7. Repeat step 6 for each NAS and open or reload DSM using that same HTTPS origin.

If upgrading from the personal 0.1.0 prototype, disable it before testing this
version. Do not run both bridges at once. You can disable 0.2.0 and re-enable
0.1.0 to roll back.

## Usage

In File Station, right-click a video and choose **Play** or **Open with >
Video Player** (labels differ by DSM language). The bridge takes over the DSM
player page; MoviPlayer provides its own playback, seek, volume, audio and
subtitle controls where supported. If autoplay is blocked, click Play once.

To remove a NAS, open the bridge's settings and click **Remove**. The bridge
also attempts to revoke the corresponding hostname grant when no other
configured origin uses it. Close any already opened player tabs yourself.

## How it works

1. A small content script detects the normal DSM Video Player launch URL.
2. The extension service worker checks the exact configured HTTPS origin,
   the browser's current host permission, and the selected File Station path.
3. A document-targeted adapter loads MoviPlayer's locally installed web
   component and gives it a same-origin File Station download API URL.
4. MoviPlayer handles decoding and playback. File Station supports byte ranges
   in the environment tested with 0.1.0.

The bridge is not a decoder or a transcoding service. Unsupported browser
codecs, audio or subtitles depend on MoviPlayer, browser features, OS drivers,
hardware and the media file. HEVC hardware decoding may require suitable
drivers. Software decoding can be slower. No format is guaranteed.

## Privacy and permissions

- The only data persisted by the bridge is a list of configured NAS origins
  in browser-local extension storage.
- The extension declares optional HTTPS host access and requests it only
  for individual user-selected hostnames. Browser match patterns can cover
  multiple ports on a hostname; the worker and adapter independently check
  the exact configured origin, including port.
- The bridge does not read or copy session cookies, tokens or passwords,
  upload content, log file paths, or use a remote CDN or telemetry service.
  Normal DSM authentication and access controls remain in effect.
- The bridge uses MoviPlayer's installed resources; this repository does not
  redistribute its code or binaries. MoviPlayer has its own permissions and
  privacy behavior.
- Only trusted DSM servers should be configured.

## Troubleshooting

- **Nothing changes:** check that the bridge and MoviPlayer are enabled, the
  exact HTTPS origin is configured, and site access is granted. Reopen the
  File Station player tab.
- **DSM error remains:** MoviPlayer may be unavailable or its internal
  resources may have changed. The bridge leaves the original player in place
  on initialization failure. Check the browser console for the bridge's
  initialization message; do not share full DSM URLs that contain tokens.
- **No sound or slow video:** try another file and compare with MoviPlayer's
  normal playback. Check the browser's hardware acceleration and trusted HTTPS.
- **Unsupported NAS:** report the NAS model, DSM version, OS, browser version,
  MoviPlayer version, codec and a sanitized description of the result. Do not
  post your hostnames, login credentials, full DSM URLs or media file contents.

## Development

Requires Node.js 18+ for automated checks. No npm packages are needed.

```sh
npm run check
npm test
```

See [TESTING.md](TESTING.md) for the browser acceptance checklist.

## Roadmap

The current version is intended for authenticated File Station playback.
A separate future investigation will explore guest playback from Synology
shared links without requiring the viewer to install an extension. This
feature is not implemented. See [ROADMAP.md](ROADMAP.md).

## License

The original bridge code is available under the [MIT License](LICENSE).
This is an unofficial community project, independent of Synology and
MoviPlayer. Synology and MoviPlayer names identify the compatible products.
