// The canonical topic list. Every topic file in src/content/topics must use one of these slugs.
export type Tier = 'foundations' | 'core' | 'next' | 'bio';

export const TIERS: Record<Tier, { label: string; tagline: string; blurb: string }> = {
  foundations: {
    label: 'Foundations',
    tagline: 'Stuff you should already know',
    blurb:
      'High-school and first-year math everyone assumes you remember. Quick wins, and the stuff that quietly breaks every derivation when it is rusty.',
  },
  core: {
    label: 'Core ML Math',
    tagline: 'Stuff you need to know cold',
    blurb:
      'Linear algebra, multivariable calculus, probability, statistics, optimization and information theory. This is the math behind every model you trained.',
  },
  next: {
    label: 'Next Level',
    tagline: 'Stuff you should know now',
    blurb:
      'What separates "I used the library" from "I understand the paper": matrix calculus, numerics, Fourier, graphs, kernels, sampling, reinforcement learning, attention, variational inference and diffusion.',
  },
  bio: {
    label: 'Bio & BioAI',
    tagline: 'Math for computational biology',
    blurb:
      'The same math, now on DNA, proteins and cells: sequence alignment, HMMs, evolution, biological dynamics, genomics statistics, survival analysis, protein structure, molecular GNNs and protein language models.',
  },
};

export const TOPIC_SLUGS = [
  // foundations
  'algebra-and-functions',
  'exponents-and-logarithms',
  'trigonometry',
  'complex-numbers',
  'sequences-series-summation',
  'sets-logic-proofs',
  'counting-and-combinatorics',
  'limits-and-derivatives',
  'integration',
  'differential-equations',
  // core
  'vectors-and-norms',
  'matrices-and-transformations',
  'linear-systems-rank-inverse',
  'determinants',
  'orthogonality-and-projections',
  'eigenvalues-and-eigenvectors',
  'svd-and-pca',
  'partial-derivatives-and-gradients',
  'chain-rule-and-backprop',
  'jacobians-hessians-taylor',
  'probability-and-bayes',
  'random-variables-expectation-variance',
  'common-distributions',
  'multivariate-gaussian',
  'mle-and-map',
  'hypothesis-testing-and-confidence',
  'convexity',
  'gradient-descent-and-variants',
  'lagrange-multipliers',
  'entropy-cross-entropy-kl',
  // next level
  'matrix-calculus',
  'numerical-stability',
  'fourier-and-convolution',
  'bias-variance-and-regularization',
  'kernels-and-inner-product-spaces',
  'graphs-and-spectral-methods',
  'probabilistic-graphical-models',
  'markov-chains-and-sampling',
  'mdps-and-bellman-equations',
  'attention-math',
  'variational-inference',
  'stochastic-processes-and-diffusion',
  // bio & bioai
  'sequence-alignment',
  'hidden-markov-models',
  'motifs-and-pwms',
  'genome-assembly-and-sequencing',
  'phylogenetics-and-molecular-evolution',
  'population-genetics',
  'enzyme-kinetics',
  'dynamical-systems-in-biology',
  'metabolic-networks-and-fba',
  'statistics-for-genomics',
  'survival-analysis',
  'single-cell-analysis',
  'protein-structure-geometry',
  'molecules-and-gnns',
  'protein-language-models',
  'evaluating-bioai-models',
] as const;

export const TOPICS_PER_WEEK = 3;
