> **Optional.** The study no longer depends on reading cases by hand. The main method is now [`../pipeline`](../pipeline/README.md). This tool still works if you ever want to check some reviews yourself. It now asks twelve questions, not the longer list described below, and answers saved with the longer list carry over.

# Study tools

Tools for coding published domestic homicide reviews by hand, then testing how reliably AI reads the same reports. Nothing here is a finding.

## Start

```
cd research/study
python3 download.py UK-01     # one report, or leave out the code to get all 12
                              # if it fails, the tool lets you add a PDF by hand
python3 annotate.py           # opens the tool in your browser
```

These two steps need only Python 3.9 or later. Your answers, notes and the PDFs are kept in `~/repeat-signal-private`, outside this repository. Each lock also saves a backup there. Copy that folder somewhere safe now and then.

## Files

| File | What it does |
| --- | --- |
| `CODEBOOK.md` | Every question and its definition, generated from `codebook.py` |
| `sample.csv` | The draw, including every skipped report and why |
| `annotate.py`, `annotate.html`, `store.py` | The private annotation tool |
| `ai.py` | Prompts, AI extraction and a keyword baseline (needs `pip install pypdf`) |
| `evaluate.py` | Scores AI answers against locked human answers |

## Sample

The frame is all 699 reviews in the UK [Domestic Homicide Review Library](https://homicide-review.homeoffice.gov.uk/) on 26 December 2026. Eight reviews read during feasibility were removed first. The other 691 were ordered by the SHA-256 hash of `repeat-signal-pilot-2026|<document id>`, and taken in that order. SHA-256 of the sorted, newline-joined frame IDs: `829a521c8edfa8b36c9cfe5af800fdd54681667efeef59cffbd01f9e3e526b73`.

A report is eligible when the library lists it as an intimate partner homicide and not a suicide, it is the full overview report, and the victim was 18 or older. The last two rules were added after opening the first drawn reports to check their type and length, and before anyone coded a case.

## Rules the tool enforces

- AI answers stay hidden until your own answers are locked.
- Locked answers never change. A later correction is stored beside the original, with a reason.
- Three cases, chosen by hash, are coded twice at least 14 days apart. Their AI answers stay hidden until the second lock.
- Yes and no need a page number. Silence is never a no.
- The tool answers only this computer. CSV exports leave out notes and quotes.

## Limits

One person codes the cases, so there is no measure of agreement between reviewers. Coding a case twice measures consistency, not correctness. Reviews that were never published, or were published only as summaries, are missing.

## Tests

`python3 -m pytest tests`
