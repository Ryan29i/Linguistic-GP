import React, { useMemo } from "react";

function buildHighlightedSegments(text, entities) {
  if (!text || !entities || entities.length === 0) {
    return [{ type: "plain", text }];
  }

  const sorted = [...entities].sort((a, b) => a.start_char - b.start_char);
  const segments = [];
  let cursor = 0;

  sorted.forEach((entity) => {
    if (entity.start_char > cursor) {
      segments.push({ type: "plain", text: text.slice(cursor, entity.start_char) });
    }
    if (entity.start_char >= cursor) {
      segments.push({ type: "entity", entity });
      cursor = entity.end_char;
    }
  });

  if (cursor < text.length) {
    segments.push({ type: "plain", text: text.slice(cursor) });
  }

  return segments;
}

export default function EntitiesCard({ text, entities, onLookupWord }) {
  const segments = useMemo(
    () => buildHighlightedSegments(text, entities),
    [text, entities]
  );

  return (
    <section className="result-card wide" id="entities">
      <div className="card-top">
        <span className="card-number">06</span>
        <h3 className="card-title">Named entities</h3>
        <span className="card-count">{entities.length} found</span>
      </div>

      {entities.length === 0 ? (
        <div className="empty-state">
          No named entities detected in this passage.
        </div>
      ) : (
        <div className="entity-layout">
          <div>
            <div className="mini-label">Highlighted passage</div>
            <div className="entity-passage">
              {segments.map((seg, idx) =>
                seg.type === "entity" ? (
                  <mark key={idx} className="entity-mark" title={seg.entity.description}>
                    <span>{seg.entity.text}</span>
                    <em>{seg.entity.label}</em>
                  </mark>
                ) : (
                  <React.Fragment key={idx}>{seg.text}</React.Fragment>
                )
              )}
            </div>
          </div>

          <div>
            <div className="mini-label">Detected entities</div>
            <div className="entity-list">
              {entities.map((entity, idx) => (
                <div key={`${entity.text}-${idx}`} className="entity-row">
                  <div>
                    <button
                      type="button"
                      className="entity-name word-link"
                      title={`Look up "${entity.text}" in WordNet`}
                      onClick={() => onLookupWord(entity.text)}
                    >
                      {entity.text}
                    </button>
                    <span className="entity-description">
                      {entity.description}
                    </span>
                  </div>
                  <span className="entity-label">{entity.label}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
