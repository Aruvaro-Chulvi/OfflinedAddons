# 📺 Share on the local network

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

Watch what you have in Offlined — videos, music, photos and books — on the TV, phone, tablet or console at home,
with the free [Jellyfin](https://jellyfin.org) app or just a web browser. Only devices on your own Wi‑Fi or cable
network can see it.

## What it does

- **Downloads and installs Jellyfin** for you when you ask (about 209 MB to download, about 430 MB installed), sets it
  up and turns it on or off. It is not part of Offlined's installer.
- **One user for the whole house** («Home»), view only, with a **4-digit PIN** created for you (shown in the panel,
  you can change or remove it). There is no sync of Offlined profiles. If «Home» gets locked after many wrong PINs,
  *Advanced → Repair* turns it back on.
- **Only on your trusted networks**: when you turn it on in a network, Offlined remembers it. If the computer starts
  or moves to another network (a hotel, the office), it stops sharing by itself and starts again back home. The list
  is in *Advanced*.
- **Windows Firewall**: when installing (and with *Set up Windows* if needed) Windows asks for permission once to let
  Jellyfin through on private networks only, and the trusted network you are on is set to private. Uninstalling
  removes those rules.
- **Tested Jellyfin version**: it installs the version we tested (not «the latest») and checks its SHA-256 before
  using it. *Advanced → Check for updates* updates it when a newer tested version is out, keeping folders, PIN and
  settings; if the new version doesn't start, it goes back to the previous one.
- **Choose the folders** the other devices see: Video, Music, Pictures and Books from Offlined's Media (only Video and Music by default). The Safe,
  *Other files*, Exports and your chats are never shared.
- **Connect a device**: the address of this computer, a QR code for phones, and steps for Smart TVs, Android TV /
  Fire TV / Roku, phones, Xbox and browsers.
- **Advanced**: your own Movies and TV-shows folders; covers and information from the internet (off by default,
  shown only in Jellyfin's apps, never inside Offlined, and refused in Offlined's full offline mode).
- Privacy notes, frequent problems, light and dark theme, and Offlined's 10 languages.

## How it works

The panel is the addon. Jellyfin itself is a separate program (GPL-2.0) that **Offlined** downloads, starts and stops
through its `/api/lanshare/*` service, because an addon cannot carry server code. Jellyfin lives in
`Offlined Data/Jellyfin`, never inside the addon, and closes when Offlined closes. If it was on, it comes back on the
next time Offlined opens.

**Uninstalling or turning off the addon** turns Jellyfin off and keeps everything as it was (program, settings,
folders). Install or turn on the addon again and Jellyfin is back exactly as before, already on if it was on. To
remove Jellyfin itself, use *Advanced → Uninstall* inside the addon first.

Parental control blocks downloading, turning on or off, changing folders and uninstalling.

## Requirements and Offlined API

Offlined 4.0 or later, on Windows. The addon uses:

- `/api/lanshare/*`: Offlined's Jellyfin service (status, install, start/stop, folders, scan, advanced options).
- `/api/parental/status`: only to warn before an action that parental control blocks.
- `/api/open_url`: to open Jellyfin, or a link to jellyfin.org / its source code, in the system browser (links to the
  internet ask first).
