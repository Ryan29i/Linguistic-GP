from __future__ import annotations

from functools import lru_cache

import nltk
import spacy
from flask import Flask, jsonify, request, send_from_directory
from nltk import RegexpParser, pos_tag
from nltk.corpus import stopwords
from nltk.tokenize import sent_tokenize, word_tokenize


MAX_TEXT_LENGTH = 5000
REQUIRED_NLTK_DATA = (
    "tokenizers/punkt_tab",
    "corpora/stopwords",
    "taggers/averaged_perceptron_tagger_eng",
)

app = Flask(__name__, static_folder="static")


def prepare_nltk_data() -> None:
    for resource in REQUIRED_NLTK_DATA:
        try:
            nltk.data.find(resource)
        except LookupError:
            package = resource.split("/")[-1]
            nltk.download(package, quiet=True)


@lru_cache(maxsize=1)
def load_nlp():
    try:
        return spacy.load("en_core_web_sm")
    except OSError as exc:
        raise RuntimeError(
            "The spaCy English model is missing. Install it with: "
            "python -m spacy download en_core_web_sm"
        ) from exc


def analyze_text(text: str) -> dict:
    prepare_nltk_data()
    nlp = load_nlp()

    words = word_tokenize(text)
    tagged_words = pos_tag(words)
    stop_words = set(stopwords.words("english"))
    filtered_words = [
        word for word in words if word.lower() not in stop_words and word.isalpha()
    ]

    doc = nlp(text)
    # NN.* covers singular, plural, and proper-noun Penn Treebank tags.
    grammar = r"NP: {<DT>?<JJ>*<NN.*>+}"
    tree = RegexpParser(grammar).parse(tagged_words)
    noun_phrases = [
        " ".join(token for token, _tag in subtree.leaves())
        for subtree in tree.subtrees()
        if subtree.label() == "NP"
    ]

    return {
        "tokenization": {
            "sentences": sent_tokenize(text),
            "words": words,
        },
        "stopwords": {
            "original": words,
            "filtered": filtered_words,
            "removed_count": len(words) - len(filtered_words),
        },
        "morphology": [
            {
                "word": token.text,
                "lemma": token.lemma_,
                "features": str(token.morph) or "—",
            }
            for token in doc
            if not token.is_space
        ],
        "pos": [{"word": word, "tag": tag} for word, tag in tagged_words],
        "chunking": {
            "noun_phrases": noun_phrases,
            "grammar": grammar,
            "tree": str(tree),
        },
        "entities": [
            {
                "text": entity.text,
                "label": entity.label_,
                "description": spacy.explain(entity.label_) or "Named entity",
            }
            for entity in doc.ents
        ],
    }


@app.get("/")
def index():
    return send_from_directory(app.static_folder, "index.html")


@app.get("/styles.css")
def styles():
    return send_from_directory(app.static_folder, "styles.css")


@app.get("/app.js")
def client_script():
    return send_from_directory(app.static_folder, "app.js")


@app.post("/api/analyze")
def analyze():
    payload = request.get_json(silent=True) or {}
    if not isinstance(payload, dict):
        return jsonify({"error": "Send the text as a JSON object."}), 400
    text = payload.get("text", "")
    if not isinstance(text, str):
        return jsonify({"error": "Text must be a string."}), 400

    text = text.strip()
    if not text:
        return jsonify({"error": "Enter some text to analyze."}), 400
    if len(text) > MAX_TEXT_LENGTH:
        return jsonify({"error": f"Keep the input under {MAX_TEXT_LENGTH:,} characters."}), 400

    try:
        return jsonify(analyze_text(text))
    except RuntimeError as exc:
        return jsonify({"error": str(exc)}), 503
    except LookupError as exc:
        return jsonify({"error": f"An NLTK language resource could not be loaded: {exc}"}), 503


if __name__ == "__main__":
    app.run(host="127.0.0.1", port=5000, debug=True)
