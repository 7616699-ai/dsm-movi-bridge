# Testing DSM Movi Bridge 0.2.0

## Automated checks

Run `npm run check` and `npm test` from the repository root.
The Node.js tests exercise validation, the stream URL, dynamic registration,
mocked extension service-worker events and the adapter. They do not run a
real browser or perform live NAS requests.

## Confirmed results (2026-12-22)

- 12 automated tests passed.
- Brave on Ubuntu, with MoviPlayer 0.4.1: the original prototype remained
  installed but disabled; the unpacked 0.2.0 extension was enabled.
- The settings page opened and both trusted HTTPS NAS origins were added,
  with site access shown as granted.
- The user confirmed successful File Station playback on DS220+ and DS425+.
- The user confirmed that settings and playback survived a Brave restart.

The maintainer confirmed basic playback, not a separately recorded result for each
codec, control or permission-revocation case.

## Independent community test (2026-12-22)

- Reported environment: DS920+, DSM 7.4.1-90080 Update 2, Windows 11,
  Google Chrome, trusted HTTPS using the tester's own domain.
- File Station > Open with > Video Player: basic playback confirmed.
- An MKV that generated an audio error when DSM Movi Bridge was disabled
  played correctly with the bridge enabled.
- Exact Chrome and MoviPlayer versions, codecs and individual control tests
  were not reported.

The remaining checklist is for detailed acceptance testing.

## Manual acceptance

Record browser, OS, NAS model, DSM and MoviPlayer versions.

- [x] Leave the old 0.1.0 installation intact, but disable it.
- [ ] Load the new unpacked extension. No NAS is configured initially.
- [ ] Click extension icon; settings open. Add one trusted HTTPS NAS origin.
- [ ] Confirm the browser requests access to that hostname only.
- [ ] Reopen DSM, then play an H.264 MKV from File Station. Check video, sound,
      seeking, volume, full screen and subtitles (if present).
- [ ] Add a second NAS. Play an HEVC MKV and test the same controls.
- [x] Reload the browser; settings and playback still work on both NAS.
- [ ] Remove one NAS. A newly opened player tab on that origin does not get
      the bridge. The other NAS still works.
- [ ] Re-add the removed NAS. Playback resumes with the normal permission flow.
- [ ] Revoke site access in browser settings; reopen settings and confirm the
      access-required status. Grant access again and retest.
- [ ] Verify the bridge ignores ordinary DSM pages, unconfigured origins and
      an unconfigured port; use only servers you own or may test.
- [ ] Disable MoviPlayer, open a new player tab, verify the original DSM player
      remains available, and re-enable MoviPlayer.
- [ ] Rollback: disable 0.2.0 and re-enable 0.1.0 if necessary.

No browser compatibility or performance claim should be marked verified
before the corresponding live test passes.
