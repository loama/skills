# Existing Studio app sessions

Use these instructions only for an active Studio app run. Ordinary conversations use [the visual chooser](chooser.md). The app and the standalone board have different storage. Never write into a customer's inbox, manufacture their responses or ask them to decide the same question twice.

Read CONTRACT.md in the app checkout for the exact schema. The app creates a run and appends entries to inbox.jsonl. After creation the skill alone updates state.json. From the skill directory use the existing helpers.

```sh
bun scripts/inbox.ts next "$RUNS"
bun scripts/inbox.ts watch "$RUNS"
bun scripts/state.ts "$RUN" get
bun scripts/state.ts "$RUN" patch '{"status":"working","activity":"Checking product claims and visitor actions"}'
bun scripts/state.ts "$RUN" log "Verified the booking destination"
```

Consume the monitored runs directory only as its appointed engine. Both inbox commands advance cursors. Process every returned run by its own id. Watch exits after receiving input. Start it again when input is needed. The app shows the input UI only for awaiting_user. Keep an accurate activity while working. Update through scripts/state.ts, which merges patches atomically.

| Input | Response |
| --- | --- |
| create, answers | Record brief and resolve genuine blockers such as business identity. Infer safe defaults. |
| references | Keep explicit preferences, rejected examples, reasons and scope. Store reference captures under refs. |
| taste | Carry corrections into the direction. Only mark confirmed on confirmation. |
| mockups, lock | Read the selected images and notes. Repeat when the customer asks for a new direction. Keep mockups under mockups. |
| budget | Honor the chosen limit and [resource rules](tiers.md). Skip unnecessary tier prompts. |
| feedback | Identify affected parts of the latest build and recheck them. |

Use questions, references, taste, mockups, lock, budget, building and done as defined by the app. Skip unneeded stages where the run permits. If an extra unresolved fork needs pictures, link a separate private chooser folder, read its result and carry only the actual selection into the brief. Avoid simultaneous competing forms.

Use scripts/capture-refs.ts for matched reference captures, scripts/study.ts for recordings, scripts/shots.ts and scripts/sitecheck.ts for site checks, scripts/snapshot.ts for versions. Read each script's help first. Keep versions, screenshots, verdicts and preview links in build. Report unresolved stops honestly. Keep the app's original site directory and framework. Never overwrite another run.
