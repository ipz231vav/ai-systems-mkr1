
import os
import json
import time
import random
import requests
from pathlib import Path
from dotenv import load_dotenv

load_dotenv(Path(__file__).with_name(".env"))

API_KEY = os.getenv("GEMINI_API_KEY")
MODEL = "gemini-3.5-flash-lite"

API_URL = (
    "https://generativelanguage.googleapis.com/v1beta/"
    f"models/{MODEL}:generateContent"
)


def generate_content(prompt):
    if not API_KEY:
        raise ValueError("Gemini API key is missing.")

    headers = {
        "Content-Type": "application/json",
        "x-goog-api-key": API_KEY
    }

    payload = {
        "contents": [
            {"parts": [{"text": prompt}]}
        ],
        "generationConfig": {
            "responseMimeType": "application/json"
        }
    }

    response = requests.post(
        API_URL,
        headers=headers,
        json=payload,
        timeout=90
    )

    if not response.ok:
        message = response.json().get("error", {}).get("message", "")
        message = message.replace(API_KEY, "[REDACTED]")
        raise RuntimeError(f"API error {response.status_code}: {message}")

    result = response.json()
    parts = result["candidates"][0]["content"]["parts"]

    text = "\n".join(
        part["text"]
        for part in parts
        if "text" in part and not part.get("thought")
    )

    return json.loads(text)


def generate_flashcards(topic, level, count=10):
    prompt = f"""
    You are a professional English language teacher.

    Topic: {topic}
    English level: {level}

    Generate exactly {count} unique English vocabulary flashcards.

    Return a JSON array with the following fields:
    - word: English word or phrase
    - transcription: IPA pronunciation
    - translation: Ukrainian translation
    - example: English example sentence
    - example_translation: Ukrainian translation of the example

    Match the selected difficulty level.
    Use natural, grammatically correct examples.
    Return only valid JSON.
    """

    cards = generate_content(prompt)

    required = {
        "word", "transcription", "translation",
        "example", "example_translation"
    }

    if not isinstance(cards, list) or len(cards) != count:
        raise ValueError("Unexpected number of flashcards.")

    for card in cards:
        if not isinstance(card, dict) or not required.issubset(card):
            raise ValueError("Invalid flashcard format.")

        if not all(
            isinstance(card[key], str) and card[key].strip()
            for key in required
        ):
            raise ValueError("Empty or invalid flashcard field.")

    return cards


def generate_quiz(topic, level, count=5):
    prompt = f"""
    You are a professional English language teacher.

    Topic: {topic}
    English level: {level}

    Generate exactly {count} multiple-choice questions.

    Return a JSON array with these fields:
    - question: question in English
    - options: array of exactly four different answer strings
    - correct_answer: exact text of the correct option
    - explanation: explanation in Ukrainian

    Each question must have exactly one correct answer.
    Avoid ambiguous questions.
    Match the selected English level.
    Include relevant vocabulary or grammar exercises.
    Return only valid JSON.
    """

    questions = generate_content(prompt)

    required = {
        "question", "options",
        "correct_answer", "explanation"
    }

    if not isinstance(questions, list) or len(questions) != count:
        raise ValueError("Unexpected number of questions.")

    for question in questions:
        if not isinstance(question, dict) or not required.issubset(question):
            raise ValueError("Invalid question format.")

        for key in ["question", "correct_answer", "explanation"]:
            if not isinstance(question[key], str) or not question[key].strip():
                raise ValueError("Invalid question field.")

        options = question["options"]

        if not isinstance(options, list) or len(options) != 4:
            raise ValueError("Each question must have four options.")

        if not all(isinstance(o, str) and o.strip() for o in options):
            raise ValueError("Invalid answer option.")

        if len(set(o.strip().casefold() for o in options)) != 4:
            raise ValueError("Duplicate answer options.")

        if question["correct_answer"] not in options:
            raise ValueError("Correct answer is missing.")

        random.shuffle(options)

    return questions


if __name__ == "__main__":
    try:
        start = time.perf_counter()

        questions = generate_quiz(
            "Present Perfect vs Past Simple",
            "B1",
            5
        )

        print(json.dumps(
            questions,
            ensure_ascii=False,
            indent=2
        ))

        print(f"\nQuestions generated: {len(questions)}")
        print(f"Generation time: {time.perf_counter() - start:.2f} s")

    except Exception as error:
        print("Error:", error)
