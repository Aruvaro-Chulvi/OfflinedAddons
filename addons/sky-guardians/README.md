# ✈️ Arcade Flow Sky Defender

*[Leer en español](README.es.md)* · **Official Offlined addon** · MIT

An arcade air-combat survival game: a giant communication tower and enemy aircraft that never stop coming for it.
Shoot them down, repair the tower and hold on: your record is **how long the tower stays standing**. You play in the
**Flow City**, the game's own cartoon-style big city that needs no downloads, and **everyone plays the same game**: same city,
same ship, same difficulty and the same attack, minute by minute. Fully offline, built on Offlined's **3D Map Flight** engine.

## How to play

1. Press **Play** and you are flying: there is nothing to choose. Your record is shown under the button.
2. Defend the tower. Its health goes from 100 % to 0 %, and you can see the damage on the tower itself.
   - Some enemies drop **repair kits**, which land in the streets under a green column of light: pick one up and fly through
     the green ring next to the tower (+15 %). The tower does not heal by itself: kits are what makes a game last.
     The first time it drops below 60 % and 30 %, one is guaranteed.
   - **Power-ups** float in the streets under their own column of light: rapid fire, unlimited weapon 2, ship repaired,
     tower protected (12 s without damage).
   - **Four anti-aircraft turrets** on the tower's plaza help you while the tower is above 30 %.
   - Shooting down an enemy that had almost reached the tower is a **Saved!**; damage to the tower or to
     your ship lowers the streak one step.
   - **Streak:** every kill raises it (up to ×8) and the higher it is, the more repair kits drop. Wait too long between
     kills and it is lost. Kills while flying **low** (under 140 m above the ground) raise it twice as much.
3. Every 4 minutes comes a **boss**, a strategic bomber: only its engines really hurt it. With two engines left it
   gets furious; with one, it flies off, dives into an avenue and comes at the tower at street
   level: chase it between the buildings.
4. **Every 2 minutes you choose an upgrade** out of three, for that game only: more damage or fire rate, a bigger load
   for weapon 2, armour, shield, better turrets, better kits, a repair crew, a magnet, more flares or longer
   power-ups. You choose in mid-flight (1-2-3 or the D-pad) while the attack goes on.
5. From minute 3 enemy fighters (and the furious boss) fire **missiles at you**: a beep warns you. Drop **flares**
   (F, or B on the controller; they recharge one by one) and turn hard, and the missile almost always goes after
   them.

The attack never stops: it swells and eases, and the pace rises every minute. Every minute the sides they come from also
change (announced a few seconds ahead with text, orange arrows and the radar) and, often, the theme: tower
strike, fighters, drone swarm, bombers, helicopters or low-level run.

**Training** (about 3 minutes) teaches flying, drifting, using the turbo, shooting, chaining a streak, locking targets, dropping flares,
repairing the tower and picking upgrades, with whatever keys or buttons you have assigned.

When the game ends you can **watch a replay of the last 30 seconds** with film cameras (behind your ship, fly-bys,
from the foot of the tower and, if it falls, the tower coming down), at ×½, ×1 or ×2.

## Flying between the buildings

- **Cover:** buildings stop bullets and missiles, and enemies that lose sight of you stop following. Scraping a wall does
  damage; hitting one head-on brings you down.
- **Enemies come down too:** drones, cruise missiles and strike ships come along the avenues, helicopters peek out from
  behind buildings and fighters chase you through the streets. If one crashes while chasing you, it counts as a kill and
  fills your turbo.
- **It is dangerous up high:** above the rooftops they lock on to you and, after 9 seconds, fire a missile. You can climb
  for the bombers and the boss, but not stay there.
- **Turbo:** it charges when you fly close to walls, under bridges and while drifting, and is used when you accelerate.
- **Drift:** brake and turn at the same time to get round a corner.

## Family game

Up to **4 pilots**, each using their own phone as the controller, with the computer screen (or the TV connected to it)
split into one view per pilot. Nobody has to install anything on their phone.

1. Press **Family game**, scan the QR code with the phone's camera and type your name or pick your profile.
2. When everyone is in, **Take off!** The phone controller is always landscape: on the left, a stick that
   appears where you rest your thumb; on the right, fire, rockets, turbo, brake, flares and target. Perks are chosen there too, each pilot their own.

You all defend **the same tower**, with the same health as when playing alone, and enemies grow with the number of pilots:
each one faces as many as in a solo game. The time goes to its own table, **Multiplayer records**, with the names of the
team; it does not count for ranks, achievements or the individual ranking. You can also play with a single phone, but
without a record. When the game ends, anyone can press "Play again" on their phone.

You take off in formation along the main avenue. On the phone, the ring around the turbo button shows how much is left, and
it warns you and vibrates when you are being locked on to. At the end you see who shot down the most, who made the most
enemies crash, who flew under the most bridges and who saved the tower most often.

Phones must be on the same Wi-Fi network as the computer. The room only exists while it is open.

**The TV without cables:** open the address shown in the room (for example `192.168.1.20:17890/tele`) in the TV's browser
and type the code. The game moves to the TV and the computer steps aside; "Bring it here" takes it back, and the phones
stay in the room. Switching screens in the middle of a game starts a new one. The TV's browser draws the game, so it
needs to handle 3D graphics (WebGL 2): if it runs slowly, connect the computer with an HDMI cable.

## Flow City

The game's own battlefield: a big city you fly through, not over, drawn like Offlined Karts: ink outlines and bright
colours. Brick, stone and glass façades, rooftops with water tanks, gardens, pools and washing lines, avenues with trees,
terraces and cars, and fields and mountains all around. No map is needed and it runs smoothly on modest graphics.

- **The city:** over 10 km across, with wide avenues, skyscrapers up to 460 m, bridges, arches and tunnels you can fly
  through, parks, a canal, an elevated train, a stadium and a Ferris wheel. The tower is 600 m tall.
- **Five districts,** each with its own façades and colours. As the tower suffers, the districts lose their lights. Red belongs to the enemies only.
- **The same city for everyone,** so records can be compared.
- **Flow runs:** six golden rings in a row along the avenues, against the clock. Finishing one gives the tower 10 % back and
  fills your turbo and flares. In a family game anyone can fly through the next ring.
- **Flow gates:** low striped rings over the main avenues. Flying through one gives a 3 s boost, and raises your
  streak. They reappear somewhere else shortly after.

## Weather and night

The game starts in full daylight. The sun sets around minute 4 and from minute 7 it is night, with the windows lit: always at the same time. The weather changes by itself (clear, rain and storm), **at the same
minutes in every game**, and the next change is announced a few seconds ahead.

In a storm enemies miss more and their missiles turn worse, but your radar cuts out now and then. At night four
**searchlights** sweep the sky and follow the enemies that come close.

## Your ship

Everyone flies the same **combat ship**: very agile, with two wing machine guns and rocket salvos that do area damage.
Aim assist is also the same for everyone.

The ship is our own design, and so are the enemies (a fictional faction in violet grey and red). Six liveries
unlock as you rank up, from Cadet to Guardian; they only change how it looks. **My ship** shows the liveries, the
ship's specs and its weapons.

## Controls

Arcade controls for **controller** and **keyboard and mouse**, both remappable in Controls:

| | Keyboard and mouse | Controller |
|---|---|---|
| Fly | Mouse (click the screen to aim with it) or arrows / A D | Left stick |
| Weapon 1 · Weapon 2 | Space or left click · V or right click | RT · LT |
| Target (hold: camera on it) | Tab or E | Y |
| Flares | F | B |
| Speed up · Slow down | W or Shift · S or Ctrl | RB · LB |
| Camera · Pause | C · Esc | D-pad up · Start |

The game opens in full screen, without Offlined's header and footer. **Exit**, at the end of the menu, leaves full
screen and brings them back; press the same button to return to full screen.

Menus, pause and results also work with the controller (D-pad or left stick to move, A to choose, B to go back,
Start to resume) or the keyboard (arrows or Tab, Enter or Space, Esc; R plays again on the results screen). On
option selectors, ← → change the choice.

The game pauses by itself when the window loses focus, when Offlined is minimised or when the controller is
disconnected. Leaving the addon in the middle of a game asks first: an unfinished game does not count.

## Progress

Ranks (Cadet, Pilot, Lieutenant, Captain, Ace, Guardian) by your best time, 30 achievements, your history and a single
**family ranking** with the best time of every Offlined user who plays on this computer.
Games from earlier versions, played with other rules, stay in your history but are not in the ranking, and you keep the
ranks and achievements you already had.

## Sound

Sound effects are synthesised in the browser. The calm music in the menu is generated too; during
the attack the combat track «Drum and bass» by bertsz (OpenGameArt, CC0) plays in a seamless loop, with a crossfade
between the two. Separate volumes for
music and effects in Settings; the 🔊 button at the top right (or the M key) silences everything, and the game is
quiet while Offlined's global mute is on.

## Requirements

- **Offlined 5.0.0 or later** (the addon uses 3D Map Flight's add-on mode, new in Offlined 4). No map is needed.
- In Settings › Graphics, «Performance» (the default on integrated graphics) draws less far, with less detail and
  no building shadows in the arena.

## Where your data is

- In the addon's own storage (`Offlined Data/Addons/installed/sky-guardians/data/storage.json`): finished games,
  rankings, achievements and ranks **of each Offlined user**. Updating keeps it; uninstalling deletes it.
- In the browser engine's local storage: your settings, controls, volumes and livery.

## Offlined API

Reads `/api/users/session` (only to know which Offlined user is playing and their name) and its own storage
`/api/addons/sky-guardians/storage`. Family game uses `/api/race/open` and `/api/race/close`, which open the room server on
your home network (ports 17890–17899); on the TV, `/api/race/screen`. It runs inside Offlined's 3D Map Flight (`/flightsim/`) and uses Offlined's copy of
three.js (`/vendor/three-0.169.0/`). Nothing else, and nothing from the internet.

## Licence

MIT. The QR code is drawn by "QR Code Generator for JavaScript", by Kazuhiko Arase (MIT). The ship, tower, enemies, Flow City (city, sky, billboards), sound effects and the calm music are original
and generated in code; three.js (MIT) comes from Offlined itself.

Combat music: «Drum and bass» by bertsz, CC0 (public domain dedication), from
https://opengameart.org/content/drum-and-bass — file `frontend/music/combat_dnb.ogg`, converted to Ogg Vorbis and
lowered in volume, otherwise unchanged.
