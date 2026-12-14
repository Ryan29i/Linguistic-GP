# Linguistic Lab (React + Flask)

NLP workspace: tokenization, stopwords, morphology, POS tagging, NP chunking, NER, plus a **WordNet** dictionary (all meanings + synonyms).

## Run
```powershell
python -m venv .venv
.\.venv\Scripts\pip install -r requirements.txt
.\.venv\Scripts\python -m spacy download en_core_web_sm
cd frontend; npm install; npm run build; cd ..
.\.venv\Scripts\python app.py      # http://127.0.0.1:5000
```
Dev mode: run `python app.py` and `npm run dev` (port 5173, proxies /api).
Tests: `python -m pytest`

## Logic fixes
- POS tags now come from spaCy's contextual tagger (NLTK's flat tagger mislabelled adjectives as nouns).
- Chunking runs per sentence, accepts DT/PRP$/CD, adverb+adjective (JJ/JJR/JJS) and participles (VBG/VBN).
- Stopwords handle contractions (`n't`), exclude punctuation from counts.
