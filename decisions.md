# Decisions

Choices about how to meet the [requirements](requirements.md). "Claude" marks a choice made without asking the owner. Rules about measurement are explained in full in the [methodology](docs/METHODOLOGY.md) and are only named here.

## Models and collection

- **D1. Weight every lab equally, not every model.** Each lab's models are averaged first, then the labs. Reason: a lab with many models should not outweigh a lab with one. Turned down: an average over all models, which the downloads keep as a comparison. (Owner merged it in pull request 12.)
- **D2. Which releases count as new models (R1).** Add distinct chat models a tracked lab presents as a release. Leave out:
  - specialised variants, such as OpenAI's `-healthcare` models, because they are the same release tuned for one field
  - live voice, image, video and document-reading models, because they are not general chat models
  - faster servings of a model already on the site
  - other companies' models hosted on a tracked lab's API, such as GLM on Mistral's
  - names that move to newer models over time, because a record under one could later describe a different model

  Chosen by: Claude, following the earlier additions.
- **D4. Gemini Helium is recorded under `gemini-helium`.** Google's documentation gives it as the stable id. Turned down: `gemini-4-helium`, which Google's API also lists but its documentation never mentions. Chosen by: Claude.
- **D5. Mistral 5 Flash is recorded under `mistral-5-flash`.** It matches the form already used for `mistral-large-4`. Turned down: `mistral-5-0-flash`, which Mistral documents as the same model. Chosen by: Claude.

## p-terms

- **D3. The nine terms and what they cover (R4).** pDoom covers futures 1 to 3. The other eight cover one each: pJungle 4, pScatter 5, pMerge 6, pZoo 7, pCoexist 8, pControl 9, pFreeze 10, pUnplug 11. Reason: pDoom keeps its existing meaning, and every future is counted exactly once. Claude proposed the four new names and the owner approved the set.
- **D6. The front page shows p-terms in whole points that always add up.** Each of the five groups is rounded first, then its points are split among its own terms. Reason: a term never disagrees with its group, and the nine add to 100. Turned down: rounding each term on its own, which the explorer does and which can total slightly more or less than 100. Chosen by: Claude.
- **D10. The front page rounds once, from the unrounded averages.** Reason: the build used to round each average to one decimal first, which could hand a spare point to the wrong group. The 2030 headline said 63 for humans staying in control when the average was 63.7. Turned down: keeping the first rounding. Claude proposed it and the owner approved.
- **D7. A p-term takes the colour of the first future it covers.** Reason: the terms and the futures read as one system. Turned down: a separate palette. Chosen by: Claude.
- **D8. The sentence beside "Further out, less control" compares pControl with pDoom.** Reason: those two lines cross, which is the point of the section. Chosen by: Claude.
- **D9. On phones the nine p-term buttons sit in a three-by-three grid.** Reason: in one scrolling row, pDoom started out of view. Turned down: the scrolling row. Chosen by: Claude.
