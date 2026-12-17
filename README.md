# Backprop to School ∇🎒

> Minimizing our forgetting loss, one gradient step at a time.

**Backprop to School** is a free, open study site for refreshing the math behind machine learning, from logarithms
and limits all the way to attention and the ELBO. Everything runs in the browser: no accounts, no server and no cost.

## What's inside

**42 topics in three tiers**

| Tier | What it covers |
|---|---|
| 🟢 **Foundations**: stuff you should already know | Algebra & functions, exponents & logs, trigonometry, complex numbers, series & Σ notation, sets/logic/proofs, combinatorics, derivatives, integrals, differential equations |
| 🔵 **Core ML math**: stuff you need to know cold | Vectors, matrices, linear systems, determinants, projections, eigenvalues, SVD & PCA, gradients, chain rule & backprop, Jacobians/Hessians/Taylor, probability & Bayes, random variables, distributions, multivariate Gaussians, MLE & MAP, hypothesis tests, convexity, gradient descent & Adam, Lagrange multipliers, entropy & KL |
| 🟣 **Next level**: stuff you should know now | Matrix calculus, numerical stability, Fourier & convolution, bias–variance & regularization, kernels, graphs & spectral methods, graphical models, Markov chains & MCMC, MDPs & Bellman equations, the math of attention, variational inference, stochastic processes & diffusion |

**Every topic has**

- **"Where you meet this in real life"** cards: earthquakes, mortgages, GPS, medical tests, ZIP files…
- a crisp **recap** with key formulas, plus collapsible **"Go deeper"** proofs and derivations
- worked **examples** and a **"where this shows up in ML"** section
- **practice problems** with hints and step-by-step solutions
- an auto-graded **quiz** (multiple choice and numeric answers like `1/3` or `sqrt(2)/2`)
- **"Code it" exercises**: real Python + NumPy running in the browser via [Pyodide](https://pyodide.org), with tests
- **flashcards** that feed a spaced-repetition deck
- **Origins**: who discovered each key idea, how, and where its name comes from

**Plus**

- 🧪 **Lab**: interactive demos (matrix transformations, gradient descent race, distribution explorer, Taylor series)
- 🧮 **Pop-out calculator** on every page (scientific: trig in degrees or radians, `n!`, `nCr`, logs, history)
- 📅 **Optional study plan** you customize: pick your study days, finish in N days or weeks (or set a pace), choose which topics; every topic gets a date and an "am I on track?" check. Off by default
- 🃏 **Flashcards**: spaced repetition (SM-2 style) across everything you've started
- 📄 **Cheat sheet**: every formula on one printable page
- 📈 **Progress**: streaks, an activity heatmap, per-topic mastery, export/import, and **compare with a study buddy**
- 🧩 Question of the day, dark mode, mobile friendly

## How progress is saved

Progress saves automatically in your browser. On top of that, two optional ways to take it further:

- **Sign in with Google** (when cloud sync is set up, see below): progress syncs to your account on every device, and you can connect a **study buddy** to see each other's progress live.
- **Files, no account needed**: Progress → **Export** downloads a small JSON file; **Import mine** restores it elsewhere; **Import buddy's file** shows a friend's mastery next to yours.

## Cloud sync (optional, free)

Sync uses Firebase's free tier (Google sign-in + Firestore). One-time setup, about 5 minutes:

1. Create a project at [console.firebase.google.com](https://console.firebase.google.com) (Google Analytics can stay off).
2. **Build → Authentication → Get started → Sign-in method → Google → Enable.**
3. **Authentication → Settings → Authorized domains → Add domain**: add your site's domain, e.g. `<owner>.github.io`.
4. **Build → Firestore Database → Create database** (production mode, any location). Open the **Rules** tab, paste the contents of [`firestore.rules`](firestore.rules), and **Publish**.
5. **Project settings → Your apps → Web (`</>`)**: register an app and copy the `firebaseConfig` object into [`src/data/firebase-config.ts`](src/data/firebase-config.ts) (replacing `null`). These values are public identifiers, not secrets; the rules file is what protects the data.
6. Commit and push. A **Sign in** button appears in the header.

Without a config the site simply runs in local-only mode.

## Run it locally

Requires Node.js 22.23+.

```bash
npm install
npm run dev        # http://localhost:4321
npm run build      # static site in dist/
```

## Deploy (free)

The repo includes a GitHub Actions workflow that builds and publishes to **GitHub Pages** on every push to `main`:

1. Push the repo to GitHub (public repos get Pages for free).
2. In **Settings → Pages**, set **Source** to **GitHub Actions**.
3. Push to `main`. The site appears at `https://<owner>.github.io/<repo>/`.

Any static host (Cloudflare Pages, Netlify, Vercel) also works: build command `npm run build`, output folder `dist`.

## Project structure

```
src/
  content/topics/*.mdx     one file per topic (lesson, quiz, flashcards, exercises)
  data/curriculum.ts       topic order and tiers
  components/              quiz, code runner, demos, lesson building blocks
  pages/                   home, topics, plan, flashcards, lab, cheat sheet, progress
  scripts/                 progress store, spaced repetition, Python runner
public/py-worker.js        Pyodide web worker
scripts/check-content.mjs  validates every topic (YAML, LaTeX, MDX, and runs the code exercises)
docs/WRITING_TOPICS.md     how to write or edit a topic
```

## Contributing a topic or a fix

Found a typo or a wrong answer? Fix it! Read [`docs/WRITING_TOPICS.md`](docs/WRITING_TOPICS.md), edit the topic file, then run:

```bash
PYTHON=python3 npm run check:content    # needs numpy installed for that python
```

## License

[MIT](LICENSE)
