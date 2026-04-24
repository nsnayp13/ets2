# Language

- **With the user (main thread, direct replies):** Russian. The user writes in Russian; answer them in Russian (explanations, plan, recap of what was done).
- **With subagents:** English only—instructions you give subagents, follow-ups, and any internal orchestration between main and subagents. Subagents should work and report back in English to the main agent.
- **Handoff to the user:** After subagents finish, summarize for the user in **Russian**; keep raw subagent logs / technical handoff in English where it stays internal.

Code, identifiers, and commit messages stay conventional (English) unless the user asks otherwise.
