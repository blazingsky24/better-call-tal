# Desperado

Chess training and game review web app.

normal chess engines just show you a bunch of numbers like -3.4 and leave you guessing why your move was bad. also most bots online either play like a 3000 rated computer or randomly blunder a queen on move 6 to pretend they're low rated. we made this project so you can actually play against bots that feel like real players, review your games properly without paying for a subscription, and practice openings and puzzles in one place.

### What we built

- play against our custom ai bot (casual, tactical, and full strength modes) with different time controls or unlimited time
- play against grandmaster styles (Mikhail Tal, Bobby Fischer, Magnus Carlsen, and Hikaru Nakamura) using our trained FiLM resnet model (`chess_film_final`) mixed with their real opening books and stockfish 17
- full game review with stockfish 17 that shows your accuracy, single game rating, phase ratings (opening, middlegame, tactics, endgame), and a coach that explains what went wrong in simple english
- free analysis on the review board so you can drag pieces around and test out other moves mid review
- opening explorer with 12 openings (each has 3 variations you can click through + strategic plans + a recall practice mode)
- daily and tactical puzzles section
- 5 light themes and custom profile with avatars and country flags stored in mongodb

### stack used

- frontend: react + vite + tailwind + chess.js
- backend api: node.js + express + mongoose (mongodb)
- engine server: python + fastapi + python-chess + stockfish 17 + our FiLM model (`model.py` and `chess_film_final`)

### how to run

you'll need python, node.js, and mongodb installed on your system.
also put the stockfish executable inside the `engine/` folder as `engine/stockfish.exe`.

1. install dependencies:
```powershell
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt

npm --prefix node-backend install
npm --prefix frontend install
```

2. open 3 terminals in the root folder and run:

terminal 1 (python engine server on port 8000):
```powershell
.\.venv\Scripts\uvicorn.exe server:app --host 127.0.0.1 --port 8000 --reload
```

terminal 2 (node + mongo server on port 5000):
```powershell
node node-backend\server.js
```

terminal 3 (react frontend on port 5173):
```powershell
npm --prefix frontend run dev
```

then open `http://localhost:5173` in your browser.
