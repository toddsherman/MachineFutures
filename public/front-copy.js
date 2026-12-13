// Every sentence on the front page that carries a number is written here,
// from the data. The page, the headline that tools/build-front.mjs writes
// into index.html, the share image and tools/test-front.mjs all call these
// same functions, so the words cannot drift from the figures or each other.
//
// Loaded by the page before front.js, and by the tools under Node, where the
// caller supplies `window`.
(function () {
  const ESC = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  // Model names and rationales are not ours, so everything that reaches
  // innerHTML is escaped.
  const esc = value => String(value ?? '').replace(/[&<>"']/g, c => ESC[c]);
  const sum = values => values.reduce((total, value) => total + value, 0);
  const yearOf = h => (h === 'long-term' ? '3000' : h);
  const forYear = h => (h === 'long-term' ? 'the year 3000' : h);
  const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

  // Whole numbers that still add to exactly the target (largest remainder).
  function toHundred(values, target = 100) {
    const total = sum(values);
    if (!total) return values.map(() => 0);
    const scaled = values.map(v => v / total * target);
    const out = scaled.map(Math.floor);
    const order = scaled.map((v, i) => [v - out[i], i]).sort((a, b) => b[0] - a[0] || a[1] - b[1]);
    for (let k = 0, short = target - sum(out); k < short; k += 1) out[order[k % order.length][1]] += 1;
    return out;
  }
  // Points that would have to move to turn one split into the other.
  const distance = (a, b) => sum(a.map((v, i) => Math.abs(v - b[i]))) / 2;

  window.FRONT_COPY = function (D) {
    const H = D.horizons;
    const G = D.groups;
    const groupIndex = key => G.findIndex(g => g.key === key);
    const groupVals = p => G.map(g => sum(g.ids.map(id => p[id - 1])));
    const allLabs = h => toHundred(groupVals(D.aggregates[h].p));
    const modelsFor = h => D.models.filter(m => m.h[h]);
    const modelVals = (model, h) => toHundred(groupVals(model.h[h].p));
    // The p-terms (pDoom and its siblings) in the order of the five groups.
    // Each group's whole number is split among its own terms, so a term never
    // disagrees with its group and the nine still add to 100.
    const termsByGroup = G.map(g => (D.pTerms || [])
      .filter(term => g.ids.includes(term.ids[0]))
      .sort((a, b) => g.ids.indexOf(a.ids[0]) - g.ids.indexOf(b.ids[0])));
    const TERMS = termsByGroup.flat();
    // Any split of 100 points across the eleven futures, as nine whole p-term
    // figures in TERMS order.
    const termSplit = p => {
      const groups = toHundred(groupVals(p));
      return termsByGroup.flatMap((terms, gi) => toHundred(terms.map(term => sum(term.ids.map(id => p[id - 1]))), groups[gi]));
    };
    const termVals = h => {
      const split = termSplit(D.aggregates[h].p);
      return TERMS.map((term, i) => ({ ...term, value: split[i] }));
    };
    const modelTerms = (model, h) => termSplit(model.h[h].p);
    // "Humans stay in control of AI" reads as "humans stay in control of AI"
    // mid-sentence, but "AI runs things" keeps its capitals.
    const meaningOf = term => term.meaning.replace(/^[A-Z](?=[a-z])/, c => c.toLowerCase());
    const termName = by => `<b>${esc(TERMS[by].key)}</b> (${esc(meaningOf(TERMS[by]))})`;

    // ---------- Headline ----------
    function leaders(h) {
      const values = allLabs(h);
      const ranked = values.map((v, i) => i).sort((a, b) => values[b] - values[a]);
      return { values, top: ranked[0], second: ranked[1] };
    }
    // [before, emphasised, after], so the same words serve HTML and plain text.
    function headlineParts(h) {
      const { values, top } = leaders(h);
      return values[top] >= 50
        ? [`For ${forYear(h)}, AI models put most of their points on `, `${G[top].lead}.`, '']
        : [`For ${forYear(h)}, AI models put more points on `, G[top].lead, ' than on any other outcome.'];
    }
    const headline = h => { const [before, em, after] = headlineParts(h); return `${esc(before)}<em>${esc(em)}</em>${esc(after)}`; };
    const headlineText = h => headlineParts(h).join('');
    const kicker = h => `We asked ${D.aggregates[h].models} AI models from ${D.aggregates[h].labs} labs how things turn out between humans and AI`;
    function dek(h) {
      const { values, top, second } = leaders(h);
      return `Counting each lab once, that is <b>${values[top]} of 100 points</b>. The runner-up is ${esc(G[second].lead)}, with <b>${values[second]}</b>.`;
    }
    const yearNote = h => (h === 'long-term'
      ? 'The lasting arrangement by the year 3000.'
      : `A snapshot of how things stand at the end of ${h}. It does not have to last.`);
    // One plain sentence for search results and link previews.
    function metaDescription(h = D.defaultHorizon) {
      const { values, top } = leaders(h);
      const who = `${D.aggregates[h].models} AI models from ${D.aggregates[h].labs} labs`;
      const lead = values[top] >= 50
        ? `For ${forYear(h)}, ${who} put ${values[top]} of 100 points on ${G[top].lead}.`
        : `For ${forYear(h)}, ${who} put more points on ${G[top].lead} than on any other outcome: ${values[top]} of 100.`;
      return `${lead} See all ${H.length} years we asked about, and what your AI said.`;
    }

    // ---------- Over time ----------
    // pControl against pDoom, in the whole points the chart labels show.
    function timeTakeaway() {
      const pointsOf = key => H.map(h => termVals(h).find(term => term.key === key).value);
      const control = pointsOf('pControl');
      const doom = pointsOf('pDoom');
      const cross = control.findIndex((v, i) => doom[i] > v);
      const last = H.length - 1;
      const trend = `<b>pControl</b> falls from ${control[0]} points for ${forYear(H[0])} to ${control[last]} for ${forYear(H[last])}, and <b>pDoom</b> rises from ${doom[0]} to ${doom[last]}.`;
      return cross > 0
        ? `${trend} pControl gets more points in every year through <b>${yearOf(H[cross - 1])}</b>. From <b>${yearOf(H[cross])}</b> on, pDoom gets more: ${doom[cross]} against ${control[cross]}.`
        : trend;
    }

    // ---------- In their own words ----------
    function wordsTakeaway(h) {
      const { hi, lo } = D.quotes[h];
      return `Every model has to explain each number. On humans staying in control for ${esc(forYear(h))}, the answers run from <b>${lo.value}</b> to <b>${hi.value}</b> of 100. These are the two ends.`;
    }

    // ---------- Your AI ----------
    function cardSay(model, h) {
      const mine = modelVals(model, h);
      const everyone = allLabs(h);
      const top = mine.indexOf(Math.max(...mine));
      return `For ${esc(forYear(h))}, ${esc(model.name)} puts <b>${mine[top]} of 100 points</b> on ${esc(G[top].lead)}. All labs together put <b>${everyone[top]}</b> there.`;
    }

    // ---------- Every AI, side by side ----------
    // Models ranked by one p-term; `by` is its place in TERMS.
    function ranking(h, by) {
      return modelsFor(h)
        .map(model => ({ model, values: modelTerms(model, h) }))
        .sort((a, b) => b.values[by] - a.values[by] || a.model.name.localeCompare(b.model.name));
    }
    function allTakeaway(h, by) {
      const rows = ranking(h, by);
      const high = rows[0], low = rows.at(-1);
      return `For ${esc(forYear(h))}, points on ${termName(by)} run from <b>${low.values[by]}</b> (${esc(low.model.name)}) to <b>${high.values[by]}</b> (${esc(high.model.name)}). All labs together: <b>${termVals(h)[by].value}</b>. Select a model to open its answer.`;
    }

    // ---------- Lab by lab ----------
    // A lab's figure is the average of its models, the same first step the
    // all-labs figure takes before weighting every lab equally. `mean` holds
    // the unrounded p-terms and `values` the whole points the page shows.
    function labRows(h) {
      return D.labs.map(lab => {
        const models = modelsFor(h).filter(model => model.lab === lab);
        if (!models.length) return null;
        const p = D.futures.map((_, i) => sum(models.map(model => model.h[h].p[i])) / models.length);
        const mean = TERMS.map(term => sum(term.ids.map(id => p[id - 1])));
        return { lab, mean, values: termSplit(p), models: models.map(model => ({ model, values: modelTerms(model, h) })) };
      }).filter(Boolean);
    }
    function labsTakeaway(h, by) {
      const rows = labRows(h);
      const ranked = [...rows].sort((a, b) => b.mean[by] - a.mean[by]);
      const high = ranked[0], low = ranked.at(-1);
      const everyone = termVals(h)[by].value;
      if (high.values[by] === low.values[by]) {
        return `For ${esc(forYear(h))}, every lab’s models average <b>${high.values[by]}</b> of 100 points on ${termName(by)}.`;
      }
      return `For ${esc(forYear(h))}, ${esc(high.lab)}’s models put the most on ${termName(by)}, an average of <b>${high.values[by]}</b> of 100 points. ${esc(low.lab)}’s put the least, <b>${low.values[by]}</b>. All labs together: <b>${everyone}</b>.`;
    }
    function labsNote(h) {
      const rows = labRows(h);
      const counts = rows.map(row => row.models.length);
      const few = Math.min(...counts), many = Math.max(...counts);
      const span = few === many ? `Every lab has ${few} models here` : `Labs have from ${few} to ${many} models here`;
      const here = new Set(modelsFor(h).map(model => model.id));
      const twins = (D.twins || []).filter(twin => here.has(twin.a) && here.has(twin.b)).map(twin => {
        const name = id => D.models.find(model => model.id === id).name;
        return ` ${name(twin.a)} and ${name(twin.b)} gave almost the same answers (${twin.apart.toFixed(1)} points apart on average), so ${twin.lab}’s average leans on one view.`;
      });
      return `Each dot is one model and the bar is its lab’s average. ${span}, so a small gap between two lab averages means little.${twins.join('')}`;
    }

    // ---------- Eleven futures ----------
    const futuresTakeaway = h => `The five groups are made of these eleven. Figures are the share of 100 points for ${forYear(h)}, counting each lab once.`;

    // ---------- Asked twice ----------
    function steadyTakeaway() {
      const R = D.reask;
      return `Before we switched to asking each model once, ${R.pairs.length} answers were asked for twice, ${R.days[0]} to ${R.days[1]} days apart. To turn the first answer into the second, a model would have to move a median of <b>${R.moved.toFixed(1)}</b> of its 100 points. To turn one model’s answer into another’s takes <b>${R.between.toFixed(1)}</b> on average.`;
    }
    function steadyCaption() {
      const gone = G[groupIndex('gone')];
      return `Each dot is one model for one year: its points on “${gone.label}” the first time it was asked, against the answer published here. Dots on the line did not move. The question was word for word the same both times.`;
    }

    // Only claim what the two figures support.
    function steadySay() {
      const R = D.reask;
      const verdict = R.between >= R.moved * 2
        ? 'Asked again, it says nearly the same thing, and the gap between two models is far wider than the wobble within one.'
        : 'Asked again, it says something close to the same thing.';
      return `A steady answer is not a correct one. What this shows is that a model\u2019s numbers are not a roll of the dice. ${verdict}`;
    }

    // ---------- Footer ----------
    function footerNote() {
      const pretty = D.datasetDate.match(/^(\d\d)\.(\d\d)\.(\d\d)$/);
      const date = pretty ? `${Number(pretty[2])} ${MONTHS[Number(pretty[1]) - 1]} 20${pretty[3]}` : D.datasetDate;
      return `${date} dataset · ${D.models.length} models across ${D.labs.length} labs`;
    }

    return {
      esc, sum, yearOf, forYear, toHundred, distance,
      groupIndex, groupVals, allLabs, modelsFor, modelVals, TERMS, termSplit, termVals, modelTerms, leaders, ranking, labRows,
      kicker, headline, headlineText, dek, yearNote, metaDescription,
      timeTakeaway, wordsTakeaway, cardSay, allTakeaway, labsTakeaway, labsNote,
      futuresTakeaway, steadyTakeaway, steadyCaption, steadySay, footerNote
    };
  };
})();
