# The Infinite Deck — Claude Instructions

## After every code change: run /update-wiki

After completing any task that modifies code, schema, logic, or behavior, run `/update-wiki` before reporting done. This keeps `WIKI.md` accurate as the project evolves.

What counts as a code change: editing any `.ts`/`.tsx` file, adding or modifying a migration, changing API behavior, adding a component, changing duplicate classification logic, changing env var requirements.

What does not require a wiki update: fixing a typo, reformatting, changing comments only.
