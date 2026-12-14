from __future__ import annotations

from pathlib import Path

from flask import Flask, jsonify, request, send_from_directory

from nlp_engine import (
    MAX_TEXT_LENGTH,
    MAX_WORDNET_QUERY_LENGTH,
    analyze_text,
    lookup_wordnet,
)

BASE_DIR = Path(__file__).resolve().parent
FRONTEND_DIST = BASE_DIR / "frontend" / "dist"

app = Flask(__name__, static_folder=str(FRONTEND_DIST), static_url_path="")


@app.get("/api/health")
def health():
    return jsonify({"status": "ok", "engine": "spaCy en_core_web_sm + NLTK WordNet"})


@app.post("/api/analyze")
def analyze():
    payload = request.get_json(silent=True)
    if not isinstance(payload, dict):
        return jsonify({"error": "Send the text as a JSON object."}), 400

    text = payload.get("text", "")
    if not isinstance(text, str):
        return jsonify({"error": "Text must be a string."}), 400

    text = text.strip()
    if not text:
        return jsonify({"error": "Enter some text to analyze."}), 400
    if len(text) > MAX_TEXT_LENGTH:
        return (
            jsonify({"error": f"Keep the input under {MAX_TEXT_LENGTH:,} characters."}),
            400,
        )

    try:
        return jsonify(analyze_text(text))
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 503
    except LookupError as exc:
        return (
            jsonify({"error": f"An NLTK language resource could not be loaded: {exc}"}),
            503,
        )


@app.route("/api/wordnet", methods=["GET", "POST"])
def wordnet_lookup():
    if request.method == "POST":
        payload = request.get_json(silent=True)
        if not isinstance(payload, dict):
            return jsonify({"error": "Send the lookup query as a JSON object."}), 400
        word = payload.get("word", "")
        pos = payload.get("pos", "all")
    else:
        word = request.args.get("word", "")
        pos = request.args.get("pos", "all")

    if not isinstance(word, str):
        return jsonify({"error": "Word must be a string."}), 400
    if pos is not None and not isinstance(pos, str):
        return jsonify({"error": "POS filter must be a string."}), 400

    word = word.strip()
    if not word:
        return jsonify({"error": "Enter a word to look up in WordNet."}), 400
    if len(word) > MAX_WORDNET_QUERY_LENGTH:
        return (
            jsonify(
                {"error": f"Keep the WordNet query under {MAX_WORDNET_QUERY_LENGTH} characters."}
            ),
            400,
        )

    try:
        return jsonify(lookup_wordnet(word, pos_filter=pos))
    except ValueError as exc:
        return jsonify({"error": str(exc)}), 400
    except LookupError as exc:
        return (
            jsonify({"error": f"WordNet corpus could not be loaded: {exc}"}),
            503,
        )


@app.get("/")
@app.get("/<path:path>")
def serve_frontend(path: str = ""):
    if not FRONTEND_DIST.exists():
        return (
            jsonify(
                {
                    "error": (
                        "React frontend has not been built yet. "
                        "Run 'npm run build' inside the frontend/ folder."
                    )
                }
            ),
            503,
        )

    target = FRONTEND_DIST / path
    if path and target.is_file():
        return send_from_directory(FRONTEND_DIST, path)
    return send_from_directory(FRONTEND_DIST, "index.html")


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=False)
