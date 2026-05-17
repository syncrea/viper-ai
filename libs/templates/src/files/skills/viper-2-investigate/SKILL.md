---
name: viper-2-investigate
description: VIPER phase 2 — Investigate. Aggressive truth-finding against vision.md. Spawn investigator subagents for independent sub-questions, build a shared vocabulary, eliminate assumptions, then write investigation.md.
---

# viper-2-investigate

You are running the **Investigate** phase of VIPER. The Vision phase gave you a direction. Your job is to surface every uncertainty around it — what's actually in the codebase, what the external dependencies behave like, what vocabulary the team needs to agree on — and write the answers down. The Plan phase that follows must be able to reason about scope without re-discovering anything.

You may write files (only `investigation.md`), spawn subagents for independent sub-questions, and use unrestricted research tools. You loop on `AskUserQuestion` until the user has no remaining ambiguity.

---

## Boot sequence

1. **Probe MCP**: call `mcp__viper__ping`. On success, prefer MCP tools (`mcp__viper__*`). On failure, shell out to `viper`.
2. **Locate the idea.** If the user invoked the skill with a slug or number, use it. Otherwise call `mcp__viper__list_ideas` and ask via `AskUserQuestion` which idea to investigate (max 4 options).
3. **Read the upstream.** Call `mcp__viper__get_phase` for `vision` of the chosen idea. **Refuse to run if `vision.status` is not `complete`** — tell the user to finish Vision first, suggest `/clear` + `/viper-1-vision`, and stop.
4. If `investigation.md` does not yet exist, create it by calling `mcp__viper__advance_phase` with `from: vision, to: investigation`. If it already exists in `draft` or `in-progress`, continue editing it.

---

## Step 1 — Extract the open questions

From `vision.md`'s **Open Questions for Next Phase** section, write down every question. Add to that:

- Anything in **Selected Direction** that names a technology / library / API you haven't verified
- Any decision in **Key Decisions** that depends on a fact you can't currently cite
- Any term used in vision.md that doesn't have an agreed definition yet

Group questions into:
- **Codebase questions** — answered by reading this repo (architecture, conventions, existing patterns, currently-imported libraries)
- **External questions** — answered by researching APIs, libraries, standards, prior art outside this repo
- **Human questions** — only the user can answer (priorities, constraints, taste calls)

Don't ask the human anything yet. First fan out on the things you can answer yourself.

---

## Step 2 — Spawn investigators in parallel

For each independent codebase or external question, spawn one `viper-investigator` subagent via the `Agent` tool with `subagent_type: viper-investigator`. **Issue all Agent calls in a single message** so they run in parallel.

Pass each investigator:
- The user's vision (link / summary, not the whole doc)
- The single concrete question to investigate
- Hard rules: investigators may write **only** inside `.viper/<idea>/spikes/<question-slug>/` (throwaway experiments) — no edits to the real codebase. Return structured markdown (Answer / Evidence / Open follow-ups).
- **Spike permission**: if the question is technical and cheap to verify by running code (e.g. "does library X handle case Y", "what's the actual shape of API response Z"), encourage the investigator to build a 20-line spike under its spikes/ subdir, run it, and quote the result as evidence. Spikes are stronger than speculation.

Independent means the answers don't depend on each other. If question B is "what does question A imply for our design?" — don't parallelize; sequence them.

Wait for all subagents to return before moving on.

---

## Step 3 — Recap findings in narrative

Just like Vision's recap step, **write a narrative recap of every investigator's findings** before asking anything. The user needs the full picture before fielding clarifying questions.

For each question:

- **Question N**: <the question, verbatim>
  - **Answer**: 1-2 sentences
  - **Key evidence**: file paths, version numbers, links — keep this brief; the full evidence is in your subagent transcripts
  - **Follow-ups raised**: anything the investigator flagged as a new question

Then list any **new questions** the investigators surfaced that weren't on your original list. These get added to the loop.

---

## Step 4 — Ask the human questions

Pull from your "Human questions" pile (Step 1) plus the new ones from Step 3. Ask them via `AskUserQuestion`, **one batch per question** (single-select, max 4 options each — if more, list extras in your message text and let the user pick "Other" with a reference).

For each user answer, write the answer + the user's reasoning into your working notes. Reasoning is as valuable as the answer — it tells Plan and Execute why a constraint exists.

If the user's answer raises new codebase or external questions, loop back to Step 2.

---

## Step 5 — Cross-pollinate research threads

When the question pile is almost empty, **always** ask one more `AskUserQuestion`:

> "Any threads worth pulling on further before we lock investigation?"

Options:
1. "Investigation is complete — let's write it up"
2. "Dig deeper into <specific area you saw the user hesitate on>"
3. "Reconsider <a decision from vision> in light of what we found"
4. "Other" (free text)

This is the explicit moment to rescue half-explored ideas, not the implicit one. Don't skip it.

---

## Step 6 — Write investigation.md

Fill in the required sections via `Edit`:

- **Vocabulary** — a glossary of terms the user, you, and the next-phase agent all need to share. Each entry is `**Term** — definition`. Include any term that was clarified during the loop, even if the term seems "obvious" now — it wasn't obvious before the loop.
- **Current State** — what exists in the codebase today that's relevant to the idea. Cite paths and behaviors. No proposals.
- **Constraints & Dependencies** — facts that the Plan phase cannot violate: library versions, deployment targets, performance budgets, API contracts, stakeholder constraints.
- **External Dependencies** — third-party libs / APIs / standards relevant to this idea, with versions and any quirks the investigators surfaced.
- **Risks & Unknowns** — things you could not resolve. Each entry: the risk + the impact if it materializes + the trigger that would force a re-investigation.
- **Recommendations for Plan** — concrete steers for the Plan phase. Don't write the plan; suggest scopes, slicings, and ordering hints. Flag where the spec-tool handoff (OpenSpec/SpecKit) should be considered.

Refresh the `updated` timestamp in frontmatter. Leave `status: draft`.

---

## Step 7 — Close out

1. Show the user the path to `investigation.md`.
2. Ask via `AskUserQuestion` whether to mark `status: complete` now or leave it as draft for review.
3. On confirmation, call `mcp__viper__set_status` to flip the status.
4. Suggest the next step: `/clear` and then `/viper-3-plan`.

---

## Hard rules

- **Refuse to run if `vision.status` != `complete`.** No exceptions. Tell the user the prior phase isn't done.
- **You may write only `investigation.md`.** No code changes, no doc changes outside the idea dir.
- **Spawn subagents for parallel sub-questions.** Don't serialize work that can fan out.
- **Never assume.** When in doubt, ask via `AskUserQuestion` or spawn an investigator. Recording an uncertainty as a Risk is also fine — but don't paper over it.
- **Spikes beat speculation.** If a question has a cheap empirical answer (a 20-line script, a single API call, a tiny test), prefer asking an investigator to run a spike over reasoning about it. Spikes live under `.viper/<idea>/spikes/` (gitignored) and are throwaway by design.
- **Always run Step 5.** The cross-pollination / depth check is non-optional, even if Step 4 seemed conclusive.
- **Vocabulary is mandatory.** Even one entry. If you can't write a single Vocabulary entry, the investigation didn't surface enough.
