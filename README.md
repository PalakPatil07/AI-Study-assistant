# AI Study Assistant — Full-Stack Edition

A full-stack rewrite of the uploaded Streamlit AI Study Assistant. It keeps the original three learning workflows—summary, flashcards, and a five-question quiz—but separates the UI and API:

- **Frontend:** React, Vite, CSS
- **Backend:** Python, FastAPI
- **AI:** Google Gemini API (`google-genai` SDK)

## 1. Requirements

Install these before starting:

- Python 3.10 or newer
- Node.js 18 or newer (includes npm)
- A Gemini API key from Google AI Studio: https://aistudio.google.com/apikey

## 2. Project structure

```text
ai-study-assistant-fullstack/
├── backend/
│   ├── main.py
│   ├── requirements.txt
│   └── .env.example
├── frontend/
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── .env.example
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       └── styles.css
├── .gitignore
└── README.md
```

## 3. Configure the Gemini API key

1. Open the `backend` folder.
2. Copy `.env.example` and rename the copy to `.env`.
3. Open `backend/.env` and replace `your_gemini_api_key_here` with your real key.

Example:

```env
GEMINI_API_KEY=your_real_key
GEMINI_MODEL=gemini-2.5-flash
FRONTEND_ORIGINS=http://localhost:5173,http://127.0.0.1:5173
```

Keep `.env` private. Do not put your Gemini key in the React frontend, upload it to GitHub, or share screenshots containing it.

## 4. Start the backend

Open a terminal in the project root:

```bash
cd backend
```

Create and activate a virtual environment.

**Windows PowerShell:**
```powershell
py -m venv .venv
.venv\Scripts\Activate.ps1
```

If PowerShell blocks activation, use Command Prompt:
```bat
.venv\Scripts\activate.bat
```

**macOS / Linux:**
```bash
python3 -m venv .venv
source .venv/bin/activate
```

Install packages and run FastAPI:

```bash
pip install -r requirements.txt
uvicorn main:app --reload --host 127.0.0.1 --port 8000
```

Backend checks:
- API status: http://127.0.0.1:8000/
- Health check: http://127.0.0.1:8000/api/health
- Interactive API documentation: http://127.0.0.1:8000/docs

Leave this terminal running.

## 5. Start the frontend

Open a **second terminal** in the project root:

```bash
cd frontend
```

Install frontend dependencies:

```bash
npm install
```

Create `frontend/.env` by copying `frontend/.env.example`. The default value is:

```env
VITE_API_BASE_URL=http://localhost:8000
```

Start the React development server:

```bash
npm run dev
```

Open the URL printed by Vite, normally http://localhost:5173.

Keep both terminals running while using the application.

## 6. How to use the application

1. Paste at least 10 characters of study notes into the text area.
2. Select **Generate summary**, **Create flashcards**, or **Build a quiz**.
3. Wait for Gemini to generate the result.
4. Switch between the result tabs.
5. Click a flashcard to reveal its answer.
6. Select one answer for every quiz question and submit.
7. Review your score, correct answers, and explanations.
8. Use Download to save the summary or flashcard deck as a text file.

## 7. API endpoints

All endpoints accept JSON with a `notes` field.

| Method | Endpoint | Purpose |
|---|---|---|
| GET | `/` | API welcome/status |
| GET | `/api/health` | Health check |
| POST | `/api/summary` | Generate a text summary |
| POST | `/api/flashcards` | Generate structured flashcards |
| POST | `/api/quiz` | Generate five structured MCQs |

Example request:

```json
{
  "notes": "Photosynthesis is the process by which green plants..."
}
```

The frontend calls the backend. The backend calls Gemini. The API key remains on the backend.

## 8. Common errors

**`GEMINI_API_KEY is missing`**
- Confirm the file is named exactly `.env`, not `.env.txt`.
- Confirm it is inside `backend/`.
- Restart the backend after changing the file.

**Gemini request failed / API key error**
- Check that the key is valid and enabled for the Gemini API.
- Check your internet connection and Google AI Studio project/quota.
- Do not paste your key into the frontend.

**Frontend cannot connect to backend**
- Confirm the backend is running on port 8000.
- Confirm `frontend/.env` contains `VITE_API_BASE_URL=http://localhost:8000`.
- Restart Vite after editing `.env`.

**Port already in use**
- Stop the other process using that port, or start the backend on another port and update `VITE_API_BASE_URL` to match.

**AI output format error**
- Try generating again with clearer or shorter notes. The API validates flashcard and quiz structures before returning them.

## 9. Before deployment

This project is configured for local development. Before public deployment:

- Use HTTPS.
- Set `FRONTEND_ORIGINS` to your actual deployed frontend origin(s), not `*`.
- Store `GEMINI_API_KEY` in the hosting provider's secret/environment-variable settings.
- Add authentication, rate limiting, usage limits, and monitoring if multiple users will access it.
- Review Google's current Gemini API pricing, quotas, and data terms.

## 10. Original project mapping

| Original Streamlit feature | New full-stack implementation |
|---|---|
| `StudyAssistantModel.generate_summary` | `POST /api/summary` |
| `generate_flashcards` | `POST /api/flashcards` |
| `generate_quiz` | `POST /api/quiz` |
| Streamlit UI | React frontend |
| Streamlit session state | React component state |
| `st.download_button` | Browser-generated TXT download |
| Quiz scoring in Streamlit | Quiz scoring in React |

The old Streamlit app is not required to run this version.
