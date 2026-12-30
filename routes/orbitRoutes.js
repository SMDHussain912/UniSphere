const router = require('express').Router();
const mongoose = require('mongoose');
const { authenticate } = require('../middlewares/authMiddleware');
const { missions, trace, starsFor, sectors, checkRepair, pilotRank } = require('../Frontend/public/orbit/rules');

const { cargoLevels, runCargo } = require('../Frontend/public/orbit/cargo');

// One record per pilot. Best scores only increase and each badge has one slot.
const Pilot = mongoose.model('OrbitPilot', new mongoose.Schema({
  _id: mongoose.Schema.Types.ObjectId,
  scores: { type: Map, of: Number },
  cargo: { type: Map, of: Boolean },
  badges: { type: Map, of: Boolean },
}));

function snapshot(user, pilot) {
  const best = missions.map((_, i) => pilot?.scores?.get(String(i)) || 0);
  const victories = sectors.map((_, i) => !!pilot?.badges?.get(String(i)));
  const cargo = cargoLevels.map((_, i) => !!pilot?.cargo?.get(String(i)));
  return { pilot: user.id, best, victories, cargo, ...pilotRank(best, victories, cargo) };
}

router.get('/', (req, res, next) => {
  res.set('Cache-Control', 'private, no-store');
  if (!req.cookies?.token && !req.headers.authorization) return res.json({ pilot: null });
  return authenticate(req, res, next);
}, async (req, res) => {
  res.json(snapshot(req.user, await Pilot.findById(req.user._id)));
});

router.post('/', authenticate, async (req, res) => {
  const { pilot, mission, code, boss, choices, dispatch } = req.body || {};
  if (pilot !== req.user.id) return res.sendStatus(403);
  const current = await Pilot.findById(req.user._id);
  const { best, cargo } = snapshot(req.user, current);
  let update;
  if (Number.isInteger(dispatch) && cargoLevels[dispatch]) {
    if (dispatch && !cargo[dispatch - 1]) return res.sendStatus(409);
    if (!runCargo(cargoLevels[dispatch], code).won) return res.sendStatus(422);
    update = { $set: { ['cargo.' + dispatch]: true } };
  } else if (Number.isInteger(mission) && missions[mission]) {
    if (mission && !best[mission - 1]) return res.sendStatus(409);
    const level = missions[mission];
    if (typeof code !== 'string' || code.length > 32 ||
        !Array.from(code).every(op => level.keys.includes(op)) || !trace(level, code).won) {
      return res.sendStatus(422);
    }
    update = { $max: { ['scores.' + mission]: starsFor(level, code.length) } };
  } else if (Number.isInteger(boss) && sectors[boss]) {
    if (!best[boss * 2] || !best[boss * 2 + 1]) return res.sendStatus(409);
    const sector = sectors[boss];
    if (!Array.isArray(choices) || choices.length !== sector.slots.length ||
        !choices.every((n, i) => Number.isInteger(n) && n >= 0 && n < sector.slots[i].length) ||
        !checkRepair(sector, choices).every(row => row.pass)) return res.sendStatus(422);
    update = { $set: { ['badges.' + boss]: true } };
  } else return res.sendStatus(400);

  const saved = await Pilot.findByIdAndUpdate(req.user._id, update, { upsert: true, returnDocument: 'after' });
  res.json(snapshot(req.user, saved));
});

module.exports = router;
