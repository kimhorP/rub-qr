# RubQR

A browser-only QR scanner and generator: turn any QR image into its payload text, and any text into a QR image. It also makes Wi-Fi codes that phones join with one tap. Nothing is uploaded.

**Status:** v1.1 implementation. Live at https://kimhorp.github.io/rub-qr/

## The problem

Two everyday needs are badly served by existing tools:

1. Getting the raw text out of a QR code. Phone cameras open the link but do not show the payload, and bank apps that display KHQR codes show only a picture. If another app needs the payload text (for example, a watch app that stores the code), there is no simple way to copy it.
2. Making a QR code. Most generators are ad-filled sites that upload the content to a server, or require an app install.

Both directions of the same conversion, text to image and image to text, can run locally in a browser tab.

## How it works

1. The user opens the page. It is a static site, and it makes no network requests after loading.
2. **Scan:** the user drops a screenshot, chooses a photo, pastes from the clipboard, or opens the camera. jsQR reads the image on the device. The payload appears as selectable text with a Copy button.
3. **Create:** the user pastes text or fills in Wi-Fi details (network name, password, security type, hidden network) and sees the QR update live. They pick an error correction level, then download a PNG or an SVG.
4. If the scanned payload is a Wi-Fi code, the page labels it with the network name and security type, and the Edit in Create QR button fills the Wi-Fi form with those details.
5. If the scanned payload is an http or https link, the page offers an Open link button. Any other payload stays as plain text.

## Scope

In:

- Scan any QR from an image file, the clipboard, or the camera, including KHQR payloads and Wi-Fi codes.
- Create a QR from any text, including Khmer text and emoji as UTF-8.
- Create Wi-Fi codes in the standard `WIFI:` format: WPA/WPA2/WPA3, WEP, open networks, and hidden networks.
- Copy the scanned text, send it straight to Create QR, download the QR as PNG or SVG.
- Light and dark themes that follow the system preference.

Out:

- Uploads, accounts, server-side processing, analytics, and cookies.
- Logo or image embedding in the generated QR.
- KHQR-specific validation such as the CRC check and payee fields.
- History or saved codes.

## Stack

- One static page: HTML, CSS, and plain JavaScript, with no build step.
- jsQR (Apache-2.0) for scanning and qrcode-generator (MIT) for making codes, both vendored under `vendor/`.
- Self-hosted Space Grotesk, JetBrains Mono, and Noto Sans Khmer under `fonts/`.
- GitHub Pages, deployed from `main`. The site is at https://kimhorp.github.io/rub-qr/.
