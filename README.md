<div align="center">
  <img src="favicon.svg" alt="RubQR logo" width="112">
  <h1>RubQR</h1>
  <p><strong>Read any QR. Write any QR.</strong></p>
  <p>A browser-only QR scanner and generator. Read the payload out of any code, create text or Wi-Fi codes, and keep everything in the tab.</p>
  <p>
    <img src="https://img.shields.io/badge/nothing%20uploaded-1c6b47?style=flat-square" alt="Nothing uploaded">
    <img src="https://img.shields.io/badge/browser--only-171a16?style=flat-square" alt="Browser only">
    <img src="https://img.shields.io/badge/status-v1.1-8A8A8A?style=flat-square" alt="Status: v1.1">
    <img src="https://img.shields.io/badge/deploy-GitHub%20Pages-1c6b47?style=flat-square" alt="Deployed on GitHub Pages">
  </p>
  <p>
    <a href="#why">Why</a> ·
    <a href="#features">Features</a> ·
    <a href="#how-it-works">How it works</a> ·
    <a href="#scope">Scope</a> ·
    <a href="#quick-start">Quick start</a> ·
    <a href="#stack">Stack</a>
  </p>
  <p><a href="https://kimhorp.github.io/rub-qr/">kimhorp.github.io/rub-qr</a></p>
</div>

---

## Why

Phone cameras open a link but never show the payload, and bank apps that display KHQR codes show only a picture. If another app needs the raw text, there is no simple way to copy it. Creating a code is worse: most generators are ad-filled sites that upload the content to a server or ask for an app install. Joining a guest Wi-Fi network is the same story, since the password gets typed from a sticker.

Both directions can run locally in a browser tab. RubQR reads the payload from an image, makes a code from text or Wi-Fi details, and never sends anything anywhere.

## Features

- **Scan from a file, clipboard, or camera.** Drop a screenshot, paste from the clipboard, choose a photo, or point the camera. jsQR reads the image on the device.
- **Raw payload, not just the link.** Copy the exact text inside a code, including KHQR payloads. If it is a link, an Open link button appears.
- **Create from any text.** Khmer and emoji are stored as UTF-8. Pick error correction L, M, Q, or H, and watch the code update as you type.
- **Wi-Fi codes.** Enter the network name and, if the network has one, the password. Leave the password blank for an open network. Most phone cameras offer to join the network from the code.
- **Round trip.** Send a scanned payload straight to Create QR. A scanned Wi-Fi code refills the network name and password fields.
- **Downloads.** PNG at 512, 1024, or 2048 px, or an SVG.
- **Privacy by construction.** No uploads, accounts, analytics, cookies, or stored history. The theme choice is the only setting saved, and it stays in this browser.
- **Light and dark themes**, with a sun and moon toggle that remembers your choice.

## How it works

1. Open the page. It is a static site and makes no network requests after loading.
2. **Scan:** drop, paste, or choose an image, or open the camera. jsQR reads the code on the device and the payload appears as selectable text.
3. **Create:** type text, or fill in a Wi-Fi network name and password. The QR updates live as you type.
4. Pick an error correction level and download the code as PNG or SVG.
5. A scanned payload can be copied, opened if it is a link, or moved into Create QR for editing.

```mermaid
flowchart LR
  A[QR image] --> B[jsQR in the tab]
  B --> C[Payload text]
  C --> D[Copy or open link]
  C --> E[Edit in Create QR]
  E --> F[qrcode-generator]
  F --> G[PNG or SVG]
  H[Text or Wi-Fi form] --> F
```

## Scope

| In | Out |
|---|---|
| Scan QR from an image file, the clipboard, or the camera | Uploads, accounts, server-side processing, analytics, and cookies |
| Read KHQR and Wi-Fi payloads and show the raw text | KHQR validation such as the CRC check and payee fields |
| Create a QR from any text, including Khmer and emoji as UTF-8 | Logo or image embedding in the generated QR |
| Create Wi-Fi codes for WPA networks or open networks | WEP and hidden-network options in the Wi-Fi form |
| Copy, open links, send to Create QR, download PNG or SVG | History, saved codes, or syncing |
| Light and dark themes | Reading or joining Wi-Fi networks for you |

## Quick start

No build step. Clone the repo and serve the folder:

```bash
git clone https://github.com/kimhorP/rub-qr.git
cd rub-qr
python3 -m http.server 8000
```

Open http://localhost:8000. The live site is at https://kimhorp.github.io/rub-qr/, deployed from `main` on GitHub Pages. Use localhost or the live site for camera scanning, since browsers require a secure context for camera access.

## Stack

- One static page: HTML, CSS, and plain JavaScript, with no build step.
- [jsQR](https://github.com/cozmo/jsQR) (Apache-2.0) for scanning and [qrcode-generator](https://github.com/kazuhikoarase/qrcode-generator) (MIT) for making codes, both vendored under `vendor/`.
- Self-hosted Space Grotesk, JetBrains Mono, and Noto Sans Khmer under `fonts/`.
- GitHub Pages, deployed from `main`.

## Project structure

```text
index.html    page structure and copy
styles.css    layout, themes, and components
app.js        scanning, code creation, Wi-Fi payloads, downloads
favicon.svg   logo and favicon
vendor/       jsQR and qrcode-generator
fonts/        Space Grotesk, JetBrains Mono, Noto Sans Khmer
```

## Limits

- The scanned payload is shown as-is. KHQR is not validated or CRC-checked.
- Wi-Fi codes use WPA when a password is entered and open when it is blank. WEP and hidden networks are not offered in the form.
- A scanned Wi-Fi code carries the network name and password back into the form. Other fields, such as the hidden flag, are dropped.
- Camera scanning needs a secure context: localhost, or the live https site.

## Status

v1.1 implementation. Scanning, text codes, Wi-Fi codes, and PNG and SVG downloads are built. The next step is to test camera scanning and Wi-Fi joining on real phones, then use the live page in the [zepp-khqr](https://github.com/kimhorP/zepp-khqr) add flow.

## Related

- [zepp-khqr](https://github.com/kimhorP/zepp-khqr): a KHQR gallery for Amazfit watches that uses this page to get payload text from a screenshot.

Built with plain HTML, CSS, and JavaScript.
