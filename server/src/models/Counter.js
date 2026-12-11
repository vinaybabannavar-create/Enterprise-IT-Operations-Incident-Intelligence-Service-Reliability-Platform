const mongoose = require('mongoose');

const counterSchema = new mongoose.Schema({
  _id: {
    type: String,
    required: true
  },
  seq: {
    type: Number,
    default: 0
  }
});

const Counter = mongoose.model('Counter', counterSchema);

/**
 * Atomically increments and returns the next formatted incident number (e.g. INC-0001).
 * @param {import('mongoose').ClientSession} [session]
 * @returns {Promise<string>}
 */
async function getNextIncidentNumber(session) {
  const doc = await Counter.findOneAndUpdate(
    { _id: 'incident' },
    { $inc: { seq: 1 } },
    { upsert: true, new: true, session }
  );
  return `INC-${String(doc.seq).padStart(4, '0')}`;
}

module.exports = Counter;
module.exports.getNextIncidentNumber = getNextIncidentNumber;
