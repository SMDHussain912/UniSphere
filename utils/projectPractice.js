// The seeded briefs ask students to print one line per criterion. Re-run the named
// function with different data, then compare the lines outside the sandbox.
const rubrics = new Map([
  ['study-streak', ['summarize', [
    [[15,30,20,10,40], ['Days 3','Minutes 115']],
    [[], ['Days 0','Minutes 0']],
    [[20,20,5,0], ['Days 2','Minutes 45']],
  ]]],
  ['cart-calculator', ['checkout', [
    [[{price:25,qty:2},{price:35,qty:2}], ['Subtotal 120','Total 108']],
    [[], ['Subtotal 0','Total 0']],
    [[{price:20,qty:3},{price:15,qty:0}], ['Subtotal 60','Total 54']],
  ]]],
  ['tournament-leaderboard', ['leaderboard', [
    [[['Ana',9],['Sam',8],['Liv',11],['Ana',5],['Sam',10]], ['1. Sam 18','2. Ana 14','3. Liv 11']],
    [[['Kai',8],['Lee',12],['Ali',3],['Kai',8]], ['1. Kai 16','2. Lee 12','3. Ali 3']],
  ]]],
]);

function practice(slug, source) {
  const rubric = rubrics.get(slug);
  if (!rubric) return null;
  const [name, cases] = rubric;
  const inputs = JSON.stringify(cases.map(([args]) => args));
  const code = source + '\n;console.log("===practice===");\n' +
    inputs + '.forEach(value => ' + name + '(value));';
  return {
    code,
    check(output, index) {
      const lines = output.trim().split('===practice===').pop().trim().split(/\r?\n/).map(s => s.trim());
      const width = cases[0][1].length;
      return lines.length === cases.length * width &&
        cases.every(([, expected], i) => lines[i * width + index] === expected[index]);
    },
  };
}

module.exports = practice;
