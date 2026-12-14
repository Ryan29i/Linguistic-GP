import React, { useEffect, useState } from "react";
import { ArrowUpRight, BookOpen, Search, Sparkles } from "lucide-react";
import { WORDNET_SUGGESTIONS } from "../data/examples.js";

const POS_TABS = [
  { key: "all", label: "All" },
  { key: "noun", label: "Noun" },
  { key: "verb", label: "Verb" },
  { key: "adjective", label: "Adjective" },
  { key: "adverb", label: "Adverb" },
];

function getPosBadgeClass(pos) {
  switch (pos) {
    case "noun":
      return "wn-pos-noun";
    case "verb":
      return "wn-pos-verb";
    case "adjective":
      return "wn-pos-adj";
    case "adverb":
      return "wn-pos-adv";
    default:
      return "wn-pos-other";
  }
}

export default function WordNetExplorer({ initialWord, onConsumedInitialWord }) {
  const [query, setQuery] = useState(initialWord || "bank");
  const [posFilter, setPosFilter] = useState("all");
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const runLookup = async (wordToSearch, pos = "all") => {
    const trimmed = wordToSearch.trim();
    setError("");
    if (!trimmed) {
      setError("Enter a word to look up in WordNet.");
      return;
    }

    setLoading(true);
    try {
      const response = await fetch("/api/wordnet", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ word: trimmed, pos }),
      });
      const payload = await response.json();
      if (!response.ok) {
        throw new Error(payload.error || "WordNet lookup failed.");
      }
      setData(payload);
    } catch (err) {
      setError(
        err.message || "Could not connect to the WordNet service. Is the server running?"
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialWord) {
      setQuery(initialWord);
      setPosFilter("all");
      runLookup(initialWord, "all");
      onConsumedInitialWord?.();
    } else if (!data) {
      runLookup("bank", "all");
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialWord]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setPosFilter("all");
    runLookup(query, "all");
  };

  const handleSelectWord = (word) => {
    setQuery(word);
    setPosFilter("all");
    runLookup(word, "all");
  };

  const handlePosChange = (nextPos) => {
    setPosFilter(nextPos);
    if (data?.query) {
      runLookup(data.query, nextPos);
    }
  };

  return (
    <div className="wordnet-page">
      <section className="intro">
        <div className="eyebrow">
          <span /> LEXICAL DATABASE · MODULE 07
        </div>
        <h1>
          WordNet
          <br />
          <em>meanings &amp; synonyms.</em>
        </h1>
        <p className="intro-copy">
          Type any English word to inspect every dictionary sense it carries
          (nouns, verbs, adjectives, adverbs) alongside other synonyms that
          share its meaning.
        </p>
      </section>

      <section className="input-card wordnet-search-card">
        <div className="input-heading">
          <div>
            <span className="step-number">07</span>
            <h2>Dictionary lookup</h2>
          </div>
          <span className="wn-subnote">Powered by NLTK WordNet</span>
        </div>

        <form className="wordnet-form" onSubmit={handleSubmit}>
          <div className="wordnet-input-wrap">
            <Search size={17} className="search-icon" />
            <label className="sr-only" htmlFor="wordnet-query">
              Word to look up
            </label>
            <input
              id="wordnet-query"
              type="text"
              maxLength={100}
              placeholder="Type a word (e.g. bank, refuse, permit, happy)…"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
          </div>
          <button className="analyze-button" type="submit" disabled={loading}>
            <span className="button-label">
              {loading ? "Looking up…" : "Look up"}
            </span>
            <ArrowUpRight size={16} />
          </button>
        </form>

        <div className="wn-suggestions">
          <span className="wn-suggestions-label">Try multi-meaning words:</span>
          {WORDNET_SUGGESTIONS.map((word) => (
            <button
              key={word}
              type="button"
              className={`example-pill${
                data?.query?.toLowerCase() === word ? " active" : ""
              }`}
              onClick={() => handleSelectWord(word)}
            >
              {word}
            </button>
          ))}
        </div>

        {error && (
          <div className="error-message" role="alert">
            {error}
          </div>
        )}
      </section>

      {data && !data.found && (
        <section className="wn-empty-card">
          <BookOpen size={22} />
          <h3>No WordNet entries found for “{data.query}”</h3>
          <p>
            WordNet covers English nouns, verbs, adjectives, and adverbs (it
            excludes most pronouns, prepositions, and proper names). Try a base
            word like <strong>bank</strong>, <strong>refuse</strong>, or{" "}
            <strong>permit</strong>.
          </p>
        </section>
      )}

      {data && data.found && (
        <div className="wn-results">
          <section className="wn-summary-header">
            <div>
              <div className="eyebrow">
                <span /> WORDNET ENTRY
              </div>
              <div className="wn-headword-row">
                <h2 className="wn-headword">{data.query}</h2>
                {data.base_form && (
                  <span className="wn-base-pill">
                    base form: <strong>{data.base_form}</strong>
                  </span>
                )}
              </div>
            </div>
            <div className="wn-stat-pills">
              <span className="wn-stat">
                <strong>{data.total_senses}</strong>{" "}
                {data.total_senses === 1 ? "meaning" : "meanings"}
              </span>
              <span className="wn-stat accent">
                <strong>{data.synonyms.length}</strong> other{" "}
                {data.synonyms.length === 1 ? "synonym" : "synonyms"}
              </span>
            </div>
          </section>

          <div className="wn-pos-tabs" role="tablist" aria-label="Filter senses by part of speech">
            {POS_TABS.map((tab) => {
              const count = data.pos_counts?.[tab.key] ?? 0;
              if (tab.key !== "all" && count === 0) return null;
              return (
                <button
                  key={tab.key}
                  type="button"
                  role="tab"
                  aria-selected={posFilter === tab.key}
                  className={`filter-pill${posFilter === tab.key ? " active" : ""}`}
                  onClick={() => handlePosChange(tab.key)}
                >
                  {tab.label} <span>{count}</span>
                </button>
              );
            })}
          </div>

          {/* Requirement 2: Other synonyms sharing the same meaning */}
          <section className="result-card wide wn-synonyms-card">
            <div className="card-top">
              <span className="card-number">SYN</span>
              <h3 className="card-title">
                Other synonyms for “{data.query}”
              </h3>
              <span className="card-count">
                {data.synonyms.length} direct
                {data.related_synonyms.length > 0
                  ? ` · ${data.related_synonyms.length} related`
                  : ""}
              </span>
            </div>

            {data.synonyms.length > 0 ? (
              <>
                <div className="mini-label">
                  Same-meaning synonyms (click any word to explore)
                </div>
                <div className="chip-list">
                  {data.synonyms.map((item) => (
                    <button
                      key={item.word}
                      type="button"
                      className="chip emphasis clickable-chip wn-syn-chip"
                      title={`Used in meaning #${item.sense_numbers.join(", #")} (${item.pos_labels.join(", ")})`}
                      onClick={() => handleSelectWord(item.word)}
                    >
                      <span>{item.word}</span>
                      <small>{item.pos_labels.map((p) => p[0]).join("/")}</small>
                    </button>
                  ))}
                </div>
              </>
            ) : (
              <div className="empty-state">
                No direct single-synset synonyms found for this filter
                {data.related_synonyms.length > 0
                  ? " — see closely related synonyms below."
                  : "."}
              </div>
            )}

            {data.related_synonyms.length > 0 && (
              <>
                <div className="mini-label">
                  Closely related adjectives / near-synonyms
                </div>
                <div className="chip-list">
                  {data.related_synonyms.map((item) => (
                    <button
                      key={item.word}
                      type="button"
                      className="chip clickable-chip"
                      onClick={() => handleSelectWord(item.word)}
                    >
                      {item.word}
                    </button>
                  ))}
                </div>
              </>
            )}

            {data.antonyms.length > 0 && (
              <>
                <div className="mini-label">Antonyms (opposite meaning)</div>
                <div className="chip-list">
                  {data.antonyms.map((ant) => (
                    <button
                      key={ant}
                      type="button"
                      className="chip antonym-chip clickable-chip"
                      onClick={() => handleSelectWord(ant)}
                    >
                      {ant}
                    </button>
                  ))}
                </div>
              </>
            )}
          </section>

          {/* Requirement 1: All dictionary meanings / senses */}
          <section className="wn-senses-section">
            <div className="wn-senses-header">
              <div className="mini-label" style={{ margin: 0 }}>
                <Sparkles size={12} style={{ verticalAlign: "-1px", marginRight: 5 }} />
                Dictionary meanings ({data.senses.length} shown
                {data.active_pos !== "all" ? ` · filtered by ${data.active_pos}` : ""})
              </div>
            </div>

            <div className="wn-senses-list">
              {data.senses.map((sense) => (
                <article key={sense.id} className="wn-sense-card">
                  <div className="wn-sense-top">
                    <span className="wn-sense-num">
                      Meaning {String(sense.sense_number).padStart(2, "0")}
                    </span>
                    <span className={`wn-pos-badge ${getPosBadgeClass(sense.pos)}`}>
                      {sense.pos_label}
                    </span>
                    <code className="wn-synset-id">{sense.id}</code>
                  </div>

                  <p className="wn-definition">{sense.definition}</p>

                  {sense.examples.length > 0 && (
                    <ul className="wn-examples">
                      {sense.examples.map((ex, eIdx) => (
                        <li key={eIdx}>“{ex}”</li>
                      ))}
                    </ul>
                  )}

                  {(sense.synonyms.length > 0 ||
                    sense.similar_words.length > 0 ||
                    sense.antonyms.length > 0) && (
                    <div className="wn-sense-relations">
                      {sense.synonyms.length > 0 && (
                        <div className="wn-relation-row">
                          <span className="wn-rel-label">Synonyms</span>
                          <div className="wn-rel-chips">
                            {sense.synonyms.map((syn) => (
                              <button
                                key={syn}
                                type="button"
                                className="chip emphasis clickable-chip wn-mini-chip"
                                onClick={() => handleSelectWord(syn)}
                              >
                                {syn}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {sense.similar_words.length > 0 && (
                        <div className="wn-relation-row">
                          <span className="wn-rel-label">Similar</span>
                          <div className="wn-rel-chips">
                            {sense.similar_words.map((sim) => (
                              <button
                                key={sim}
                                type="button"
                                className="chip clickable-chip wn-mini-chip"
                                onClick={() => handleSelectWord(sim)}
                              >
                                {sim}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}

                      {sense.antonyms.length > 0 && (
                        <div className="wn-relation-row">
                          <span className="wn-rel-label">Antonyms</span>
                          <div className="wn-rel-chips">
                            {sense.antonyms.map((ant) => (
                              <button
                                key={ant}
                                type="button"
                                className="chip antonym-chip clickable-chip wn-mini-chip"
                                onClick={() => handleSelectWord(ant)}
                              >
                                {ant}
                              </button>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  )}
                </article>
              ))}
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
