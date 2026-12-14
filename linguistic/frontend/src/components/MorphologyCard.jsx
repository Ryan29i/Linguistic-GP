import React, { useState } from "react";

export default function MorphologyCard({ data, onLookupWord }) {
  const [showPunct, setShowPunct] = useState(false);

  const visibleRows = showPunct ? data : data.filter((row) => !row.is_punct);

  return (
    <section className="result-card wide" id="morphology">
      <div className="card-top">
        <span className="card-number">03</span>
        <h3 className="card-title">Morphology</h3>
        <label className="card-toggle">
          <input
            type="checkbox"
            checked={showPunct}
            onChange={(e) => setShowPunct(e.target.checked)}
          />
          <span>Punctuation</span>
        </label>
        <span className="card-count">{visibleRows.length} tokens</span>
      </div>

      <div className="table-scroll">
        <table className="data-table">
          <thead>
            <tr>
              <th>Word</th>
              <th>Lemma</th>
              <th>POS</th>
              <th>Features</th>
            </tr>
          </thead>
          <tbody>
            {visibleRows.map((row, idx) => (
              <tr key={`${row.word}-${idx}`}>
                <td className="word-cell">
                  {!row.is_punct && /[a-zA-Z]/.test(row.word) ? (
                    <button
                      type="button"
                      className="word-link"
                      title={`Look up "${row.lemma}" in WordNet`}
                      onClick={() => onLookupWord(row.lemma || row.word)}
                    >
                      {row.word}
                    </button>
                  ) : (
                    row.word
                  )}
                </td>
                <td>{row.lemma}</td>
                <td>
                  <span className="pos-mini-pill">{row.pos}</span>
                </td>
                <td className="feature-cell">
                  {row.feature_list && row.feature_list.length > 0 ? (
                    <div className="feature-pills">
                      {row.feature_list.map((feat) => (
                        <span key={feat} className="feature-pill">
                          {feat}
                        </span>
                      ))}
                    </div>
                  ) : (
                    "—"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}
