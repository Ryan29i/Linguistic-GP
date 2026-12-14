import sys
from pathlib import Path

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from app import app  # noqa: E402
from nlp_engine import analyze_text, lookup_wordnet  # noqa: E402


@pytest.fixture(scope="module")
def client():
    return app.test_client()


def tags(res):
    return {p["word"]: p["tag"] for p in res["pos"]}


def test_adjectives_not_tagged_as_nouns():
    res = analyze_text("The quick brown fox jumps over the lazy dog.")
    t = tags(res)
    assert t["quick"] == "JJ"
    assert t["brown"] == "JJ"
    assert t["lazy"] == "JJ"
    assert t["fox"].startswith("NN")


def test_chunking_includes_adjectives_and_participles():
    res = analyze_text("A brilliant young scientist discovered a rare glowing mineral.")
    nps = res["chunking"]["noun_phrases"]
    assert "A brilliant young scientist" in nps
    assert "a rare glowing mineral" in nps


def test_chunking_is_per_sentence():
    res = analyze_text("I saw a dog. The red car stopped.")
    assert len(res["chunking"]["sentence_trees"]) == 2
    assert "The red car" in res["chunking"]["noun_phrases"]


def test_stopwords_handle_contractions_and_punctuation():
    res = analyze_text("Dr. Lin couldn't believe it!")
    sw = res["stopwords"]
    assert "could" not in sw["filtered"]
    assert "n't" in sw["removed"]
    assert "!" not in sw["removed"]
    assert sw["punctuation_count"] == 1


def test_wordnet_multiple_meanings():
    res = lookup_wordnet("bank")
    assert res["found"] and res["total_senses"] >= 2
    assert res["pos_counts"]["noun"] > 0 and res["pos_counts"]["verb"] > 0
    assert all(s["definition"] for s in res["senses"])


def test_wordnet_synonyms_exclude_query():
    res = lookup_wordnet("refuse")
    words = [s["word"].lower() for s in res["synonyms"]]
    assert "refuse" not in words
    assert "decline" in words


def test_wordnet_pos_filter_and_unknown():
    res = lookup_wordnet("bank", pos_filter="verb")
    assert res["senses"] and all(s["pos"] == "verb" for s in res["senses"])
    assert lookup_wordnet("zzqxnotaword")["found"] is False


def test_api_validation(client):
    assert client.post("/api/analyze", json={"text": "  "}).status_code == 400
    assert client.post("/api/analyze", json={"text": "x" * 5001}).status_code == 400
    assert client.post("/api/wordnet", json={"word": ""}).status_code == 400
    assert client.get("/api/wordnet?word=happy").status_code == 200
    r = client.post("/api/analyze", json={"text": "Paris is nice."})
    assert r.status_code == 200 and r.get_json()["entities"][0]["text"] == "Paris"
