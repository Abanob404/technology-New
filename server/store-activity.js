'use strict';
const GAP = 30 * 60 * 1000;
const BASE = 1000;
let indexReady;
async function recordActivity(db, id, now = new Date()) {
  const visits = db.collection('storepresence');
  const counters = db.collection('storecounters');
  indexReady ||= visits.createIndex({ seen: 1 }, { expireAfterSeconds: GAP / 1000 })
    .catch(error => { indexReady = null; throw error; });
  await indexReady;
  // One atomic touch per browser across tabs and server instances.
  const previous = await visits.findOneAndUpdate({ _id: id }, { $max: { seen: now } },
    { upsert: true, returnDocument: 'before', includeResultMetadata: false });
  const key = { _id: 'visits' };
  const fresh = !previous || now - previous.seen >= GAP;
  const [counter, online] = await Promise.all([
    fresh ? counters.findOneAndUpdate(key, { $inc: { count: 1 } },
      { upsert: true, returnDocument: 'after', includeResultMetadata: false }) : counters.findOne(key),
    visits.countDocuments({ seen: { $gt: new Date(now - 60000) } })
  ]);
  return { base: BASE, total: BASE + (counter?.count || 0), online };
}
module.exports = recordActivity;
