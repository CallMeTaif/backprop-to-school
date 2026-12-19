# Writing a topic

Every topic is one MDX file in `src/content/topics/<slug>.mdx`. The slug must be listed in
`src/data/curriculum.ts`, and `order` must equal its 1-based position in that list.
`src/content/topics/eigenvalues-and-eigenvectors.mdx` is the reference example. Match its structure and quality.

Check your work with:

```bash
PYTHON=/path/to/python-with-numpy node scripts/check-content.mjs src/content/topics/<slug>.mdx
```

It must report **0 errors**. Aim for 0 warnings.

## Audience and voice

- Readers are recent graduates of an AI/ML degree who are **refreshing** their math. They have seen it all before, but it's rusty.
- Be friendly, direct and concise. Lead with intuition, then the precise statement, then a worked example.
- Every topic, including the foundations, explains **where it shows up in ML** with concrete examples, and lists 3–4 **real-life** places you meet it (the `realLife` field: everyday life, science, money, health, sport, tech; not ML). These appear as cards at the top of the lesson.
- Two depths: the main text is a crisp recap. Proofs, derivations and "why it works" go inside `<DeepDive>` blocks so readers can skip them. Include at least 2 DeepDives per topic.
- Write original explanations. Do not copy text from textbooks or websites.
- Historical people behind the math (Gauss, Bayes, Euler...) belong in `origins`. Don't add bylines, credits or tool mentions to topic pages. The site speaks only as the project. Standard names of theorems and methods (Bayes, Gram–Schmidt, ...) are of course fine.

## Frontmatter

```yaml
---
title: 'Human Title'                 # no LaTeX in titles
tier: foundations | core | next | bio
area: 'Linear Algebra'               # see the area list below
order: 14                            # 1-based index in TOPIC_SLUGS
summary: 'One sentence, shown under the title and on cards.'
minutes: 45                          # honest study-time estimate
prerequisites: [slug-a, slug-b]      # slugs only; can be empty []
origins:                             # 3–6 key equations/terms of the topic: history and etymology
  - term: 'Logarithm'                # the equation or term, LaTeX ok
    era: '1614'                      # year, decade or century
    name: 'Why it is called that (who it is named after, or what the word means and in which language).'
    story: 'How it was discovered or developed, in 2–4 accurate sentences. Mark popular legends as legends.'
realLife:                            # 3–4 everyday (non-ML) places you meet this math
  - icon: '🏦'                       # one emoji
    title: 'Compound interest'       # short
    text: 'One to three concrete, accurate sentences, ideally with a small number example.'
flashcards:                          # 6–10
  - front: 'Question or term, LaTeX ok: $A v = \lambda v$'
    back: 'Answer.'
quiz:                                # 5–7; mix multiple-choice and numeric
  - q: 'Question text'
    choices: ['$1$', '$2$', '$3$', '$4$']   # every choice a quoted string
    answer: 1                        # 0-based index; vary the position across questions
    explain: 'Why the answer is right (and why the tempting wrong one is wrong).'
  - q: 'Numeric question'
    numeric: 0.5                     # graded with a 0.5% relative tolerance by default
    tol: 0.01                        # optional absolute tolerance (use for rounded answers)
    explain: '...'
exercises:                           # 1–2 Python/NumPy exercises
  - id: kebab-id
    title: 'Short title'
    prompt: 'What to implement: exact function name, signature and return value.'
    starter: |
      import numpy as np

      def f(x):
          # TODO
          pass
    solution: |
      ...full working code...
    test: |
      import numpy as np
      assert ..., "helpful message"
---
```

### YAML rules (important)

- Use **single-quoted** strings for any text containing LaTeX or backslashes: `'$\frac{1}{2}$'`. Inside single quotes, write a literal apostrophe as two: `'Bayes'' rule'`.
- **Never** use double-quoted strings that contain backslashes.
- Use `|` block scalars for code (starter, solution, test).
- Frontmatter text supports `$inline$`, `$$display$$`, `` `code` ``, `**bold**` and `*italic*` only.

### Area names (use exactly)

Foundations: `Algebra`, `Trigonometry`, `Sequences & Series`, `Discrete Math`, `Calculus`.
Core: `Linear Algebra`, `Multivariable Calculus`, `Probability`, `Statistics`, `Optimization`, `Information Theory`.
Next: `Linear Algebra`, `Multivariable Calculus`, `Numerical Methods`, `Signal Processing`, `Machine Learning Theory`, `Graphs & Networks`, `Probability`, `Reinforcement Learning`, `Deep Learning`.
Bio & BioAI: `Sequence Analysis`, `Evolution & Genetics`, `Systems Biology`, `Biostatistics`, `BioAI`.

In Bio & BioAI topics, name section 4 `## Where it shows up in BioAI`. It uses `<MLConnection title="Where this shows up in BioAI">` and covers real bioinformatics tools and BioAI models.

### Code exercise rules

- Python plus **NumPy only**. No scipy, sklearn, torch or pandas. They run in the browser via Pyodide.
- The starter must be runnable but must **fail** the tests (e.g. the TODO body is `pass`).
- The solution followed by the test must pass. Tests use `assert` with helpful messages and must be deterministic (seed any randomness with `np.random.default_rng(0)`). Everything must finish in under 2 seconds.
- Exercises should build intuition, e.g. implement the formula from the lesson and check it against a NumPy built-in or a known value.

## Body structure

Use these `##` sections, in this order:

1. `## The big picture`: why this matters, intuition, 1–3 short paragraphs.
2. `## Recap`: definitions, key formulas and facts. Use `<KeyIdea>` for the one or two most important statements. A "facts worth memorizing" table is welcome.
3. `## Worked examples`: 2–3 `<Example title="...">` blocks, fully worked.
4. `## Where it shows up in ML`: an `<MLConnection>` block with concrete, correct connections.
5. Put `<Pitfall>` blocks and `<DeepDive title="...">` blocks where they fit (in Recap or their own section, e.g. `## Going deeper`).
6. `## Practice problems`: 5–7 `<Problem level="warm-up|standard|challenge">` blocks. Each has a `<Solution>`, most have a `<Hint>`. Include at least one warm-up and one challenge.

Available components (no imports needed):

| Component | Use |
|---|---|
| `<KeyIdea title="...">` | Core definition or theorem |
| `<Example title="...">` | Worked example |
| `<MLConnection>` | ML applications |
| `<Pitfall title="...">` | Common mistake |
| `<DeepDive title="...">` | Collapsible proof or derivation |
| `<Problem level="...">` with `<Hint>` and `<Solution>` children | Practice |
| `<Demo name="matrix-transform \| gradient-descent \| distributions \| taylor" />` | Interactive demo (only where relevant) |

### MDX rules (important)

- Math: `$inline$` and display math as `$$` on its own line, a blank line before and after.
- Outside math and code, **never** write a raw `{`, `}`, `<` or `>`. MDX treats them as code or JSX. Write the inequality as math (`$x < y$`) or in words.
- No HTML comments (`<!-- -->`).
- Don't indent text inside components by 4+ spaces: it becomes a code block.
- Leave a blank line between a component's opening tag and markdown content that starts with a list, table or display math.
- In tables, don't use `|` inside math. Use `\lvert x \rvert`, `\mid` or `\Vert`.
- Use `\operatorname{tr}`, `\mathbb{E}`, `\operatorname{Var}`, etc. Everything must render with KaTeX.

## Accuracy

Treat every number as a claim. Verify each worked example, quiz answer and solution, ideally by computing it in Python. A wrong answer key is the worst possible bug for a study site.
