from __future__ import annotations

import os
import re
from functools import lru_cache
from pathlib import Path
from typing import Any

import nltk
import spacy
from nltk import RegexpParser
from nltk.corpus import stopwords, wordnet as wn

MAX_TEXT_LENGTH = 5000
MAX_WORDNET_QUERY_LENGTH = 100

REQUIRED_NLTK_DATA = (
    "corpora/stopwords",
    "corpora/wordnet",
    "corpora/omw-1.4",
)

# Project-local fallback directory for NLTK downloads if default user path is unwritable.
LOCAL_NLTK_DATA_DIR = Path(__file__).resolve().parent / ".nltk_data"
if str(LOCAL_NLTK_DATA_DIR) not in nltk.data.path:
    nltk.data.path.append(str(LOCAL_NLTK_DATA_DIR))

# Sentence-level Penn Treebank NP chunk grammar (fed with spaCy's contextual POS tags):
# Rule 1: Determiner/possessive-headed NP, allowing cardinals, optional adverb+adj, and participial modifiers (e.g., "a rare glowing mineral", "The quick brown fox").
# Rule 2: Determinerless adjective-modified NP (e.g., "three faster red cars", "very bright stars").
# Rule 3: Bare or quantified nouns / proper nouns (e.g., "Dr. Lin", "SpaceX", "three dogs").
NP_CHUNK_GRAMMAR = (
    r"NP: {<PDT>?<DT|PRP\$><CD>*(<RB.*>?<JJ.*|VBG|VBN>)*<NN.*>+}"
    "\n"
    r"    {<CD>*(<RB.*>?<JJ.*>)+<VBG|VBN>*<NN.*>+}"
    "\n"
    r"    {<CD>*<NN.*>+}"
)

WORDNET_POS_MAP = {
    "n": ("noun", "Noun"),
    "v": ("verb", "Verb"),
    "a": ("adjective", "Adjective"),
    "s": ("adjective", "Adjective"),
    "r": ("adverb", "Adverb"),
}

WORDNET_POS_FILTER = {
    "noun": [wn.NOUN],
    "n": [wn.NOUN],
    "verb": [wn.VERB],
    "v": [wn.VERB],
    "adjective": [wn.ADJ, wn.ADJ_SAT],
    "adj": [wn.ADJ, wn.ADJ_SAT],
    "a": [wn.ADJ, wn.ADJ_SAT],
    "adverb": [wn.ADV],
    "adv": [wn.ADV],
    "r": [wn.ADV],
}


def prepare_nltk_data() -> None:
    """Ensure required NLTK corpora are available locally."""
    for resource in REQUIRED_NLTK_DATA:
        try:
            nltk.data.find(resource)
        except LookupError:
            package = resource.split("/")[-1]
            downloaded = nltk.download(package, quiet=True)
            if not downloaded:
                LOCAL_NLTK_DATA_DIR.mkdir(parents=True, exist_ok=True)
                nltk.download(
                    package, download_dir=str(LOCAL_NLTK_DATA_DIR), quiet=True
                )


@lru_cache(maxsize=1)
def load_nlp():
    """Load the spaCy English pipeline once and cache it."""
    try:
        return spacy.load("en_core_web_sm")
    except OSError as exc:
        raise RuntimeError(
            "The spaCy English model is missing. Install it with: "
            "python -m spacy download en_core_web_sm"
        ) from exc


@lru_cache(maxsize=1)
def load_nltk_stopwords() -> frozenset[str]:
    prepare_nltk_data()
    return frozenset(stopwords.words("english"))


@lru_cache(maxsize=1)
def get_chunk_parser() -> RegexpParser:
    return RegexpParser(NP_CHUNK_GRAMMAR)


def _is_punctuation_or_symbol(token) -> bool:
    return bool(token.is_punct or token.is_space or token.pos_ in {"PUNCT", "SYM"})


def _is_stopword_token(token, nltk_stops: frozenset[str]) -> bool:
    lower = token.text.lower()
    lemma_lower = token.lemma_.lower()
    if token.is_stop:
        return True
    if lower in nltk_stops:
        return True
    # Catch contraction suffixes like "n't", "'s", "'re", "'ve", "'ll", "'d", "'m"
    if lower in {"n't", "'s", "'re", "'ve", "'ll", "'d", "'m", "’s", "n’t"}:
        return True
    # Catch auxiliaries whose base lemma is in NLTK stopwords (e.g., "could" from "couldn't")
    if token.pos_ == "AUX" and lemma_lower in nltk_stops:
        return True
    return False


def _serialize_tree_nodes(tree) -> list[dict[str, Any]]:
    """Convert an NLTK chunk tree into a JSON-friendly list of leaves and NP chunks."""
    nodes: list[dict[str, Any]] = []
    for child in tree:
        if isinstance(child, nltk.Tree):
            leaves = [{"word": word, "tag": tag} for word, tag in child.leaves()]
            nodes.append(
                {
                    "type": "chunk",
                    "label": child.label(),
                    "text": " ".join(item["word"] for item in leaves),
                    "tokens": leaves,
                }
            )
        else:
            word, tag = child
            nodes.append({"type": "token", "word": word, "tag": tag})
    return nodes


def analyze_text(text: str) -> dict[str, Any]:
    """Run all six core NLP analyses using a unified, sentence-aware pipeline."""
    prepare_nltk_data()
    nlp = load_nlp()
    nltk_stops = load_nltk_stopwords()
    parser = get_chunk_parser()

    doc = nlp(text)
    sentences = [sent for sent in doc.sents if sent.text.strip()]
    tokens = [token for token in doc if not token.is_space]

    # 1. Tokenization (consistent across all modules)
    sentence_texts = [sent.text.strip() for sent in sentences]
    word_tokens = [token.text for token in tokens]
    non_punct_tokens = [token for token in tokens if not _is_punctuation_or_symbol(token)]
    punct_tokens = [token for token in tokens if _is_punctuation_or_symbol(token)]

    # 2. Stopword removal (separating real stopwords from punctuation)
    filtered_words: list[str] = []
    removed_stopwords: list[str] = []
    for token in non_punct_tokens:
        if _is_stopword_token(token, nltk_stops):
            removed_stopwords.append(token.text)
        else:
            filtered_words.append(token.text)

    # 3. Morphology (with structured feature pills + raw string)
    morphology = []
    for token in tokens:
        morph_dict = token.morph.to_dict()
        morphology.append(
            {
                "word": token.text,
                "lemma": token.lemma_,
                "pos": token.pos_,
                "features": str(token.morph) or "—",
                "feature_list": [f"{key}={val}" for key, val in morph_dict.items()],
                "is_punct": _is_punctuation_or_symbol(token),
            }
        )

    # 4. POS tagging (contextual Penn Treebank tags + Universal POS from spaCy)
    pos_tags = [
        {
            "word": token.text,
            "tag": token.tag_,
            "pos": token.pos_,
            "description": spacy.explain(token.tag_) or token.pos_,
            "is_punct": _is_punctuation_or_symbol(token),
        }
        for token in tokens
    ]

    # 5. Per-sentence Noun Phrase Chunking using accurate contextual POS tags
    noun_phrases: list[dict[str, Any]] = []
    sentence_trees: list[dict[str, Any]] = []
    raw_trees: list[str] = []

    for sent_idx, sent in enumerate(sentences):
        sent_tagged = [(tok.text, tok.tag_) for tok in sent if not tok.is_space]
        if not sent_tagged:
            continue
        tree = parser.parse(sent_tagged)
        raw_tree = str(tree)
        raw_trees.append(raw_tree)

        sent_nps: list[dict[str, Any]] = []
        for subtree in tree.subtrees():
            if subtree.label() == "NP":
                leaves = [{"word": w, "tag": t} for w, t in subtree.leaves()]
                np_entry = {
                    "text": " ".join(item["word"] for item in leaves),
                    "tokens": leaves,
                    "sentence_index": sent_idx,
                }
                noun_phrases.append(np_entry)
                sent_nps.append(np_entry)

        sentence_trees.append(
            {
                "sentence": sent.text.strip(),
                "tree": raw_tree,
                "nodes": _serialize_tree_nodes(tree),
                "noun_phrases": [item["text"] for item in sent_nps],
            }
        )

    spacy_noun_chunks = [
        {
            "text": chunk.text,
            "root": chunk.root.text,
            "root_tag": chunk.root.tag_,
            "dep": chunk.root.dep_,
            "dep_description": spacy.explain(chunk.root.dep_) or chunk.root.dep_,
        }
        for chunk in doc.noun_chunks
    ]

    # 6. Named Entities (including character offsets for inline highlighting)
    entities = [
        {
            "text": entity.text,
            "label": entity.label_,
            "description": spacy.explain(entity.label_) or "Named entity",
            "start_char": entity.start_char,
            "end_char": entity.end_char,
        }
        for entity in doc.ents
    ]

    return {
        "text": text,
        "tokenization": {
            "sentences": sentence_texts,
            "words": word_tokens,
            "word_count": len(non_punct_tokens),
            "punctuation_count": len(punct_tokens),
        },
        "stopwords": {
            "original_word_count": len(non_punct_tokens),
            "filtered": filtered_words,
            "removed": removed_stopwords,
            "removed_count": len(removed_stopwords),
            "punctuation_count": len(punct_tokens),
        },
        "morphology": morphology,
        "pos": pos_tags,
        "chunking": {
            "noun_phrases": [item["text"] for item in noun_phrases],
            "noun_phrase_details": noun_phrases,
            "spacy_noun_chunks": spacy_noun_chunks,
            "grammar": NP_CHUNK_GRAMMAR,
            "sentence_trees": sentence_trees,
            "tree": "\n\n".join(raw_trees),
        },
        "entities": entities,
    }


def _clean_lemma_name(name: str) -> str:
    return name.replace("_", " ").strip()


def lookup_wordnet(query: str, pos_filter: str | None = None) -> dict[str, Any]:
    """
    Look up a word in WordNet, returning:
      1. All dictionary meanings (senses / synsets) with POS, definitions, examples, and per-sense synonyms.
      2. Other synonyms sharing the same meaning (excluding the queried word itself), plus related near-synonyms and antonyms.
    """
    prepare_nltk_data()

    cleaned_query = re.sub(r"\s+", " ", query.strip())
    if not cleaned_query:
        raise ValueError("Enter a word to look up in WordNet.")

    lookup_key = cleaned_query.replace(" ", "_").lower()
    normalized_query = cleaned_query.lower()

    # Fetch all synsets first so we can report accurate POS counts across all dictionary senses
    all_synsets = wn.synsets(lookup_key)

    # Check morphological base form (e.g., "running" -> "run", "wolves" -> "wolf")
    morphy_base = None
    for wn_pos in (wn.NOUN, wn.VERB, wn.ADJ, wn.ADV):
        candidate = wn.morphy(lookup_key, wn_pos)
        if candidate and candidate.lower() != lookup_key:
            morphy_base = _clean_lemma_name(candidate)
            break

    pos_counts = {"all": len(all_synsets), "noun": 0, "verb": 0, "adjective": 0, "adverb": 0}
    for syn in all_synsets:
        syn_pos = syn.pos()
        pos_key, _ = WORDNET_POS_MAP.get(syn_pos, ("other", syn_pos.upper()))
        if pos_key in pos_counts:
            pos_counts[pos_key] += 1

    # Apply optional POS filter
    active_filter = (pos_filter or "all").strip().lower()
    if active_filter and active_filter != "all" and active_filter in WORDNET_POS_FILTER:
        allowed_pos = set(WORDNET_POS_FILTER[active_filter])
        selected_synsets = [syn for syn in all_synsets if syn.pos() in allowed_pos]
    else:
        active_filter = "all"
        selected_synsets = all_synsets

    senses: list[dict[str, Any]] = []
    synonym_index: dict[str, dict[str, Any]] = {}
    related_index: dict[str, dict[str, Any]] = {}
    antonym_set: dict[str, str] = {}

    for idx, syn in enumerate(selected_synsets, start=1):
        syn_pos = syn.pos()
        pos_key, pos_label = WORDNET_POS_MAP.get(syn_pos, ("other", syn_pos.upper()))

        sense_synonyms: list[str] = []
        sense_seen_syns: set[str] = set()
        sense_antonyms: list[str] = []
        sense_seen_ants: set[str] = set()

        for lemma in syn.lemmas():
            lemma_text = _clean_lemma_name(lemma.name())
            lemma_lower = lemma_text.lower()

            # Requirement 2: show OTHER synonyms (exclude the queried word itself)
            if lemma_lower != normalized_query and lemma_lower not in sense_seen_syns:
                sense_seen_syns.add(lemma_lower)
                sense_synonyms.append(lemma_text)

                if lemma_lower not in synonym_index:
                    synonym_index[lemma_lower] = {
                        "word": lemma_text,
                        "pos_labels": [pos_label],
                        "sense_numbers": [idx],
                    }
                else:
                    entry = synonym_index[lemma_lower]
                    if pos_label not in entry["pos_labels"]:
                        entry["pos_labels"].append(pos_label)
                    if idx not in entry["sense_numbers"]:
                        entry["sense_numbers"].append(idx)

            for ant in lemma.antonyms():
                ant_text = _clean_lemma_name(ant.name())
                ant_lower = ant_text.lower()
                if ant_lower != normalized_query and ant_lower not in sense_seen_ants:
                    sense_seen_ants.add(ant_lower)
                    sense_antonyms.append(ant_text)
                    antonym_set.setdefault(ant_lower, ant_text)

        # For adjectives (e.g. "happy"), WordNet stores many close synonyms in similar_tos()
        similar_words: list[str] = []
        similar_seen: set[str] = set()
        for sim_syn in syn.similar_tos():
            for sim_lemma in sim_syn.lemmas():
                sim_text = _clean_lemma_name(sim_lemma.name())
                sim_lower = sim_text.lower()
                if (
                    sim_lower != normalized_query
                    and sim_lower not in sense_seen_syns
                    and sim_lower not in similar_seen
                ):
                    similar_seen.add(sim_lower)
                    similar_words.append(sim_text)
                    if sim_lower not in synonym_index and sim_lower not in related_index:
                        related_index[sim_lower] = {
                            "word": sim_text,
                            "pos_labels": [pos_label],
                            "sense_numbers": [idx],
                        }

        hypernyms = [
            _clean_lemma_name(h.lemmas()[0].name())
            for h in syn.hypernyms()[:3]
            if h.lemmas()
        ]

        senses.append(
            {
                "id": syn.name(),
                "sense_number": idx,
                "pos": pos_key,
                "pos_label": pos_label,
                "definition": syn.definition(),
                "examples": syn.examples(),
                "synonyms": sense_synonyms,
                "similar_words": similar_words[:8],
                "antonyms": sense_antonyms,
                "hypernyms": hypernyms,
            }
        )

    return {
        "query": cleaned_query,
        "base_form": morphy_base,
        "found": len(all_synsets) > 0,
        "active_pos": active_filter,
        "total_senses": len(all_synsets),
        "filtered_sense_count": len(senses),
        "pos_counts": pos_counts,
        "senses": senses,
        "synonyms": list(synonym_index.values()),
        "related_synonyms": list(related_index.values())[:24],
        "antonyms": list(antonym_set.values()),
    }
