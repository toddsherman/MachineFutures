# Roadmap

[Back to the repository overview](../README.md)

This file tracks active design and data-model decisions only. Completed work remains visible in Git history and merged pull requests rather than accumulating here as stale checkboxes. Questions waiting for the owner are in [open_questions.md](../open_questions.md).

## What works now

The site is live with 46 models from 8 labs, each asked at all eleven horizons. The front page and explorer show the results as the eleven futures and as nine p-terms, and downloads and files for AI agents are rebuilt from the same data. A daily scan reports new models, and an addition runs through the steps in [Operations](OPERATIONS.md#model-roster).

Each item below has a priority. Claude proposed them and the owner has not reviewed them.

## One-and-done collection

Since October 14, 2026, each model is asked once, at every horizon, when it is added, and is not asked again. The monthly full-roster sweep and its preflight no longer run, and the catalogue scan runs daily. See [Operations](OPERATIONS.md#one-and-done).

- [ ] **High.** Make a targeted addition first-class in `elicit.yml`: freeze the plan for the requested models only, upload it as the run's sweep plan, and let a complete addition pass the publication gate, so a successful collection ends green and publishes its own branch instead of failing the full-roster gate by design.
- [ ] **Medium.** Once that lands, retire the manual steps it replaces (hand-frozen plan, local batch checkout and validation) from the addition procedure.
- [ ] **Medium.** Let the daily scan open a draft addition pull request (roster entry plus `check_only` preflight) for an id that looks like a new chat model, filtering aliases, dated snapshots, and non-chat models. The owner still approves the paid collection.
- [ ] **Low.** Record capture lag, the days from a model's release to its collection, alongside the `released` date below, and show it in the model details.
- [ ] **Low.** Revisit model ids that vanish from a provider's catalogue while still callable (DeepSeek V4 Flash as of October 13, 2026). Nothing is re-asked, so this matters only for a resume or a deliberate re-ask.

## Model lifecycle and scope

- [ ] **Medium.** Add an ISO `released` date to each roster entry, source it per lab, and carry it into the published payload and exports. Do not guess uncertain dates.
- [ ] **High.** Define current-view behavior so `active` and `paused` models count while `retired` models remain in history but no longer affect current aggregates. With nothing re-asked, these statuses no longer control spending; they decide only current-view inclusion.
- [ ] **Medium.** Add a shareable `current` / `all` / `legacy` scope control.
- [ ] **Medium.** Recompute the headline, ending aggregates, exposure ranking, and model/lab counts for the selected scope.
- [ ] **Medium.** Decide whether the leader timeline is always current-scope or changes with the selected scope, and label that behavior explicitly.
- [ ] **Low.** Record retirement events and lab/model counts in the leader timeline so compositional changes are explicit.
- [ ] **Low.** Decide whether a lab with no current models remains in the lab total.
- [ ] **Medium.** Extend site, export, and browser checks to cover every scope.

## Repository and data architecture

- [ ] **High.** Choose explicit code and data licenses. The current attribution language is not a substitute for a license.
- [ ] **Low.** Separate the hand-authored taxonomy from the generated forecast block currently sharing `public/data.js`, so GitHub can classify the generated payload independently.
- [ ] **Medium.** Revisit date/horizon subdirectories for `runs/` before the flat directory becomes unwieldy. This requires a tested migration because import, export, verification, artifact recovery, and stored source paths currently assume `runs/*.json`.

## Product

- [ ] **Low.** Continue reviewing the site's visual design and explanation as the longitudinal dataset grows.
- [ ] **Low.** Decide whether The Preserve's long-term description keeps its one em dash. It is the prompt's exact wording, and `tools/check-site.mjs` holds the site to the prompt word for word, so removing it means either a new long-term question-set version or letting the site's wording differ from what the models were given. Every other em dash in site and documentation copy is gone, and `tools/test-copy.mjs` keeps it that way.
