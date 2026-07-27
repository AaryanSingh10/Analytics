def test_generate_reply_success(client, mock_gemini_text):
    mock_gemini_text("Hi John, thanks for the update — I'll review and get back by Friday.")

    payload = {
        "email": {
            "sender": "John Doe",
            "subject": "Project update",
            "body": "Hey, just wanted to send over the latest project status. Let me know your thoughts.",
        },
        "tone": "professional",
        "length": "short",
    }
    response = client.post("/api/generate-reply", json=payload)

    assert response.status_code == 200
    body = response.json()
    assert body["reply"] == "Hi John, thanks for the update — I'll review and get back by Friday."
    assert body["tone"] == "professional"
    assert body["length"] == "short"


def test_generate_reply_empty_body_rejected(client, mock_gemini_text):
    mock_gemini_text("irrelevant")

    payload = {"email": {"body": "   "}, "tone": "friendly", "length": "medium"}
    response = client.post("/api/generate-reply", json=payload)

    # Pydantic validator on EmailContext rejects blank body -> 422
    assert response.status_code == 422


def test_generate_reply_missing_body_field(client):
    payload = {"email": {"sender": "Jane"}}
    response = client.post("/api/generate-reply", json=payload)
    assert response.status_code == 422


def test_improve_success(client, mock_gemini_text):
    mock_gemini_text("Thank you for reaching out. I will follow up shortly.")

    payload = {"draft": "thx for reaching out ill follow up soon"}
    response = client.post("/api/improve", json=payload)

    assert response.status_code == 200
    assert response.json()["improved_draft"] == "Thank you for reaching out. I will follow up shortly."


def test_improve_empty_draft_rejected(client, mock_gemini_text):
    mock_gemini_text("irrelevant")
    response = client.post("/api/improve", json={"draft": "   "})
    assert response.status_code == 422


def test_generate_reply_gemini_failure_returns_friendly_error(client, monkeypatch):
    from unittest.mock import AsyncMock

    from app.utils.exceptions import GeminiUnavailableError

    mock = AsyncMock(side_effect=GeminiUnavailableError())
    monkeypatch.setattr("app.services.gemini_client.gemini_client.generate_text", mock)

    payload = {"email": {"body": "Hello there"}, "tone": "professional", "length": "medium"}
    response = client.post("/api/generate-reply", json=payload)

    assert response.status_code == 503
    body = response.json()
    assert body["error"] is True
    assert "unavailable" in body["message"].lower()
