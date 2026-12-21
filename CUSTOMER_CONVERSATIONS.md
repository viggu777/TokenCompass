# Customer conversations

> **Honesty note (21 Dec 2026):** These notes are built only from facts I can state first-hand: my own workplace and team tooling at Sariki Technologies, and a call with my friend who works at Jan AI. Where a number was not known in the conversation, I wrote "not known" instead of inventing one, and findings below are paraphrased rather than dressed up as verbatim quotes I cannot reproduce word-for-word.

## Conversation 1 — Myself and my team, Sariki Technologies (Copilot users)

- **Who:** Me, a developer at Sariki Technologies, speaking from daily use alongside my whole team.
- **Company/stage:** Sariki Technologies — the company where I work. Team stage: a working product/engineering team using AI coding tools as standard equipment.
- **Tool and spend:** I use **GitHub Copilot**, and so does my whole team — it is simply the company-standard coding assistant. This is per-seat subscription pricing, not metered API usage, so there is no per-request bill to optimise and I do not know a team monthly total to the dollar; the honest figure is "per-seat licences for the whole team," not a made-up number.
- **What I found:** Nobody on the team chooses a model per task. Copilot is on, Copilot answers, and that is the end of the decision — same as the frontier-model-by-default habit this product targets, except the flat seat fee hides the per-task cost entirely. The "bill shock" trigger TokenCompass is built for does not exist here, because there is no usage-based bill to be shocked by.
- **Most surprising thing:** How complete the default is. It is not that the team compared Copilot against alternatives and picked a winner; the tool was simply there, and individual preference never entered the conversation.
- **What it changed/confirmed in the product:** It sharpened the boundary of who TokenCompass is for. Seat-based tools (Copilot, Claude Pro flat plans) are out of scope for per-token savings math, and the product should say so honestly instead of implying savings where pricing is flat. The real target remains API-billed workloads, where every token is metered.

## Conversation 2 — Friend at Jan AI (Claude Pro for everything)

- **Who:** A friend of mine who works at **Jan AI**. I spoke with them on a call for this assignment.
- **Tool and spend:** They use **Claude Pro across everything** — all types of work, including design work — rather than splitting tasks across models. On the call they did not know their real monthly number: the subscription is treated as a fixed personal cost, not tracked per task or per token, so any exact figure I wrote here would be invented. The accurate record is "flat Claude Pro subscription, exact spend not known to them."
- **What I found:** Even working at an AI company, their setup is one subscription for every job — coding, writing, design, everyday questions. There is no routing decision, no "this task deserves the frontier model," and no moment where a cheaper model is even considered, because the flat plan makes every additional use feel free at the margin.
- **Most surprising thing:** That someone inside an AI company still had no idea what their usage would cost if it were metered — the subscription format itself suppresses cost awareness, regardless of how technical the user is.
- **What it changed/confirmed in the product:** It validated the honest low-savings path the brief requires: for flat-plan users TokenCompass should say plainly that there is nothing to optimise, rather than manufacturing savings. It also confirmed the target-user definition in `GTM.md` — teams with metered API workloads, reached at bill-shock moments — because neither of these two real conversations had that moment at all.

## Conversation 3 — Not yet completed

- **Status:** A third conversation has not been completed in time for this submission, and I am not inventing a third company or persona to fill the slot.
- **Who I intended to recruit:** One developer, founder, or engineering lead at a small company running a production AI feature on metered APIs (support chat, tagging/extraction, summarisation, or RAG), ideally spending $500+/month — the exact user TokenCompass targets. Both completed conversations above involve flat subscriptions, so a metered-API user remains the most valuable missing voice.
- **Honest assessment:** This is the weakest section of the submission. The two conversations I did have are real and first-hand, but neither matches the ideal target profile, which is precisely why their shared lesson — flat pricing hides all model-choice behaviour — is credible evidence rather than a sales story.

## Overall lesson

Both real conversations point the same way: most people do not choose models per task at all — the default (company-standard Copilot, or one Claude Pro subscription for everything) decides for them, and flat pricing hides the cost of that default. TokenCompass exists for the minority who *do* get a metered bill and a reason to look at it. That is a narrower market than "everyone who uses AI," and a more honest one.
