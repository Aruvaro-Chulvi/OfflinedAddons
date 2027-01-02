# Edu Games Wiki Party

A family quiz for the living room. The computer or TV shows the board that everyone sees, and up to 8 phones at home are the buttons. It all happens over your local network: no internet, no accounts and no app to install on the phones.

> **Work in progress (0.24.0).** Fully playable, in Offlined's 10 languages. Michael Knowledge hosts the game.

## Rules

The board has one row per player and one column per category (8 colours). The winner is whoever gets the colours the game asks for and answers the final question right.

- **Your turn:** pick a category on your phone (not the one from your previous turn) and a question on that topic appears. Everyone answers at once, each a question for their age (up to 11, 12 to 16, and 17 or older). The age comes from the profile's birth year; guests pick it when they join.
- **Points and colours:** each right answer by the player on turn scores a point on that category. The third one is the **colour question**: harder, with less time and no stealing. Get it right and the colour is yours.
- **Keep going or pass:** if you're right you keep playing (up to 2 in a row). If you're wrong or win a colour, the turn passes.
- **Steal!** If the player on turn misses a normal question, the fastest other player who got it right scores a point on that category (but a steal never completes a colour).
- **⚡ Lightning:** every 5 turns, a question for everyone; the fastest right answer scores a point.
- **Final question:** with the colours the game asks for (4, 6 or 8), the rivals vote on their phones for the category of the last question. Get it right and you win.
- A disconnected player loses their turn. Speed points only break ties and show at the end.

Questions come in different shapes: pick one of four, true or false, the odd one out, which is more, put in order, guess a number or a year, point on the map, country outlines and pictures from the articles.

## Family game

There is one mode, **Classic**: the rules above. The lobby only shows the QR code, the players and the start button. **🎛️ Game options**, which remembers your last choices, holds the categories, the length (4, 6 or 8 colours), the time per question and whether everyone plays for themselves or in **teams** (one phone per team).

At the end you get the podium, the game's awards and what you learned: the articles behind the questions, which players with a profile can save to "Read later". Points go to the family ranking and the game is kept in the history.

## Full screen

The game opens in full screen. **🚪 Quit**, on the title screen, leaves it and brings back the Offlined menu. The F key works too.

## Single player

**Single player** runs on Offlined's own screen, with no phones and no network: answer with the mouse, by touch or with keys 1–4.

- **Against Michael Knowledge:** a right answer is a point for you, a wrong one is a point for him. First to 5 wins.
- **Themed round:** 12 questions on one category, to beat your record.
- **Streak:** 3 lives, and see how far you get.

Points count towards the family ranking and records stay in your profile. Hall of fame medals are only for family games.

## How to play with the family

1. Open Wiki Party and press **Play as a family**.
2. Each player scans the QR code with their phone camera, or types the address shown on screen into the phone's browser.
3. Pick your Offlined profile or type your name, and answer on your phone.

The phones must be on the same Wi-Fi as the computer. The first time, Windows may ask whether Offlined can use the network: choose **Private networks**.

## Hall of fame

Wiki Party remembers the whole household:

- **Medals per category** 🥇🥈🥉: the three people with the best score (in %) in each category, from 12 questions. Beat someone and their medal is yours.
- **Trophies** that you win once and keep in the trophy case: first win, perfect game, on fire, gentleman thief, explorer of every special category and more.
- **Stats per person** (games, wins, % right, best streak, steals and their best category) and **news** ("Ana takes the gold medal in Film from Pablo").

What's new after each game shows up in the closing awards and on each player's phone. The start screen tells you what happened since last time. Each person is their Offlined profile; guests count by their name. Team games don't count.

**More in the hall:** a title for each person based on what they've played (from "Rookie" to "Walking encyclopedia"), house records (longest streak, fastest steal…), a poster image to save or share, and **duels**: from the lobby you can challenge whoever holds a medal to 7 questions in that category; win and it's yours.

## The host

The first player to join is the host (the TV can pick someone else with 🎮). Their phone gets a bar to start the game, pause, move to the next question or go back to the lobby, and they keep playing like everyone else. Very handy with the TV without cables.

## Family questions

With "✏️ Family questions" you can write your own questions (the right answer and three wrong ones). With 6 or more, the "👪 Family questions" category appears.

## The TV without cables

If the computer isn't connected to the TV, open the address shown in the lobby (for example `192.168.1.20:17887/tele`) in the TV's browser and type the room code. The game moves to the TV, sound included, and the computer steps aside; you can bring it back from the computer at any time, even mid-game. The TV must be on the same Wi-Fi. From the second time on, the TV remembers the house and joins without the code (you can forget it in Settings). Some older TVs have browsers that can't handle modern pages.

## Trivia-style questions

The categories are moving to a bank of questions written one by one, each taken from a Wikipedia article and checked against the ZIM files: four options, true or false, numbers, put in order, tap a place on the map, country outlines and photos from the articles. The **8 standard categories** are done (about 2,500 questions in Spanish and English, over 300 each); the special categories will follow. Where there is a bank, teens and adults play only with it; children and the other languages keep the usual questions.

## Special categories

In the lobby, next to "Game mode", the **Categories** button (showing the chosen icons) swaps the board's columns (4 to 8) for other topics: football, sports, anime & manga, books, film, TV series, music, video games, comics, inventions, famous paintings, landmarks, Nobel Prizes, rulers & historical figures, mythologies, dinosaurs, world cuisines, flags & capitals, and languages. Each category has its own music. They can be mixed with the usual ones, and there are ready-made mixes (Screens & fun, Culture, History & science, Sports & the world). With any special category, everyone plays as an adult.

The questions come from Wikidata facts (author, director, year, country…), checked against the Wikipedia articles.

## Sound

Music is on (softly) and changes with each category; it livens up on colour questions, the final and the last seconds. The crowd only cheers at the big moments (a colour won, a steal, the final, the win) and can be turned off in Settings → "Crowd". On phones, sounds start off: turn them on with 🔊 at the top right, and each phone remembers it.

## How it works

Offlined opens a small separate game server on your local network (ports 17880–17889). It only serves the phone page and the game, and it is on only while a game is open. Phones need the 4-letter room code to join.

Requires Offlined 5.0.0 or later.

## Licence

MIT. The special categories' data comes from [Wikidata](https://www.wikidata.org/) (CC0). Includes [QR Code Generator](https://github.com/kazuhikoarase/qrcode-generator) by Kazuhiko Arase (MIT).
