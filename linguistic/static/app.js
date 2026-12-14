const textarea = document.querySelector("#source-text");
const charCount = document.querySelector("#char-count");
const analyzeButton = document.querySelector("#analyze-button");
const errorMessage = document.querySelector("#error-message");
const resultsHeading = document.querySelector("#results-heading");
const resultsMeta = document.querySelector("#results-meta");
const resultsGrid = document.querySelector("#results-grid");

const examples = [
  "Dr. Lin couldn't believe it! She said, “The quick brown fox is jumping over the lazy dog.”",
  "They refuse to permit us to obtain the refuse permit. A brilliant young scientist discovered a rare glowing mineral.",
  "Elon Musk announced that SpaceX will launch a rocket from Florida on Monday. The players were unbelievably excited."
];
let exampleIndex = 0;

function updateCount() {
  charCount.textContent = `${textarea.value.length.toLocaleString()} / 5,000 characters`;
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function makeCard(number, title, id, count = "", wide = false) {
  const card = element("section", `result-card${wide ? " wide" : ""}`);
  card.id = id;
  const top = element("div", "card-top");
  top.append(element("span", "card-number", number), element("h3", "card-title", title));
  if (count) top.append(element("span", "card-count", count));
  card.append(top);
  return card;
}

function addLabel(parent, text) {
  parent.append(element("div", "mini-label", text));
}

function addChips(parent, values, emphasis = false) {
  const list = element("div", "chip-list");
  if (!values.length) {
    list.append(element("span", "empty-state", "No items found."));
  } else {
    values.forEach(value => list.append(element("span", `chip${emphasis ? " emphasis" : ""}`, value)));
  }
  parent.append(list);
}

function addTable(parent, headers, rows, className = "") {
  const scroll = element("div", `table-scroll${className ? ` ${className}` : ""}`);
  const table = element("table", "data-table");
  const head = document.createElement("thead");
  const headerRow = document.createElement("tr");
  headers.forEach(text => headerRow.append(element("th", "", text)));
  head.append(headerRow);
  table.append(head);
  const body = document.createElement("tbody");
  rows.forEach(row => {
    const tr = document.createElement("tr");
    row.forEach((value, index) => tr.append(element("td", index === 0 ? "word-cell" : index === row.length - 1 && row.length === 3 ? "feature-cell" : "", value)));
    body.append(tr);
  });
  table.append(body);
  scroll.append(table);
  parent.append(scroll);
}

function render(data, inputLength) {
  resultsGrid.replaceChildren();
  resultsHeading.hidden = false;
  resultsMeta.textContent = `${inputLength.toLocaleString()} CHARACTERS · 6 MODULES`;

  const tokenCard = makeCard("01", "Tokenization", "tokenization", `${data.tokenization.words.length} tokens`);
  addLabel(tokenCard, "Sentences");
  const sentences = element("ol", "sentence-list");
  data.tokenization.sentences.forEach(sentence => sentences.append(element("li", "", sentence)));
  tokenCard.append(sentences);
  addLabel(tokenCard, "Word tokens");
  addChips(tokenCard, data.tokenization.words);
  resultsGrid.append(tokenCard);

  const stopCard = makeCard("02", "Stopword removal", "stopwords", `${data.stopwords.filtered.length} kept`);
  addLabel(stopCard, "Filtered words");
  addChips(stopCard, data.stopwords.filtered, true);
  addLabel(stopCard, `${data.stopwords.removed_count} filtered out`);
  resultsGrid.append(stopCard);

  const morphCard = makeCard("03", "Morphology", "morphology", `${data.morphology.length} words`, true);
  addTable(morphCard, ["Word", "Lemma", "Features"], data.morphology.map(row => [row.word, row.lemma, row.features]));
  resultsGrid.append(morphCard);

  const posCard = makeCard("04", "Part of speech", "pos", `${data.pos.length} tags`);
  addTable(posCard, ["Word", "Penn tag"], data.pos.map(row => [row.word, row.tag]));
  resultsGrid.append(posCard);

  const chunkCard = makeCard("05", "Chunking (Noun Phrases)", "chunking", `${data.chunking.noun_phrases.length} phrases`, true);
  addLabel(chunkCard, "Grammar rule");
  chunkCard.append(element("pre", "grammar-output", data.chunking.grammar));
  chunkCard.append(element("p", "grammar-help", "DT = determiner · JJ = adjective · NN.* = noun tags (NN, NNS, NNP, NNPS). The rule matches an optional determiner, zero or more adjectives, then one or more nouns."));
  addLabel(chunkCard, "Parse tree · S = sentence, NP = noun phrase");
  chunkCard.append(element("pre", "tree-output", data.chunking.tree));
  resultsGrid.append(chunkCard);

  const entityCard = makeCard("06", "Named entities", "entities", `${data.entities.length} found`);
  if (!data.entities.length) {
    entityCard.append(element("div", "empty-state", "No named entities detected in this passage."));
  } else {
    data.entities.forEach(entity => {
      const row = element("div", "entity-row");
      const info = element("div", "");
      info.append(element("div", "entity-name", entity.text), element("span", "entity-description", entity.description));
      row.append(info, element("span", "entity-label", entity.label));
      entityCard.append(row);
    });
  }
  resultsGrid.append(entityCard);
}

textarea.addEventListener("input", updateCount);
document.querySelector("#example-button").addEventListener("click", () => {
  textarea.value = examples[exampleIndex % examples.length];
  exampleIndex += 1;
  updateCount();
  textarea.focus();
});

analyzeButton.addEventListener("click", async () => {
  errorMessage.hidden = true;
  errorMessage.textContent = "";
  const input = textarea.value.trim();
  if (!input) {
    errorMessage.textContent = "Enter some text to analyze.";
    errorMessage.hidden = false;
    textarea.focus();
    return;
  }

  analyzeButton.disabled = true;
  analyzeButton.querySelector(".button-label").textContent = "Analyzing…";
  try {
    const response = await fetch("/api/analyze", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ text: input })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Analysis could not be completed.");
    render(data, input.length);
    resultsHeading.scrollIntoView({ behavior: "smooth", block: "start" });
  } catch (error) {
    errorMessage.textContent = error.message || "Could not connect to the analyzer. Is the app running?";
    errorMessage.hidden = false;
  } finally {
    analyzeButton.disabled = false;
    analyzeButton.querySelector(".button-label").textContent = "Analyze text";
  }
});

updateCount();
