# Roadmap

## 0.2.0 - configurable File Station playback

- [x] Multiple trusted HTTPS NAS origins; no personal addresses in source.
- [x] Runtime host permissions and full-origin launch checks.
- [x] Automated tests.
- [x] Basic playback from DS220+ and DS425+ in Brave on Ubuntu.
- [x] Settings and playback persistence after browser restart.
- [x] Independent basic playback test on DS920+ (reported environment:
      DSM 7.4.1-90080 Update 2, Windows 11, Chrome, trusted HTTPS).
- [ ] Additional browser, codec, subtitle and permission-lifecycle tests.

## Future research - shared-link playback for guests

Community-requested feature: let a NAS owner share a video with a guest
using a Synology sharing link, without requiring the guest to install a
browser extension or sign in as the NAS owner.

This is a separate use case, not an existing 0.2.0 capability. Investigate:

- Whether the supported Synology sharing workflow permits range requests,
  seeking and authenticated or guest-authorized streaming.
- A minimal browser-based player and its browser, OS and codec limitations.
  Consider standards-based playback or authorized remux/transcoding only
  if needed; universal codec/browser support cannot be guaranteed.
- A deployment option, if required, that preserves the NAS owner's access
  control, link expiry, any link password and revocation semantics, without
  exposing DSM credentials or weakening TLS/browser security.
- Privacy, resource usage, licensing of any player dependencies, and
  cross-browser tests (Chromium, Firefox, Safari).

No server changes, public exposure of DSM, or guest access changes are
required for 0.2.0. Scope, architecture and release version for this future
feature remain to be decided after feasibility testing.
