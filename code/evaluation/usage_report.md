# Token usage and cost report

Final full-dataset run that produced the submitted `output.csv`
(`.run/run.json`): 2026-12-12T17:12:43.721Z to 2026-12-12T17:14:20.571Z, 500 requests.

| Item | Value |
| --- | --- |
| Provider | Google (Gemini API) |
| Model | gemini-3.5-flash-lite |
| Requests in run | 500 |
| Model calls | 482 |
| Input tokens | 888,588 |
| Output tokens | 113,847 |
| Total tokens | 1,002,435 |
| Average total tokens per request | 2,004.9 |
| Cache hits (included in calls above) | 475 |
| Live (non-cache) calls | 7 |
| Failed calls (429 daily-quota; deterministic draft used) | 18 |
| Estimated total cost | $0.00 (free tier) |
| Estimated cost per request | $0.00 |

## Notes

- Allocations, decision metrics, caps, and eligibility are computed by the deterministic core; the model only rewrites rationale/creative/comparison wording from a supplied draft (schema-validated, deterministic fallback on failure). A deterministic-only rerun (`--offline`, 0 calls) produced identical allocations and decision metrics for all 500 cases.
- The first AI pass enriched cases until the free-tier daily quota returned HTTP 429 at about case 482. Responses are cached by prompt hash, so the final run served 475 cases from cache (tokens counted above are the cached calls' original usage) and 18 cases fell back to the deterministic draft after quota failures. Those 18 case IDs are the `enrichment failed` warnings in the run log.
- Development sample runs additionally validated allocations and decision metrics against the 37 worked samples (37/37); sample-run usage is not part of this final-run report.
