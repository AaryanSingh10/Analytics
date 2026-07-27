def test_summarize_success(client, mock_gemini_json):
    mock_gemini_json(
        {
            "summary": "John is asking for feedback on the Q3 report by Friday.",
            "important_points": ["Report attached", "Feedback needed by Friday"],
            "action_items": ["Review the Q3 report", "Reply with feedback by Friday"],
        }
    )

    payload = {"email": {"sender": "John", "subject": "Q3 report", "body": "Please review and send feedback by Friday."}}
    response = client.post("/api/summarize", json=payload)

    assert response.status_code == 200
    body = response.json()
    assert body["summary"].startswith("John is asking")
    assert len(body["important_points"]) == 2
    assert len(body["action_items"]) == 2


def test_summarize_malformed_ai_response(client, mock_gemini_json):
    # Missing required keys -> service layer should raise InvalidAIResponseError -> 502
    mock_gemini_json({"summary": "ok"})

    payload = {"email": {"body": "Some email body"}}
    response = client.post("/api/summarize", json=payload)

    assert response.status_code == 502


def test_explain_success(client, mock_gemini_json):
    mock_gemini_json(
        {
            "detected_tone": "neutral, informative",
            "intent": "Sender wants a status update acknowledged.",
            "reasoning": "The reply confirms receipt and sets a clear follow-up timeline.",
            "response_strategy": "acknowledge-then-confirm",
        }
    )

    payload = {
        "email": {"body": "Here's the update on the project."},
        "reply": "Thanks, I'll review and respond by Friday.",
    }
    response = client.post("/api/explain", json=payload)

    assert response.status_code == 200
    body = response.json()
    assert body["response_strategy"] == "acknowledge-then-confirm"


def test_translate_success(client, mock_gemini_text):
    mock_gemini_text("Gracias por su correo. Le responderé pronto.")

    payload = {"text": "Thank you for your email. I will respond soon.", "target_language": "spanish"}
    response = client.post("/api/translate", json=payload)

    assert response.status_code == 200
    body = response.json()
    assert body["target_language"] == "spanish"
    assert "Gracias" in body["translated_text"]


def test_translate_invalid_language_rejected(client):
    payload = {"text": "Hello", "target_language": "klingon"}
    response = client.post("/api/translate", json=payload)
    assert response.status_code == 422
