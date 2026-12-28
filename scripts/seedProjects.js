const mongoose = require('mongoose');
const config = require('../config/env');
const Project = require('../models/Project');

const projects = [
  {
    title: 'Study streak tracker', slug: 'study-streak', difficulty: 'beginner',
    description: 'Count days with at least 20 minutes of study, then calculate total minutes. Print “Days 3” and “Minutes 115” on separate lines.',
    starterCode: 'const minutes = [15, 30, 20, 10, 40]\n\nfunction summarize(days) {\n  // Count qualifying days and add up the minutes.\n}\n\nsummarize(minutes)',
    checks: [['Count study days', 'Days 3'], ['Sum study time', 'Minutes 115']],
  },
  {
    title: 'Shopping cart calculator', slug: 'cart-calculator', difficulty: 'beginner',
    description: 'Multiply each price by its quantity and apply a 10% discount to the subtotal. Print “Subtotal 120” and “Total 108”.',
    starterCode: 'const cart = [{ price: 25, qty: 2 }, { price: 35, qty: 2 }]\n\nfunction checkout(items) {\n  // Calculate both amounts.\n}\n\ncheckout(cart)',
    checks: [['Calculate the subtotal', 'Subtotal 120'], ['Apply the discount', 'Total 108']],
  },
  {
    title: 'Tournament leaderboard', slug: 'tournament-leaderboard', difficulty: 'intermediate',
    description: 'Group each player’s scores, sum their points and sort highest first. Print the rankings as “1. Sam 18”, “2. Ana 14” and “3. Liv 11”, one per line.',
    starterCode: 'const rounds = [["Ana", 9], ["Sam", 8], ["Liv", 11], ["Ana", 5], ["Sam", 10]]\n\nfunction leaderboard(rounds) {\n  // Combine scores and rank players.\n}\n\nleaderboard(rounds)',
    checks: [['Rank the winner', '1. Sam 18'], ['Rank the runner-up', '2. Ana 14'], ['Rank third place', '3. Liv 11']],
  },
];

async function seed() {
  await mongoose.connect(config.mongoUrl);
  for (const { checks, ...project } of projects) {
    const testCriteria = checks.map(([name, expectedOutput]) => ({
      name, expectedOutput, command: 'javascript', points: 25,
    }));
    await Project.updateOne({ slug: project.slug }, {
      $setOnInsert: { ...project, testCriteria, totalPoints: checks.length * 25, skillKeys: ['javascript'] },
    }, { upsert: true, timestamps: false });
  }
}

seed().catch(error => {
  console.error(error.message);
  process.exitCode = 1;
}).finally(() => mongoose.disconnect());
