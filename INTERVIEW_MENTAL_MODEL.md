# My Mental Model — "Are the Campaigns Working?"

> **Personal understanding note (for my interview prep only).**
> This file is *not* part of the submission evaluator and is *not* inside
> `code.zip`. The evaluator in `code/evaluation/evaluation.md` is unchanged.
> Everything below is how I explain the problem and my solution in simple words.

---

## 1. The problem in one line

> 500 times, a client asks: *"Here is my money. Which ad, in which place,
> should I fund — and what should I test or fix next?"*
> I must answer with proof, inside their budget, without breaking their limit.

That is all. Everything else is details to stop me from giving a confident wrong answer.

---

## 2. The shop-owner analogy (remember this, forget the jargon)

Imagine you own a shop chain in many cities. You have posters and short videos.
Some posters get many looks but nobody buys. Another gets fewer looks but many
real purchases. A third city's results are still coming.

| Problem word | Shop analogy | Simple meaning |
|---|---|---|
| Client / campaign | One shop owner with many shops | 30 owners, each with its own goal |
| Ad / ad variant | Two different posters for the same product | Same product, different photo / words / video opening |
| Scope | A city + audience where I am *allowed* to sell | Not every city is allowed for every question |
| Delivery | Where the poster actually hung, and for whom | City, language, phone type, date |
| Primary metric | The owner's **main goal** | Cheapest fulfilled order, **or** most profit, **or** most confirmed orders |
| Secondary limit | The owner's **safety rule** | "Cheap is fine, but returns must stay ≤ 8%" |
| Budget + caps | Wallet limits | Total money, per-city limit, per-ad limit — never cross any of them |
| `as_of` date | "Today" for this question | Never use a report dated after today — that is future news |
| Creative tags | What is *inside* the poster/video | A face, the first 3 seconds, the words "Order now" |
| Peer ad | A competitor's poster I can look at for ideas | Idea only — not proof it will work for me |
| A/B test | Try poster A vs poster B in the *same* city, same offer | Change **one** thing, or you don't know what worked |
| Unallocated budget | Money I deliberately keep in my pocket | "No good option — spending would waste it" |

**The one sentence to remember:**
> **Where** to spend = delivery data. **What** to fix/test = creative details.
> **Whether** to spend = primary goal **plus** secondary limit, by today's date.

---

## 3. Full mental-model graph

```mermaid
flowchart TD
    Q["500 client questions<br/>marketing_requests.csv<br/>budget + goal + limit + as_of date"]
    B["Campaign brief<br/>30 briefs — what 'success' means"]
    S["Allowed places<br/>case_scopes: eligible city / audience / placement"]
    D["Delivery report<br/>where each ad actually ran<br/>impressions · clicks · spend"]
    O["Outcome report<br/>real results: fulfilled orders,<br/>confirmed downloads, profit"]
    Sec["Guardrail report<br/>returns · uninstalls · cancellations"]
    L["Wallet limits<br/>scope cap · ad limit · shared cap"]
    C["Creative<br/>photo / copy / video<br/>+ what happens second-by-second"]
    AB["Past A/B tests<br/>A vs B, same audience"]

    Q --> S & B
    S --> D
    D -- join by ad_id + delivery id --> O
    D --> Sec
    C --> D

    O --> RANK["Rank candidates<br/>only by the MAIN goal"]
    Sec --> GUARD["Remove anyone breaking<br/>the safety limit"]
    L --> GUARD
    RANK --> FUND["Fund greedily<br/>best first, stop at every cap"]
    GUARD --> FUND
    FUND --> LEFT["Money left over?<br/>Keep it unallocated —<br/>do not force-spend it"]
    AB --> NEXT["What to test / fix next<br/>change ONE thing, hold rest same"]
    C --> NEXT
    FUND --> OUT["One plan per question<br/>output.csv: 8 columns"]
    NEXT --> OUT
    LEFT --> OUT
    OUT --> CHECK["Independent checker (evaluator)<br/>500/500 PASS"]
```

Same picture as a 6-box story:

```text
QUESTION ──► ALLOWED? ──► WHAT HAPPENED BY TODAY? ──► BEST + SAFE? ──► FUND WITHIN CAPS ──► KEEP LEFTOVER
                │                │                          │                    │
           brief + scopes   delivery→outcome→guardrail   main goal       wallet limits
                                                          + limit check
   Creative detail / past A-B test ──────────────────────► "what to fix or test next" ──► same plan
```

**How to read it in an interview:** walk left to right. Each arrow is a place
where a lazy answer goes wrong (wrong city, future data, clicks instead of
orders, breaking the safety limit, overspending, forced spending).

---

## 4. The 8 output columns, in plain English

One row per question (`case_id`). Think of it as a receipt:

| Column | Plain English | Ask yourself |
|---|---|---|
| `allocations_json` | "I fund *this poster*, in *this city*, with *this much money*" | Is it eligible there? |
| `unallocated_budget_usd` | "Money I keep in my pocket, and **why**" | Left after caps / nothing safe? |
| `decision_metrics_json` | The scoreboard: main goal + guardrail, per candidate | Confirmed, pending, or unavailable? |
| `creative_recommendations_json` | "Keep this / fix this part of the poster" | Exact words / timestamp cited? |
| `comparisons_json` | Past A-vs-B result, **or** the next test I propose | One thing changed, rest fixed? |
| `evidence_refs_json` | Receipts: "this claim comes from *that* report" | Can anyone re-check me? |
| `rationale` | The 3-line story: goal + budget + limit | Does it match the numbers above? |

Status words (do not mix these up):
`confirmed` = settled · `pending` = still coming (`null`, **not** 0) ·
`unavailable` = no usable number · `partial_window` = only part counted ·
`projected` = a forecast, labelled as such.

---

## 5. What I built — the solution in 7 steps

```text
1. READ THE QUESTION      brief + goal + limit + budget + as_of + allowed scopes
2. JOIN THE EVIDENCE      delivery ──ad_id──► ads ──delivery id──► outcome & guardrail reports
3. CUT OFF THE FUTURE     keep only reports available by as_of
4. SCORE + GUARDRAIL      rank by main goal only; drop guardrail failures & ineligible ads
5. FUND WITHIN THE WALLET greedy best-first, respecting scope cap, ad limit, shared cap
6. EXPLAIN + NEXT STEP    creative fix / A-B test with cost+deadline, evidence receipts
7. CHECK MY OWN WORK      independent evaluator re-opens every plan and gives PASS/FAIL
```

Special questions get special handling (this is where most marks hide):

- **"Run X first, then Y"** → sequential funding order (`intent.ts`).
- **"This fixed bundle costs $A in city 1 and $B in city 2"** → fund exactly those
  stated amounts if eligible (`allocator.ts: parseFixedOptions`).
- **"Put the whole budget on the alternative"** → full-budget alternative mode.
- **"A test costs $X per arm"** → cost *both* arms + fees, compare with money
  left *after* rollout; deadline ⇒ delivery + reporting must fit in time.
  Test money is **never** counted as rollout spend.

### Why hybrid? (the core design decision)

> **A calculator decides the money. A writer only explains it.**

1. **Deterministic core** (`code/src/domain/`) — pure rules compute every
   allocation, metric, cap and eligibility decision. Same input ⇒ same money,
   every time. This is the accountant.
2. **Optional Gemini writer** (`code/src/gemini/client.ts`) — may only reword
   the rationale / creative / comparison text from a finished draft. It
   **cannot** change an ad ID, a number, or an amount. Output is schema-checked;
   any failure ⇒ keep the deterministic draft. No API key / `--offline` ⇒
   identical allocations, zero AI calls. This is the writer nephew.
3. **Independent evaluator** (`code/src/validate.ts`) — a second person who
   re-checks evidence, arithmetic, caps and test design *after* the plan is
   written. It never writes the plan itself.

Why not "one big clever AI does everything"? Because money + limits + dates
must be *exactly* right, auditable, and reproducible. An LLM poet must never
hold the wallet. (Also: free-tier Gemini hit its daily quota at ~case 482 —
the run still finished 500/500 because failures fall back to the draft.)

---

## 6. The traps — what the problem is really testing

| # | Trap | Wrong answer sounds like | Right move |
|---|---|---|---|
| 1 | Most clicks ≠ best | "Fund the most-clicked ad" | Rank by the client's *main* goal (fulfilled orders / profit), clicks are only the first funnel step |
| 2 | Future news | Using a report published after `as_of` | Cutoff first, always |
| 3 | Guardrail ignored | "Cheapest, fund it!" (but returns = 12% > 8%) | A guardrail failure is **never funded**, however cheap |
| 4 | Pending = 0 | "0 uninstalls — perfectly safe" | Pending is `null` — unknown, not zero |
| 5 | Wallet overflow | Funding past a scope/ad/shared cap | Cap = minimum of all applicable limits |
| 6 | Forced spending | "Budget must be fully spent" | Leave unsupported money unallocated and explain |
| 7 | Many changes, one credit | "The new headline caused +20%" (photo, offer *and* headline all changed) | Credit one element only if the comparison isolated it |
| 8 | Peer ≠ proof | "Competitor's demo worked, fund ours" | Peer = idea for a test; benchmark only if goal/audience/window match |
| 9 | Test double-counting | Spending test cost *and* rollout from same dollar | Test cost vs money left after rollout; `unallocated` counts rollout alone |
| 10 | Wrong language check | "Spanish ad performed badly" (audience wasn't Spanish-speaking) | Check copy language **and** audience language setting |
| 11 | Hand-editing `output.csv` | Patching one bad row | Forbidden — fix the code, rerun the whole run |
| 12 | Vague creative claim | "Improve the video" | Cite the exact timestamp / image detail / line of copy |

---

## 7. Worked example (30-second version)

> *"Starbucks-style sample: two ads in Boston. Video ad is cheaper — $6 per
> fulfilled order — but uninstalls are 12%, above the client's 10% limit.
> Text-only ad costs $9 but uninstalls are 4%."*

My answer: **fund the text ad** (safe), explain the video failed the guardrail,
and propose a Seattle A/B test: *current opening* vs *order-ahead shot first*,
everything else fixed, switch only if cost falls **and** uninstalls stay ≤ 10%
after both arms settle. That one example contains the whole method:
main goal **and** guardrail, past test used as evidence, next test designed so
its result would actually change my mind.

---

## 8. My results — numbers I can quote

| Fact | Value |
|---|---|
| Scored questions answered | **500 / 500** (`output.csv`, one row each) |
| Worked samples matched | **37 / 37** allocations + decision metrics |
| Independent evaluator | **500 PASS / 0 warn / 0 fail** |
| Goals mix | cost-per-outcome 418 · net-value 52 · max-confirmed-outcomes 30 |
| Money across all questions | $70,136 budget → **$61,451 allocated, $8,685 held** |
| Questions where I fund nothing | 11 (nothing eligible/safe — correctly left unallocated) |
| AI usage (final run) | 482 calls · 1,002,435 tokens · ~2,005/question · **$0** (free tier; 475 cached, 18 quota-fallbacks, allocations unchanged) |
| Offline rerun | `--offline` ⇒ **identical** allocations & metrics, 0 AI calls |

Honest limits I will admit if asked: allocations are fully deterministic, but
the optional AI *wording* varies slightly (temperature 0.2); the fixed-bundle
parser follows the exact numbers stated in each question; creative credit is
only claimed where a comparison isolates one element.

---

## 9. DO / DO NOT — for me, and for any agent like mine

### ✅ DO

- **Do** start from the brief: main goal, guardrail limit, budget, `as_of`, deadline.
- **Do** fund only eligible scopes/ads, only with evidence available by `as_of`.
- **Do** judge every comparison on **both** metrics (main goal + guardrail).
- **Do** respect *every* cap: total budget, scope cap, ad limit, shared cap.
- **Do** keep leftover money unallocated and say what evidence would change the plan.
- **Do** cite receipts (`evidence_refs_json`) for every claim; quote the exact
  timestamp / image detail / copy line behind a creative idea.
- **Do** design tests that change **one** thing, hold audience/offer/placement/spend
  fixed, and state in advance which result would change the decision.
- **Do** cost both test arms + fees against post-rollout money, and check the
  result can settle before any deadline.
- **Do** keep pending as `null`; label forecasts as forecasts.
- **Do** let code compute money and a checker re-verify it; fix code and rerun.

### ❌ DO NOT

- **Do not** fund by clicks, impressions, or "latest deck says so" — climb the
  funnel to the client's qualifying outcome.
- **Do not** use future reports, peer results, or other clients' scopes as proof.
- **Do not** break the guardrail for a cheaper main metric — ever.
- **Do not** guess missing numbers, treat pending as 0, or invent a creative detail.
- **Do not** credit one element when several things changed at once.
- **Do not** double-count test money inside rollout allocations.
- **Do not** force-spend the budget, hand-edit `output.csv`, or patch single rows.
- **Do not** let the AI writer touch IDs, amounts, metrics, or caps.
- **Do not** store secrets/keys in any submission file.

---

## 10. Interview cheat sheet

**30-second pitch:**
> "Each of the 500 requests is a mini budget decision. My agent reads the
> brief, joins delivery to real outcomes using only reports available by the
> request's date, ranks ads by the client's main goal, removes anything
> breaking their safety limit or any money cap, then funds greedily and leaves
> unsupported money unallocated. It proposes one-change A/B tests with costs
> and deadlines, cites a receipt for every claim, and a separate evaluator
> re-checks all 500 plans — 500 PASS, and the 37 worked samples match exactly.
> An optional AI only rewrites the explanation; it can never move money."

**Likely questions → short answers:**

1. *Why not just use an LLM for everything?* — Money, dates and caps must be
   exact and reproducible; the LLM only words the explanation, schema-checked,
   with deterministic fallback (quota failures changed zero allocations).
2. *Why leave money unallocated?* — Spending on ineligible/unsafe/unsupported
   options wastes the client's money; the brief explicitly allows holding it.
3. *How do you handle a test that needs money?* — Cost both arms + fees vs.
   money left after rollout; report `fits_budget` / `fits_deadline`.
4. *When can you credit a creative element?* — Only when the comparison varied
   that element alone; otherwise compare the full ads and propose a clean test.
5. *What stops hallucinated evidence?* — Evidence IDs must belong to the case;
   evaluator rejects unknown/out-of-scope citations; metrics must reconcile.
6. *How do you know you're right?* — 37/37 worked samples + a 500/500
   independent evaluator + offline rerun producing identical money decisions.
7. *Weakest point?* — AI wording is the only nondeterministic part (removable
   with `--offline`); question-specific parsing (bundles, sequences) is
   deliberately narrow so it never invents terms the client didn't state.

---

## 11. Where things live

| Piece | File |
|---|---|
| Problem | [problem_statement.md](problem_statement.md) · field guide: [dataset/output_json.md](dataset/output_json.md) |
| Run everything | [code/src/index.ts](code/src/index.ts) · `npm run run` / `--offline` |
| Load all data | [code/src/data/loader.ts](code/src/data/loader.ts) |
| Metrics + candidates | [code/src/domain/metrics.ts](code/src/domain/metrics.ts) |
| Money decisions | [code/src/domain/allocator.ts](code/src/domain/allocator.ts) |
| Intent (sequence / bundle) | [code/src/domain/intent.ts](code/src/domain/intent.ts) |
| Plan + creative + tests | [code/src/domain/plan-builder.ts](code/src/domain/plan-builder.ts) |
| AI writer (wording only) | [code/src/gemini/client.ts](code/src/gemini/client.ts) |
| Independent checker | [code/src/validate.ts](code/src/validate.ts) · results in [code/evaluation/evaluation.md](code/evaluation/evaluation.md) |
| Cost report | [code/evaluation/usage_report.md](code/evaluation/usage_report.md) |
| This note / dev log | this file · [log.txt](log.txt) |

**One-line memory hook:** *Eligible place → real outcome by today → best main
goal that passes the guardrail → inside every wallet cap → leftover stays in
the pocket → one-change test next, with receipts.*
