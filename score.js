globalThis.Quiz = (() => {
  function profile(answers) {
    const person = Array(7).fill(0), relation = Array(8).fill(0);
    answers.forEach((value, index) => {
      if (index < 35) person[Math.floor(index / 5)] += QuizData.questions[index].reverse ? 6 - value : value;
      else relation[Math.floor((index - 35) / 2)] += value;
    });
    return {person: person.map(sum => sum / 5), relation: relation.map(sum => sum / 2)};
  }
  function compare(user, values) {
    const axes = values.flatMap((ref, i) => ref == null ? [] : [{i, ref, value:user[i], gap: Math.abs(user[i] - ref)}]);
    axes.sort((a,b) => a.gap - b.gap);
    const score = axes.length < 3 ? null : 100 * (1 - axes.reduce((sum,x) => sum + x.gap,0) / (4 * axes.length));
    return {axes, score};
  }
  function merge(a,b) {
    return {values:a.map((v,i) => (v+b[i])/2), differences:a.flatMap((v,i) => Math.abs(v-b[i]) > 1.5 ? [i] : [])};
  }
  function matchPairs(users, relation, pairs, people) {
    return pairs.flatMap(pair => {
      const comparison = compare(relation,pair.values);
      if (comparison.score == null) return [];
      const members = pair.name.split('×').map(name => people.find(p => p.name === name));
      const assignments = [members,[...members].reverse()].map(order =>
        order.map((person,i) => ({name:person.name, ...compare(users[i],person.values)})));
      if (assignments[0].some(role => role.score == null)) return [];
      const mean = roles => (roles[0].score + roles[1].score) / 2;
      const roles = mean(assignments[1]) > mean(assignments[0]) ? assignments[1] : assignments[0];
      return [{...pair, ...comparison, roles, total: mean(roles)*0.4 + comparison.score*0.6}];
    }).sort((a,b) => b.total-a.total || b.axes.length-a.axes.length);
  }
  function matches(user, candidates) {
    return candidates.map(candidate => ({...candidate,...compare(user,candidate.values)}))
      .filter(candidate => candidate.score != null).sort((a,b) => b.score-a.score || b.axes.length-a.axes.length);
  }
  return {profile,compare,merge,matchPairs,matches};
})();
