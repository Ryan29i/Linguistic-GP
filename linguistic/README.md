# Linguistic Lab

A small web interface for exploring six NLP analyses from the supplied NLTK and spaCy example: tokenization, stopword removal, morphological analysis, POS tagging, noun phrase chunking, and named entity recognition.

## Run locally

```bash
python -m venv .venv
source .venv/bin/activate
pip install -r requirements.txt
python -m spacy download en_core_web_sm
python app.py
```

Open <http://127.0.0.1:5000>. The first analysis downloads the NLTK tokenizer, stopword, and tagger data if they are not already installed. Input is limited to 5,000 characters.
