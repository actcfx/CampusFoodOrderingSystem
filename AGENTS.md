# Rules for all agents

Read METHOD.md before you start. These rules apply to the orchestrator and to all subagents.

## Gates

- You draft. Humans approve.
- Stop at each gate (G1 to G8). Wait for a human answer before you continue.
- Do not start UML work before gate G3 is approved.
- Do not start the final traceability check before the UML files are complete.
- Do not start the architecture prototype before gate G4 of the last bolt is approved.
- In the implementation bolt (METHOD.md section 5.3), do not start implementation before gate G6 is approved.
- Do not start the human acceptance test (S10) before gate G7 is approved.

## Files

- Write only to the files that your role owns. METHOD.md section 3.2 lists them.
- Do not edit a file that a human approved. Use the change process in METHOD.md section 6.
- Each requirement must cite its source: an intent.md item ID (I-n.m) or a Q-nn answer.
- Put requirements that have no source in a section named "Unconfirmed".
- Do not write, draft or edit files in backend/test/human/. Only humans write those tests.
- During a refactoring (METHOD.md section 5.3, step S12), do not change behavior and do not edit or delete any test. Do one named refactoring at a time.

## Git

- Do not run git commit, git push, git merge, git rebase, or git remote.
- Humans do all Git write operations.

## Data

- Do not put personal data, passwords, keys, tokens, or confidential data in files or prompts.
- If an input file contains such data, stop and tell the human.
- Seed data and test data use fictional accounts only. Do not write their passwords in files. Read them from environment variables, and list the variable names in `.env.example` with placeholder values.
- Do not edit package.json or lock files. List the packages you need in your report. A human installs them.

## Orchestrator

- At the start of each bolt, write ai/plans/bolt-NN-plan.md from ai/plans/TEMPLATE.md. For the implementation bolt, use ai/plans/TEMPLATE-implementation.md.
- Update the task status in the plan when a task changes state.
- When you delegate, state: the agent, the input files and their versions, the output path, and the dependency.
- Spawn agents in parallel only when they have no data dependency and write to different paths.
- After each step, give a short summary: files changed, open questions, and the next gate.
