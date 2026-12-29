const catalog = [
  {
    slug: 'study-days', title: 'Count study days', topic: 'Arrays', minutes: 10,
    prompt: 'Count the days with at least the threshold number of minutes. An empty list counts as zero.',
    signature: 'countStudyDays(minutes, threshold)', lesson: 'm1-l0', project: 'study-streak',
    cases: [[[[15,30,20,10,40],20],3], [[[],10],0], [[[10,10],10],2], [[[0,1,0],0],3], [[[3,9,4],7],1]],
  },
  {
    slug: 'cart-total', title: 'Add up a cart', topic: 'Objects', minutes: 15,
    prompt: 'Return the total cost of all items. Multiply each price by its quantity. Return zero for an empty cart.',
    signature: 'cartTotal(items)', lesson: 'm1-l1', project: 'cart-calculator',
    cases: [[[[{price: 5, qty: 2}, {price: 4, qty: 1}]],14], [[[]],0], [[[{price: 16, qty: 0}]],0], [[[{price: 4, qty: 6}]],24]],
  },
  {
    slug: 'best-score', title: 'Find the top score', topic: 'Loops', minutes: 10,
    prompt: 'Return the highest number in a nonempty list of scores. A score can be negative.',
    signature: 'bestScore(scores)', lesson: 'm0-l2', project: 'tournament-leaderboard',
    cases: [[[[9,18,14,11]],18], [[[-8,-3]],-3], [[[0]],0], [[[7,7,1]],7], [[[1,5,12]],12]],
  },
].map(item => ({ ...item, version: 1, points: 10, language: 'javascript' }));

function describe({ cases, ...item }) {
  const [args, expected] = cases[0];
  const example = item.signature.split('(')[0] + '(' + args.map(arg => JSON.stringify(arg)).join(', ') + ')';
  return { ...item, example, expected, starterCode: `function ${item.signature} {\n  // Write your solution here\n}\n\nconsole.log(${example})` };
}

module.exports = { catalog, describe };
