# AI coding rules

AI tools help us go faster. These rules keep the code safe and understood.

## 1. One ticket, one clear prompt

- Work on one ticket at a time.
- Write one clear prompt for it.
- Paste the ticket's acceptance criteria into the prompt.
- Log useful prompts in [PROMPTS.md](PROMPTS.md).

## 2. A human reads every change

- A human reads every line before merge.
- If you cannot explain a change, do not merge it.

## 3. Access rules are checked by hand

Row-level security protects members' data. AI tools often get it wrong.

- Review every access rule by hand.
- Test it with real accounts, not only as an admin.
- Check at least:
  - A member cannot read another member's alerts.
  - Only responsibles can send urgent alerts.

## 4. Never share secrets

- Never paste keys, passwords, tokens or `.env` content into an AI tool.
- Never commit them.
- Use placeholders in prompts.

## 5. Tests before trust

- Code that "looks right" is not done.
- Run the tests.
- Success in the emulator is not done. A real, locked phone is.

## 6. Keep code small and clear

- Small files. Small functions.
- Clear names.
- Every member must be able to explain the code.
