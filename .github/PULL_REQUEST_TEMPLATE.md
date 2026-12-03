## Objective
<!-- What problem or milestone does this PR address? -->

## Approach & Decisions
<!-- Summarize the solution and mark any non-obvious choices as CONFIRMED, PROPOSED, or ASSUMED. -->

## Changes
- 

## Verification
<!-- Mark each gate PASSED / FAILED / NOT RUN and note exact commands or test counts. -->
- [ ] `pnpm format:check`
- [ ] `pnpm lint` (`lint:biome` + `lint:arch`)
- [ ] `pnpm typecheck`
- [ ] `pnpm test:unit`
- [ ] `pnpm db:migrate` & `pnpm test:integration`
- [ ] `pnpm build`
- [ ] `pnpm test:e2e` (if UI/proxy/auth flows changed)

## Risks & Follow-Ups
<!-- Known limitations, migration notes, or follow-up tasks. -->
