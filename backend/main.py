import json
import os
import re
from typing import List

from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from google import genai
from pydantic import BaseModel, Field

load_dotenv()

APP_TITLE = "AI Study Assistant API"
MODEL_NAME = os.getenv("GEMINI_MODEL", "gemini-2.5-flash")

app = FastAPI(title=APP_TITLE, version="1.0.0")

frontend_origins = os.getenv(
    "FRONTEND_ORIGINS",
    "http://localhost:5173,http://127.0.0.1:5173"
).split(",")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in frontend_origins if origin.strip()],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class NotesRequest(BaseModel):
    notes: str = Field(min_length=10, max_length=50000)


class Flashcard(BaseModel):
    question: str
    answer: str


class FlashcardsResponse(BaseModel):
    flashcards: List[Flashcard]


class QuizQuestion(BaseModel):
    question: str
    options: List[str] = Field(min_length=4, max_length=4)
    correct_answer: str
    explanation: str = ""


class QuizResponse(BaseModel):
    questions: List[QuizQuestion] = Field(min_length=1, max_length=5)


def get_client():
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        raise HTTPException(
            status_code=500,
            detail="GEMINI_API_KEY is missing. Add it to backend/.env and restart the backend."
        )
    return genai.Client(api_key=api_key)


def generate_text(prompt: str) -> str:
    try:
        client = get_client()
        response = client.models.generate_content(
            model=MODEL_NAME,
            contents=prompt,
        )
        if not response or not response.text:
            raise HTTPException(status_code=502, detail="The AI model returned an empty response.")
        return response.text.strip()
    except HTTPException:
        raise
    except Exception as exc:
        # Do not expose credentials or internal configuration in the API response.
        raise HTTPException(status_code=502, detail=f"Gemini request failed: {str(exc)}")


def extract_json(text: str):
    cleaned = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.IGNORECASE)
    try:
        return json.loads(cleaned)
    except json.JSONDecodeError:
        start = cleaned.find("{")
        end = cleaned.rfind("}")
        if start >= 0 and end > start:
            try:
                return json.loads(cleaned[start:end + 1])
            except json.JSONDecodeError:
                pass
        raise HTTPException(status_code=502, detail="The AI returned data in an unexpected format. Please try again.")


@app.get("/")
def root():
    return {"message": "AI Study Assistant API is running", "model": MODEL_NAME}


@app.get("/api/health")
def health():
    return {"status": "ok"}


@app.post("/api/summary")
def create_summary(payload: NotesRequest):
    prompt = f"""
You are a helpful study tutor. Create a clear, accurate, well-structured revision summary
from the student's notes. Use headings and concise bullet points. Do not add facts that
are not supported by the notes. Highlight important definitions and concepts.

STUDENT NOTES:
{payload.notes}
"""
    return {"summary": generate_text(prompt)}


@app.post("/api/flashcards", response_model=FlashcardsResponse)
def create_flashcards(payload: NotesRequest):
    prompt = f"""
Create 8 to 12 useful study flashcards from the notes below.
Return ONLY valid JSON in exactly this shape:
{{"flashcards":[{{"question":"...","answer":"..."}}]}}
Questions should test important concepts. Answers should be concise and based only on the notes.
Do not include markdown fences or any text outside the JSON.

NOTES:
{payload.notes}
"""
    data = extract_json(generate_text(prompt))
    try:
        return FlashcardsResponse.model_validate(data)
    except Exception:
        raise HTTPException(status_code=502, detail="The AI generated invalid flashcards. Please try again.")


@app.post("/api/quiz", response_model=QuizResponse)
def create_quiz(payload: NotesRequest):
    prompt = f"""
Create exactly 5 multiple-choice questions based only on the notes below.
Each question must have exactly 4 distinct options. correct_answer must contain
the exact full text of one of those options. Include a short explanation.
Return ONLY valid JSON in exactly this shape:
{{"questions":[{{"question":"...","options":["option 1","option 2","option 3","option 4"],"correct_answer":"option 1","explanation":"..."}}]}}
Do not include markdown fences or any text outside the JSON.

NOTES:
{payload.notes}
"""
    data = extract_json(generate_text(prompt))
    try:
        result = QuizResponse.model_validate(data)
        # Guard against malformed model output where the answer isn't one of the options.
        for question in result.questions:
            if question.correct_answer not in question.options:
                raise ValueError("Correct answer is not an option")
        if len(result.questions) != 5:
            raise ValueError("Expected exactly five questions")
        return result
    except Exception:
        raise HTTPException(status_code=502, detail="The AI generated an invalid quiz. Please try again.")
