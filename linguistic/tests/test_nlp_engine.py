import pytest

from app import app
from nlp_engine import analyze_text, lookup_wordnet


def test_quick_brown_fox_pos_and_chunking():
    text = "Dr. Lin couldn't believe it! She said, “The quick brown fox is jumping over the lazy dog.”"
    result = analyze_text(text)

    pos_by_word = {row["word"]: row for row in result["pos"]}
    # Regression test: adjectives must be tagged JJ/ADJ, not NN
    assert pos_by_word["quick"]["tag"] == "JJ"
    assert pos_by_word["brown"]["tag"] == "JJ"
    assert pos_by_word["brown"]["pos"] == "ADJ"
    assert pos_by_word["lazy"]["tag"] == "JJ"
    assert pos_by_word["fox"]["tag"] == "NN"
    assert pos_by_word["dog"]["tag"] == "NN"

    # Per-sentence chunking should not collapse two sentences into one S tree
    assert len(result["chunking"]["sentence_trees"]) == 2
    assert result["chunking"]["noun_phrases"] == [
        "Dr. Lin",
        "The quick brown fox",
        "the lazy dog",
    ]

    # Stopword removal: contraction parts ("could", "n't") must be filtered, Dr. kept, punctuation separated
    assert "Dr." in result["stopwords"]["filtered"]
    assert "could" not in result["stopwords"]["filtered"]
    assert "could" in result["stopwords"]["removed"]
    assert "n't" in result["stopwords"]["removed"]
    assert result["stopwords"]["removed_count"] == len(result["stopwords"]["removed"])
    assert result["stopwords"]["punctuation_count"] > 0


def test_ambiguous_words_and_participial_np_chunking():
    text = (
        "They refuse to permit us to obtain the refuse permit. "
        "A brilliant young scientist discovered a rare glowing mineral."
    )
    result = analyze_text(text)

    refuse_tags = [row["tag"] for row in result["pos"] if row["word"] == "refuse"]
    permit_tags = [row["tag"] for row in result["pos"] if row["word"] == "permit"]
    assert refuse_tags == ["VBP", "NN"]
    assert permit_tags == ["VB", "NN"]

    assert result["chunking"]["noun_phrases"] == [
        "the refuse permit",
        "A brilliant young scientist",
        "a rare glowing mineral",
    ]


def test_comparatives_adverbs_and_gerund_boundary():
    text = (
        "She bought three faster red cars. "
        "She likes reading books. "
        "The small black cat chased a very fast white rabbit."
    )
    result = analyze_text(text)

    assert "three faster red cars" in result["chunking"]["noun_phrases"]
    assert "books" in result["chunking"]["noun_phrases"]
    assert "reading books" not in result["chunking"]["noun_phrases"]
    assert "The small black cat" in result["chunking"]["noun_phrases"]
    assert "a very fast white rabbit" in result["chunking"]["noun_phrases"]


def test_wordnet_multiple_meanings_and_other_synonyms():
    # Polysemous word with both Noun and Verb meanings
    res = lookup_wordnet("refuse")
    assert res["found"] is True
    assert res["total_senses"] >= 2
    assert res["pos_counts"]["noun"] >= 1
    assert res["pos_counts"]["verb"] >= 1

    # Requirement 2: other synonyms must exclude the queried word itself
    syn_words = [s["word"].lower() for s in res["synonyms"]]
    assert "refuse" not in syn_words
    assert any(w in syn_words for w in ("decline", "reject", "garbage"))

    # POS filtering works
    noun_only = lookup_wordnet("refuse", pos_filter="noun")
    assert noun_only["filtered_sense_count"] == noun_only["pos_counts"]["noun"]
    assert all(s["pos"] == "noun" for s in noun_only["senses"])


def test_wordnet_bank_and_happy_and_missing():
    bank = lookup_wordnet("bank")
    assert bank["found"] is True
    assert bank["total_senses"] >= 2
    assert "bank" not in [s["word"].lower() for s in bank["synonyms"]]

    # Adjective headword should also provide closely related near-synonyms
    happy = lookup_wordnet("happy")
    assert happy["found"] is True
    assert happy["total_senses"] >= 2
    assert len(happy["synonyms"]) + len(happy["related_synonyms"]) > 0
    assert "unhappy" in [a.lower() for a in happy["antonyms"]]

    missing = lookup_wordnet("notarealwordxyz")
    assert missing["found"] is False
    assert missing["total_senses"] == 0
    assert missing["synonyms"] == []


def test_flask_api_endpoints():
    client = app.test_client()

    health = client.get("/api/health")
    assert health.status_code == 200
    assert health.get_json()["status"] == "ok"

    analyze_resp = client.post(
        "/api/analyze",
        json={"text": "The quick brown fox jumps over the lazy dog."},
    )
    assert analyze_resp.status_code == 200
    analyze_data = analyze_resp.get_json()
    assert "The quick brown fox" in analyze_data["chunking"]["noun_phrases"]

    wn_resp = client.post("/api/wordnet", json={"word": "permit"})
    assert wn_resp.status_code == 200
    wn_data = wn_resp.get_json()
    assert wn_data["found"] is True
    assert wn_data["total_senses"] >= 2
    assert "permit" not in [s["word"].lower() for s in wn_data["synonyms"]]

    bad_wn = client.post("/api/wordnet", json={"word": "   "})
    assert bad_wn.status_code == 400
