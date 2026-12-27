# A Happy Beginning

A small, responsive New Year letter built with HTML, CSS, JavaScript and an original instrumental soundtrack. No external services, analytics, web fonts, cookies or data collection are used.

The story is encrypted in `story.js` with AES-256-GCM. The 256-bit decryption key is delivered separately in the URL fragment and never goes into this repository. The public address alone displays a private-letter notice. Anyone possessing the complete link can decrypt the story; share it only with its intended recipient.

## Deploying
Enable GitHub Pages for the main branch, root directory, in Settings → Pages. The website requires HTTPS (or localhost) for Web Crypto.
New Year countdown enabled.
