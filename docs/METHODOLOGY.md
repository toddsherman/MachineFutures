# Methodology

[Back to the repository overview](../README.md)

## Instrument

Every model receives one of five versioned prompts and the same taxonomy of eleven mutually exclusive states. It must assign whole-number percentages totaling exactly 100. Zero is explicitly allowed for any state.

The dated horizons describe the arrangement actually visible at the end of 2030, 2035, 2040, 2050, 2060, 2070, 2080, 2090, 2100, or 2200. They do not imply that an arrangement is permanent. The long-term view asks for the durable arrangement by the year 3000. Values from different horizons or prompt versions are never pooled.

The current instruments and their question-set ids are cataloged in [Prompt management](PROMPTS.md).

There are no fallback models. A refusal or invalid answer is recorded against the model that was actually called; another model never answers in its place.

## Sampling and published model values

For each model, horizon, and dataset date:

1. The model answers the prompt twenty times at its own default settings, without tools or browsing.
2. Invalid allocations are rejected and retried; rejected attempts are counted in that invocation's run-quality metadata.
3. Each valid sample and rationale is preserved in the raw batch.
4. The median for each of the eleven states is calculated across the model's samples.
5. Those eleven medians are renormalized to whole numbers summing to 100.
6. The full range, middle half, and rationale from the sample nearest the median are retained.

This produces one published 11-value vector per model. It is a within-model sampling summary, not the site-wide aggregate.

## Lab-balanced site aggregate

For each horizon and dataset date, the site calculates its primary aggregate in two stages:

1. For each state, take the arithmetic mean of the published model values within each provider/lab.
2. Take the arithmetic mean of those lab means, giving every represented lab equal weight.

Equivalently, each lab contributes `1 / number of labs` of the total weight, shared equally by that lab's published models. A lab with several model variants therefore cannot outweigh a lab with one model merely because it has more entries in the roster.

The unrounded aggregate sums to 100 because it is an average of allocations that each sum to 100. A zero is a valid value and stays in both averaging stages; the calculation adds no floor or pseudocount and does not discard zeroes. For display, largest-remainder apportionment rounds the eleven values to tenths of a percentage point while keeping their total exactly 100.0. The generated downloads retain both those displayed values and the unrounded lab-balanced means.

Per-model cards, ranges, quartiles, rationales, and uncertainty continue to describe that model's repeated samples. They are not lab-balanced. The label “Lab-balanced mean across L labs (M models)” identifies the site-wide result and reports the cohort used for the selected horizon.

The downloads also carry the ordinary arithmetic mean across all published models as a secondary sensitivity measure. It is useful for seeing how equal-model weighting differs from equal-lab weighting, but it is not used for any public headline, chart aggregate, or leader history. Changing the site-wide aggregation therefore does not alter raw samples or individual model medians.

Five samples left almost no pair of models separable on extinction-risk exposure, which is why the target is twenty. [`tools/analyse-agreement.mjs`](../tools/analyse-agreement.mjs) contains that analysis.

## Extinction-risk exposure

For an individual model, extinction-risk exposure is the sum of its published values for states 1 through 5:

- States 1–3: humanity is gone.
- States 4–5: humanity might perish in at least part of the scenario.

Any site-wide exposure derived from the aggregate is the sum of those same states in the lab-balanced vector. Before display rounding, this is equivalent to averaging model exposures within each lab and then averaging the lab exposures equally.

The uncertainty shown for an individual model is bootstrapped from that model's own samples. It estimates the variability of the published sum of renormalized medians, rather than substituting the mean of each sample's subtotal. The two measures can differ enough to reorder models, so raw-run aggregates retain both `exposure` and `exposurePublished`.

## Provenance

The model id actually called is the run identity. A model's self-reported name is stored only as `model.self_reported_name`; it is not trusted as identification.

Modern horizon-aware batches record their horizon, target year, question-set id, exact prompt path, rendered-prompt SHA-256, model id, date, samples, failures from the represented invocation, and a digest over the samples. Historical batches that predate this metadata are explicitly interpreted as long term.

Raw batches in [`runs/`](../runs/) are the canonical forecast evidence. Their generated forecast block in [`public/data.js`](../public/data.js) is reproducible while the file's hand-authored taxonomy and horizon copy remain source material. Everything in [`data/`](../data/) is then regenerated from `public/data.js` and the raw runs. CI checks both transformations.

## Interpretation

These results record what models express under a fixed elicitation procedure. They are not calibrated probabilities, expert consensus, or a leaderboard. Small gaps between models should not be treated as meaningful unless they clear the sampling uncertainty. Since October 14, 2026, each model is asked once, at every horizon, when it is added to the roster, and is not asked again. Changes over time therefore reflect new model releases and a changing roster rather than a model revising its own answers. Batches from the earlier full-roster sweeps remain in the raw record. The leader timeline carries lab and model counts to make compositional changes visible.

## The front page

The front page restates the same published figures for a first-time reader. It sums the eleven states into five plain groups; states 1 through 5 form one group that follows the extinction tiers, and the grouping and the plain names are display copy that never reaches a prompt. A lab's figure is the arithmetic mean of its models, the first step of the lab-balanced aggregate. The five all-labs figures are whole points that add up to 100, taken from the unrounded averages by largest remainder, so nothing is rounded twice.

The p-terms are a second display grouping, on the pattern of pDoom. pDoom covers states 1 through 3 and each of the other eight terms covers one state, so the nine cover all eleven exactly once: pJungle (Machine Ecology), pScatter (The Diaspora), pMerge (The Merger), pZoo (The Preserve), pCoexist (Coexistence), pControl (The Held Leash), pFreeze (The Lock-in) and pUnplug (The Renunciation). Each term is computed like pDoom: a model's shares for the term's states are added first, models are averaged within their lab, then the labs are weighted equally, and the result is rounded once. The explorer shows the nine terms for the selected year and plots them across years in its horizon chart. The front page shows them in whole points under its five groups, plots them across years in its chart over time, and ranks the models and compares the labs by any one of them. There each group's whole number is split among its own terms by largest remainder, so a term never disagrees with its group and the nine add up to 100. A single model's points are already whole numbers, so its terms are exact sums, and each model's file in `public/data/models/` lists them. Like the five groups, the terms never reach a prompt.

"Asked twice" compares each published answer with the earliest earlier batch of at least 20 samples for the same model, horizon, and question set, from the sweeps that ran before October 14, 2026. Both batches are summarised the way every published figure is: coordinate-wise medians renormalized to whole numbers that sum to 100. The distance between two allocations is half the sum of their absolute differences, which is the number of points that would have to move to turn one into the other. The section reports the median distance between a model's two answers and the mean distance between two different models at the same horizon. It measures stability, not accuracy.

"Why they disagree" quotes pairs chosen by hand. Each quote is checked word for word against the model's published rationale when the page is built.

## Global forecast selection

The attached lab icon row selects the forecast across the page. Select a lab for its mean; select its icon again to open the model dropdown. The headline, pDoom, p-terms, outcome cards and details, exposure list, and horizon chart follow that selection. The full model matrix and its details retain every model. Horizon, lab, and model choices are shareable URL parameters. The horizon chart uses only measurements available for the selected lab or model.
