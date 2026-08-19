# SeatFlow — Employee Seating Management System

A take-home technical assessment project with:
- Employee seating dashboard
- Searchable employee allocation table
- AI admin assistant for natural-language seat changes
- Gemini API integration with a safe local fallback parser
- Express REST API + MongoDB
- Production-ready single-service Railway deployment

## Stack
React + Vite, Express.js, MongoDB/Mongoose, Gemini API.

## Local setup
1. Install Node.js 20+.
2. Run `npm install` and `npm install --prefix client`.
3. Copy `.env.example` to `.env` and set `MONGODB_URI` and optionally `GEMINI_API_KEY`.
4. Run `npm run dev`.
5. Open the Vite URL shown in the terminal (normally http://localhost:5173).

## Production
`npm run build` builds the React client. `npm start` starts Express and serves the React build.

Set Railway variables: `MONGODB_URI`, `GEMINI_API_KEY`, and optionally `GEMINI_MODEL`.
