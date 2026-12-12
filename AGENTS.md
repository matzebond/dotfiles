# Dotfiles

Top-level folders are stow packages mirroring `$HOME`, except `browser/`, which is not stowed.

## Browser userscripts

`browser/userscripts/*.user.js` are the authoritative sources for Violentmonkey scripts.
Each has `@downloadURL`/`@updateURL` pointing at its raw GitHub URL on `master`.
Violentmonkey only updates when `@version` is higher: bump it on every change, then commit and push.
