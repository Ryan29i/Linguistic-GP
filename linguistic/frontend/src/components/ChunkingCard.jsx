import React, { useState } from "react";

function getPennTone(tag) {
  if (tag.startsWith("JJ")) return "chunk-tag-adj";
  if (tag.startsWith("NN")) return "chunk-tag-noun";
  if (tag.startsWith("VB")) return "chunk-tag-verb";
  if (tag === "DT" || tag === "PRP$" || tag === "PDT") return "chunk-tag-det";
  return "chunk-tag-other";
}

export default function ChunkingCard({ data, onLookupWord }) {
  const [viewMode, setViewMode] = useState("visual");
  const {
    noun_phrases,
    noun_phrase_details,
    spacy_noun_chunks,
    grammar,
    sentence_trees,
    tree,
  } = data;

  return (
    <section className="result-card wide" id="chunking">
      <div className="card-top">
        <span className="card-number">05</span>
        <h3 className="card-title">Chunking (Noun Phrases)</h3>
        <span className="card-count">{noun_phrases.length} phrases</span>
      </div>

      <div className="mini-label">Extracted noun phrases ({noun_phrases.length})</div>
      {noun_phrase_details && noun_phrase_details.length > 0 ? (
        <div className="np-chip-grid">
          {noun_phrase_details.map((np, idx) => (
            <div key={`${np.text}-${idx}`} className="np-chip">
              <div className="np-chip-text">{np.text}</div>
              <div className="np-chip-tags">
                {np.tokens.map((tok, tIdx) => (
                  <button
                    key={`${tok.word}-${tIdx}`}
                    type="button"
                    className={`mini-token-tag ${getPennTone(tok.tag)}`}
                    title={`Look up "${tok.word}" in WordNet`}
                    onClick={() => /[a-zA-Z]/.test(tok.word) && onLookupWord(tok.word)}
                  >
                    <span>{tok.word}</span>
                    <em>{tok.tag}</em>
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="empty-state">No noun phrases matched this grammar.</div>
      )}

      <div className="chunk-view-header">
        <div className="mini-label">Sentence parse structure</div>
        <div className="segmented-control" role="tablist">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "visual"}
            className={viewMode === "visual" ? "active" : ""}
            onClick={() => setViewMode("visual")}
          >
            Visual tree
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "raw"}
            className={viewMode === "raw" ? "active" : ""}
            onClick={() => setViewMode("raw")}
          >
            Raw NLTK tree
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "spacy"}
            className={viewMode === "spacy" ? "active" : ""}
            onClick={() => setViewMode("spacy")}
          >
            spaCy chunks ({spacy_noun_chunks.length})
          </button>
        </div>
      </div>

      {viewMode === "visual" && (
        <div className="visual-tree-list">
          {sentence_trees.map((sentTree, sIdx) => (
            <div key={sIdx} className="visual-sentence-box">
              <div className="visual-sentence-label">
                S{String(sIdx + 1).padStart(2, "0")}
              </div>
              <div className="visual-nodes">
                {sentTree.nodes.map((node, nIdx) =>
                  node.type === "chunk" ? (
                    <div key={nIdx} className="visual-np-group">
                      <span className="visual-np-badge">{node.label}</span>
                      <div className="visual-np-tokens">
                        {node.tokens.map((tok, tIdx) => (
                          <span
                            key={tIdx}
                            className={`visual-token ${getPennTone(tok.tag)}`}
                          >
                            <strong>{tok.word}</strong>
                            <small>{tok.tag}</small>
                          </span>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <span key={nIdx} className="visual-leaf">
                      <strong>{node.word}</strong>
                      <small>{node.tag}</small>
                    </span>
                  )
                )}
              </div>
            </div>
          ))}
        </div>
      )}

      {viewMode === "raw" && <pre className="tree-output">{tree}</pre>}

      {viewMode === "spacy" && (
        <div className="table-scroll">
          {spacy_noun_chunks.length === 0 ? (
            <div className="empty-state">No dependency noun chunks found.</div>
          ) : (
            <table className="data-table">
              <thead>
                <tr>
                  <th>Noun chunk</th>
                  <th>Head root</th>
                  <th>Root tag</th>
                  <th>Syntactic role</th>
                </tr>
              </thead>
              <tbody>
                {spacy_noun_chunks.map((chunk, idx) => (
                  <tr key={`${chunk.text}-${idx}`}>
                    <td className="word-cell">{chunk.text}</td>
                    <td>{chunk.root}</td>
                    <td>
                      <span className="pos-mini-pill">{chunk.root_tag}</span>
                    </td>
                    <td className="feature-cell">
                      <code>{chunk.dep}</code> · {chunk.dep_description}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      )}

      <div className="mini-label">Regex chunk grammar (fed with spaCy Penn POS tags)</div>
      <pre className="grammar-output">{grammar}</pre>
      <p className="grammar-help">
        <strong>PDT</strong> = predeterminer · <strong>DT/PRP$</strong> = determiner/possessive ·{" "}
        <strong>CD</strong> = cardinal · <strong>RB.*</strong> = adverb ·{" "}
        <strong>JJ.*</strong> = adjective (JJ, JJR, JJS) · <strong>VBG/VBN</strong> = participial
        modifier · <strong>NN.*</strong> = noun (NN, NNS, NNP, NNPS). Parsed per sentence to avoid
        cross-sentence bleed.
      </p>
    </section>
  );
}
