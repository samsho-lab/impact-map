# Impact Map

Turn changed repository paths into an explained dependency-aware build plan.

**Focus:** Build systems / developer productivity · **Status:** working, scoped portfolio prototype

## The engineering problem

Rebuilding everything wastes time; rebuilding only changed packages misses downstream dependents. Impact Map computes the reverse dependency closure and explains each included service using a shortest path from a changed owner.

## Run it

Node.js 22+ for tests; Python 3 for the optional local static server.

From this repository's root:

```sh
node impact.js example.json packages/schema/types.ts docs/guide.md
```

## What it demonstrates

- Path ownership with directory-boundary matching.
- Multi-source breadth-first search for short impact explanations.
- Dependency-first topological build order and explicit cycle errors.
- Unowned-path reporting instead of silently claiming complete coverage.

## Design decisions

The manifest is authoritative. A service dependsOn its prerequisites; changed prerequisites invalidate dependents. An unowned path may require a global rebuild in your CI policy. Outputting it separately keeps that uncertainty visible.

The main implementation starts in [`impact.js`](impact.js). Sample inputs contain synthetic data.

## Test it

```sh
npm test
```

Reverse dependency closure, shortest explanations, build ordering, overlapping changes, path boundaries, cycles, unknown dependencies, and traversal rejection.

## Limits

Not a source-code dependency parser. Dynamic imports, generated files, global configuration, environment changes, and missing manifest edges are outside the model. Recursive DFS suits modest manifests, not graphs near the JS call-stack limit. No direct GitHub Actions integration yet.

## A useful next experiment

Add a Git diff adapter with rename/deletion handling and a CI integration that conservatively rebuilds all services for unowned global configuration changes.
