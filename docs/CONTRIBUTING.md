# Contributing

These rules keep `main` working for a team of part-time developers.

## Tickets first

- Nobody works on something that is not a ticket.
- Every ticket lives in ClickUp. Ticket IDs look like T1, T2, ...
- No ticket? Create one first, or ask for one.

## Branches

- `main` always works.
- Nobody pushes directly to `main`.
- One branch per member: `adem`, `tasnim`, `sinda`, `eya`.
- A member's tickets are done only on their own branch, one commit per ticket.
- Tickets for the whole team (tag `role-all`) go to `main` through a pull request.
- When a ticket needs another member's code, the branch first merges that member's branch
  (a visible merge commit), then adds its own commits. The merge order is in [PROGRESS.md](PROGRESS.md).

## Commit messages

Format: `<ticket-id>: <what changed> #<clickup-id>`

The `#<clickup-id>` part links the commit to the ClickUp task.

Examples:

- `T42: add send alert form #869fq1th2`
- `T30: fix reminder count after refusal #869fq1tgp`

## Pull requests

- Every change goes through a pull request.
- Every pull request needs one reviewer.
- These areas need a second reviewer:
  - login
  - access rules (row-level security)
  - reminders
  - the Android alarm
- Fill in the pull request template completely.

## Definition of done

A ticket is done only when all of these are true:

- [ ] The acceptance criteria are met.
- [ ] The change is reviewed (two reviewers for sensitive areas).
- [ ] Tests pass.
- [ ] If the change touches notifications: tested on a real, locked Android phone.
- [ ] Ticket status and time spent are updated in ClickUp.

## Working with AI tools

Read [AI_CODING_RULES.md](AI_CODING_RULES.md).
