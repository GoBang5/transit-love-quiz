globalThis.TransitScore = (() => {
  "use strict";

  const { testId, questions, roles, dimensions: definition } = TransitContent;
  const { version: previousVersion, byRole } = TransitCalibration;
  const version = "1.1.0";
  const axes = Object.keys(definition);
  const core = ["E", "M", "C", "R", "D"];
  const bands = ["偏低", "居中", "偏高"];
  const allowed = new Set(["A", "B", "C", "D", "NA"]);
  const ids = new Set(questions.map(question => question.id));

  function readAnswers(input) {
    if (!input || input.test_id !== testId || ![version, previousVersion].includes(input.version)) {
      throw new RangeError("测试版本不一致，请从首页重新开始。");
    }
    if (!Array.isArray(input.answers) || input.answers.length !== questions.length) {
      throw new RangeError("请完成全部 18 题。暂时无法代入的题目可以选不适用。");
    }
    const choices = new Map();
    for (const entry of input.answers) {
      if (!entry || !ids.has(entry.question_id) || choices.has(entry.question_id) || !allowed.has(entry.choice)) {
        throw new RangeError("答卷中有重复题号、未知题号或无效选项。");
      }
      choices.set(entry.question_id, entry.choice);
    }
    return choices;
  }

  function makeProfile(choices) {
    const totals = Object.fromEntries(axes.map(key => [key, { sum: 0, count: 0 }]));
    for (const question of questions) {
      const choice = choices.get(question.id);
      if (choice === "NA") continue;
      totals[question.dimension].sum += question.points[choice];
      totals[question.dimension].count++;
    }
    const dimensions = {};
    for (const key of axes) {
      const { sum, count } = totals[key];
      if (count < 2) {
        dimensions[key] = { score: null, valid_count: count, band: "资料不足", feedback: "这个维度至少需要两道有效回答。" };
        continue;
      }
      const score = sum / count;
      const level = score <= 2 / 3 ? 0 : (score >= 5 / 3 ? 2 : 1);
      dimensions[key] = { score, valid_count: count, band: bands[level], feedback: definition[key].feedback[level] };
    }
    return { dimensions, totals };
  }

  function rankScenes(choices, totals) {
    const candidates = [];
    for (const role of roles) {
      // Three answered core questions per axis. Keeping fit in sixths preserves exact threshold and tie decisions.
      const fits = core.filter(key => role.anchors[key]).map(key => {
        const anchor = role.anchors[key];
        return {
          key, sixths: 6 - Math.abs(totals[key].sum - 3 * anchor.value),
          source: anchor.source, primary: anchor.primary
        };
      });
      const count = fits.length;
      if (count < 2) continue;
      fits.sort((a, b) => b.sixths - a.sixths || Number(b.primary) - Number(a.primary) || core.indexOf(a.key) - core.indexOf(b.key));
      const best = fits[0];
      const hits = role.bonus.filter(tag => choices.get(tag.id) === tag.choice).length;
      const sum = fits.reduce((total, fit) => total + fit.sixths, 0);
      const raw = (25 * (sum + 6) + 6 * (count + 2) * hits) / (150 * (count + 2));
      const z = (raw - byRole[role.id].mean) / byRole[role.id].sd;
      const qualified = raw >= 0.60 && z >= 0 && best.sixths / 6 >= 0.75;
      candidates.push({ role_id: role.id, raw, z, best_anchor_dim: best.key, scene_id: best.source, qualified, tagHits: hits, count });
    }
    candidates.sort((a, b) => b.z - a.z || b.raw - a.raw || b.tagHits - a.tagHits || b.count - a.count || a.role_id.localeCompare(b.role_id));
    return candidates;
  }

  function evaluate(input) {
    const choices = readAnswers(input);
    const { dimensions, totals } = makeProfile(choices);
    const complete = core.every(key => totals[key].count === 3);
    const result = { test_id: testId, version: input.version, status: "incomplete_core", dimensions, matches: [] };
    if (!complete) return result;
    const ranked = rankScenes(choices, totals);
    let selected = ranked.filter(scene => scene.qualified).slice(0, 3);
    result.status = selected.length ? "scene_matched" : "no_close_scene";
    if (!selected.length && ranked.length && input.version === version) {
      selected = ranked.slice(0, 1);
      result.status = "nearest_scene";
    }
    result.matches = selected.map(({ qualified, tagHits, count, ...scene }, i) => ({
      ...scene,
      is_tied: [selected[i - 1], selected[i + 1]].some(neighbor => neighbor && Math.abs(neighbor.z - scene.z) <= 0.05)
    }));
    return result;
  }

  return { evaluate, version, previousVersion };
})();
