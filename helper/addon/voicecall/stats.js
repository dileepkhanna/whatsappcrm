/**
 * Dashboard counts for AI Phone Calling. All queries are scoped by uid.
 */
const { query } = require("../../../database/dbpromise.js");

/** Shape raw lead/call aggregates into the dashboard payload (pure, unit tested). */
function shapeDashboard(leadRows, call) {
  const leads = { total: 0, queued: 0, calling: 0, retry: 0, done: 0, failed: 0, dnc: 0 };
  for (const r of leadRows || []) {
    const n = Number(r.n) || 0;
    leads.total += n;
    if (leads[r.status] !== undefined) leads[r.status] += n;
  }
  const c = call || {};
  const total = Number(c.total) || 0;
  const answered = Number(c.answered) || 0;
  return {
    queued: leads.queued + leads.retry,
    calling: leads.calling,
    failed: leads.failed + (Number(c.failed_calls) || 0),
    completed: Number(c.completed) || 0,
    answered,
    answered_rate: total > 0 ? Math.round((answered / total) * 1000) / 10 : 0,
    interested: Number(c.interested) || 0,
    minutes_used: Number(c.minutes) || 0,
    total_calls: total,
    leads,
  };
}

async function getDashboard(uid, campaignId) {
  const lw = ["uid = ?"];
  const lp = [uid];
  const cw = ["uid = ?", "is_test = 0"];
  const cp = [uid];
  if (campaignId) {
    lw.push("campaign_id = ?");
    lp.push(campaignId);
    cw.push("campaign_id = ?");
    cp.push(campaignId);
  }
  const leadRows = await query(
    `SELECT status, COUNT(*) AS n FROM vc_leads WHERE ${lw.join(" AND ")} GROUP BY status`,
    lp,
  );
  const [call] = await query(
    `SELECT COUNT(*) AS total,
            COALESCE(SUM(status = 'completed'), 0) AS completed,
            COALESCE(SUM(duration_sec > 0), 0) AS answered,
            COALESCE(SUM(outcome = 'interested'), 0) AS interested,
            COALESCE(SUM(status IN ('failed','busy','no-answer','canceled')), 0) AS failed_calls,
            COALESCE(SUM(billed_minutes), 0) AS minutes
       FROM vc_calls WHERE ${cw.join(" AND ")}`,
    cp,
  );
  return shapeDashboard(leadRows, call);
}

module.exports = { shapeDashboard, getDashboard };
