# AI/NLP Evaluation Report

Generated from the 50-query dataset in `ai_nlp_evaluation_dataset.json` on 2026-12-07 against the live SIRAssist database after the Kannada Bengaluru alias fix.

| Metric | Result |
|---|---:|
| Language classification accuracy | 100% |
| Intent classification accuracy | 100% |
| District entity accuracy | 100% |
| Status entity accuracy | 98% |
| Parameterized query execution success | 100% |
| Average parser time | 2.64 ms |

The run used the deterministic parser and predefined SQL query templates. No external AI API was required. Record-level search accuracy is not claimed because this evaluation does not use a frozen gold-record snapshot. One status expectation remains mismatched: the English query “Show approved volunteers in Bengaluru” contains “approved”, which the parser extracts as an `approved` status while the dataset expected no status entity. Per-language details and the exact generated timestamp are in `ai_nlp_evaluation_results.json`.
