# The document pipeline

Collects published domestic homicide reviews, reads them, answers eleven fixed questions with a quote and page for each, checks every quote, and scores the answers against labels the UK Home Office assigned by hand. It costs nothing to run.

```bash
pip3 install scikit-learn pytest
python3 run.py all        # allow about half an hour the first time, mostly downloading
python3 run.py verify     # does your run match the website?
python3 -m pytest -q tests
```

You also need Node, which the website uses anyway. PDFs, text, and the database stay in `~/repeat-signal-private/library`, outside this repository, because the reviews describe real people. The site gets totals (`frontend/data/study/results.json`) and one anonymous row of labels per review, with no id, title, place, or date (`records.json`).

| File | What it does |
|---|---|
| `library.py` | Collects labels and PDFs, and stops if the library's page has changed |
| `text.mjs` | PDF to text, page by page |
| `codes.py` | The questions, their patterns, and which label each is scored against |
| `rules.py` | Finds evidence. Skips glossaries, recommendations, and questions the panel only planned to ask |
| `checks.py` | Looks for every quote on its page. Shares no code with `rules.py` |
| `learn.py` | A second reader: word counts and logistic regression |
| `score.py` | The fixed split, precision, recall, kappa, bootstrap and Wilson intervals |
| `db.py` | SQLite schema, constraints, and six data-quality rules that stop the run |
| `report.py` | SQL to totals |
| `records.py` | One anonymous entry per review, for the marks on the site |
| `ask.py` | A language model as a third reader, with two prompts. **Never run**, and it won't send anything without a key, a model, and `--yes` |

## What "right" means here

- **The quote check** shows that words are on a page. It doesn't show they answer the question.
- **Agreement between readers** shows two methods reached the same answer. They can share a mistake.
- **Accuracy** is reported only for the seven questions with a Home Office label, on reviews held out before any rule was tested. The labels are human but not perfect.
- **Four questions have no label**, so they have no accuracy. The site reports them as counts of matching sentences.

## How the published run was made

On December 27, 2026, this code read 453 reviews inside a browser with Python compiled for the web, because the machine it was developed on couldn't reach the library directly. The file hashes matched the ones here, and the results file matched by hash too. The rules for the seven scored questions were committed (`bb93798`) before the held-out reviews were scored. Afterward one fix was made to an unscored question, where "one hundred and twenty" was read as 20, and two question names were reworded.

`run.py collect` and `run.py download` haven't been run against the live library from an ordinary computer yet. `run.py verify` lists any differences.
