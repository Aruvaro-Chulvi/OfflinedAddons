# 🔳 QR Generator

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

Make QR codes inside Offlined, offline, with no sign-up and no tracking. They are **static**: what you type goes
inside the code itself, so they never expire and depend on no server.

## What it does

- **11 kinds of QR code**: Text, Link, Wi‑Fi (the phone joins without typing the password), Contact, Email,
  Phone, SMS, WhatsApp, Location (`geo:`), Calendar event and SEPA payment.
  - **Wi‑Fi**: WPA/WPA2, WPA3 only (SAE), WPA2/WPA3 Enterprise (EAP method, identity; read only by ZXing-based
    Android scanners), WEP and open networks.
  - **Contact**: vCard or MeCard (fewer fields, smaller code). Can be filled in from Offlined Contacts, like the
    phone, SMS, WhatsApp and email types.
  - **Location** with an optional place name; **Event** with a time zone (times are written in UTC).
  - **SEPA payment** (GiroCode / EPC QR, EPC069-12 version 002): beneficiary, IBAN checked with its mod-97 check
    digits, optional BIC and amount, concept or RF reference. It is not a payment: it only fills in the transfer
    in the bank app. Always error correction M and no logo, as the standard requires.
- **Design**: 6 quick styles, dot and background colours, gradient (diagonal, vertical, horizontal or radial),
  transparent background, own colour for the corners, 5 dot shapes (square, rounded, dots, fine, diamonds) and 4
  corner shapes (square, rounded, circle, leaf).
- **Logo in the centre**: pick an image, its size, a background behind it and a circular crop. With a logo the
  maximum error correction (H) is always used so it still scans.
- **Caption** below («Scan me»), margin and error-correction level (L, M, Q, H).
- **Warnings**: low contrast, inverted colours, too much content and minimum print size.
- **Export**: PNG (256 to 2048 px) or SVG to *Offlined Exports*, copy the image to the clipboard, and **print** one
  large, a sheet of 12 labels or a sheet of 35 small ones (A4).
- **My QR codes**: each code saves itself as soon as it has content; search, duplicate, rename and delete.
- Light and dark theme like Offlined, and Offlined's 10 languages.

## How it works

The QR encoder is the addon's own (ISO/IEC 18004: numeric, alphanumeric and UTF-8 byte modes, versions 1–40,
levels L/M/Q/H, automatic mask choice), with no external libraries. It was checked by decoding hundreds of codes
with an independent reader.

## Where your data is kept

In the addon's own store (`Offlined Data/Addons/installed/qr-generator/data/storage.json`): the QR codes and
settings **of each Offlined user**. Updating the addon keeps them; uninstalling deletes them. Exported images go
to `Offlined Data/Exports`.

## Requirements and Offlined API

Offlined 3.0 or later. The addon uses:

- `/api/users/session` and `/api/users/<id>/avatar`: only to know which Offlined user is using it, their name and
  avatar.
- `POST /api/exports/save-file`: to save the PNG or SVG you ask for in *Offlined Exports*.
- `GET /api/contacts`: **personal data, read only**. Only when you press «Choose from my contacts», to list your
  Offlined contacts and copy the one you pick into the form (on opening, a single `?limit=1` request checks
  whether there are any; if the endpoint is missing or fails, the button does not appear). Nothing is changed
  and nothing leaves the computer; notes are never copied.

Nothing else, and nothing from the internet.

## Licence

MIT. Icons from [Lucide](https://lucide.dev) (ISC). "QR Code" is a registered trademark of DENSO WAVE INCORPORATED.
