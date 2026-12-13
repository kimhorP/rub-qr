# rub-qr

A browser-only QR encoder and decoder: turn any QR image into its payload text, and any text into a QR image. Nothing is uploaded.

**Status:** v1 implementation. Live at https://kimhorp.github.io/rub-qr/

## The problem

Two everyday needs are badly served by existing tools:

1. Getting the raw text out of a QR code. Phone cameras open the link but do not show the payload, and bank apps that display KHQR codes show only a picture. If another app needs the payload text (for example, a watch app that stores the code), there is no simple way to copy it.
2. Making a QR code. Most generators are ad-filled sites that upload the content to a server, or require an app install.

Both directions of the same conversion, text to image and image to text, can run locally in a browser tab.

## How it works

1. The user opens the page. It is a static site, and it makes no network requests after loading.
2. **Decode:** the user drops a screenshot, chooses a photo, pastes from the clipboard, or opens the camera. jsQR decodes the image on the device. The payload appears as selectable text with a Copy button.
3. **Encode:** the user pastes text and sees the QR update live. They pick an error correction level, then download a PNG or an SVG.
4. If the decoded payload is an http or https link, the page offers an Open link button. Any other payload stays as plain text.

## Scope

In:

- Decode any QR from an image file, the clipboard, or the camera, including KHQR payloads.
- Encode any text into a QR, including Khmer text and emoji as UTF-8.
- Copy the decoded text, send it straight to the encoder, download the QR as PNG or SVG.
- Light and dark themes that follow the system preference.

Out:

- Uploads, accounts, server-side processing, analytics, and cookies.
- Logo or image embedding in the generated QR.
- KHQR-specific validation such as the CRC check and payee fields.
- History or saved codes.

## Stack

- One static page: HTML, CSS, and plain JavaScript, with no build step.
- jsQR (Apache-2.0) for decoding and qrcode-generator (MIT) for encoding, both vendored under `vendor/`.
- Self-hosted Space Grotesk, JetBrains Mono, and Noto Sans Khmer under `fonts/`.
- GitHub Pages, deployed from `main`. The site is at https://kimhorp.github.io/rub-qr/.
