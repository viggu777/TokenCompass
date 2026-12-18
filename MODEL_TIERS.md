# MODEL_TIERS.md — TokenCompass

Task-specific quality tiers for every catalog model. This is the evidence
matrix the cost engine uses to decide which cheaper models may be
recommended for a given task and quality requirement. It lives in code at
`src/lib/catalog/tiers.ts` (catalog `2026-12-18.1`, placements judged
2026-12-18).

Legend: **F** = frontier · **M** = mid · **E** = economy · **NR** = not
recommended · **IE** = insufficient evidence (never recommended).

Eligibility used by the engine:

- `must_stay_frontier` → frontier placements only.
- `good_enough` → frontier or mid placements.
- `cheapest_that_works` → frontier, mid, or economy placements.
- `not_recommended` / `insufficient_evidence` → never eligible as a primary
  recommendation. (Economy models may still appear as the disclosed
  easy-request *routing* cohort; the report labels that assumption.)

## Placements

| Model | Chat | Classif./extraction | Summarisation | Code generation | RAG/Q&A | Agentic multi-step |
|---|---|---|---|---|---|---|
| GPT-6.3 Astra (`gpt-6.3-astra`) | F | F | F | F | F | F |
| GPT-6.1 Terra (`gpt-6.1-terra`) | F | F | F | M | F | M |
| GPT-6 Luna (`gpt-6-luna`) | M | M | M | NR | E | NR |
| Claude Fable 5.2 (`claude-fable-5-2`) | F | F | F | F | F | F |
| Claude Sonnet 5.5 (`claude-sonnet-5-5`) | F | F | F | F | F | M |
| Claude Haiku 5.5 (`claude-haiku-5-5`) | E | M | M | NR | E | NR |
| Gemini 4 Carbon (`gemini-4-carbon`) | F | F | F | F | F | F |
| Gemini Helium (`gemini-helium`) | M | F | F | M | M | M |
| Gemini 3.5 Flash-Lite (`gemini-3.5-flash-lite`) | E | E | E | NR | E | IE |
| Mistral Large 4 (`mistral-large-4-0`) | F | F | F | F | F | F |
| Mistral Small 4 (`mistral-small-4-0-26-03`) | M | M | M | M | M | E |
| Ministral 3 (3B) (`ministral-3-3b-25-12`) | E | E | E | NR | NR | NR |
| DeepSeek V4 Pro (`deepseek-v4-pro`) | M | M | M | F | F | F |
| DeepSeek V4.1 Flash (`deepseek-flash`) | M | M | M | E | M | NR |
| DeepSeek Flash Vision legacy (`deepseek-v4-flash-vision-exp`) | M | M | M | E | M | NR |
| GPT-OSS 120B on Groq (`openai/gpt-oss-120b`) | F | F | M | M | M | E |
| Qwen3.8 27B on Groq, preview (`qwen/qwen3.8-27b`) | IE | E | E | IE | IE | IE |
| GPT-OSS 20B on Groq (`openai/gpt-oss-20b`) | E | E | E | NR | E | NR |

## Evidence basis and judgment notes

Placements were judged on 2026-12-18 from the providers' own positioning in
official documentation, cross-checked against the public LMArena leaderboard
(https://lmarena.ai/leaderboard) as a general capability reference. Specific
benchmark scores/ranks are **not** quoted here because they were not
independently verified per model/task in this pass; placements are therefore
conservative capability-class judgments, and thin-evidence combinations are
marked `insufficient_evidence` instead of being guessed.

- **OpenAI** — https://developers.openai.com/api/docs/pricing (checked
  2026-12-18). The GPT-6 line is priced in clear capability tiers (Astra >
  Sol > Terra > Luna); placements follow that ladder, with Luna held back
  from code/agentic work.
- **Anthropic** — https://platform.claude.com/docs/en/about-claude/models/overview
  (checked 2026-12-18). Anthropic positions Fable 5.2 for "demanding
  reasoning and long-horizon agentic work", Opus 5.5 for "long-running
  agentic coding", Sonnet 5.5 as the speed/intelligence balance, and Haiku
  5.5 explicitly "for classification, extraction, and routing" — which is why
  Haiku is `mid` for classification/summarisation but `economy` for chat/RAG
  and not recommended for code/agentic work.
- **Google Gemini** — https://ai.google.dev/gemini-api/docs/pricing and
  linked model pages (checked 2026-12-18). Google describes Gemini 4 Carbon
  as "our most capable reasoning model… autonomous multi-step agents",
  Helium as best-in-class speed/efficiency for high-volume work (hence
  frontier for classification/summarisation, mid elsewhere), and Flash-Lite
  as the efficiency tier (economy; code not recommended).
- **Mistral** — https://docs.mistral.ai/models/mistral-large-4-0 ,
  https://docs.mistral.ai/models/mistral-small-4-0-26-03 ,
  https://docs.mistral.ai/models/ministral-3-3b-25-12 (checked 2026-12-18).
  Mistral describes Large 4 as unifying instruction, reasoning, and agentic
  capabilities (frontier row), Small 4 as a multimodal mid-tier hybrid, and
  Ministral 3 (3B) as an edge/small model — hence economy placements only,
  and only for simple tasks.
- **DeepSeek** — https://api-docs.deepseek.com/quick_start/pricing/
  (checked 2026-12-18). V4 Pro is DeepSeek's flagship (frontier for
  code/RAG/agentic, mid for conversational tasks); V4.1 Flash is the
  efficiency line. The legacy vision name is the same backend/pricing as
  Flash, so its row mirrors Flash exactly.
- **Groq hosted open-weight** — https://console.groq.com/docs/models
  (checked 2026-12-18). GPT-OSS 120B is OpenAI's flagship open-weight model
  (frontier for chat/classification, mid for code/RAG); GPT-OSS 20B is the
  small open-weight tier (economy, not for code/agentic). Qwen3.8 27B is a
  Groq *preview* model, so almost everything is `insufficient_evidence`
  except simple classification/summarisation at economy level.

## Limitations (stated, not hidden)

- Tiers are per-task judgments from provider positioning plus leaderboard
  presence, **not** measured results on the reader's workload. A `mid`
  placement anywhere means "defensible to try with your own evals", not
  "equivalent quality".
- No per-task benchmark was re-run or independently spot-checked for all
  108 model×task combinations in this pass; where public, task-relevant
  evidence was thin (preview models, small models on hard tasks), the
  placement is `insufficient_evidence`/`not_recommended` rather than a guess.
- Placements expire. Models/providers change tiers faster than prices; this
  matrix must be re-judged whenever the catalog version bumps.
