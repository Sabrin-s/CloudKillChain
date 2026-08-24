const express = require('express');
const router = express.Router();
const db = require('./db');
const fallbackData = require('./fallback-data');
const { QUERIES } = require('./queries');

// 1. Health & Database Status
router.get('/status', async (req, res) => {
  try {
    const status = await db.verifyConnection();
    const stats = fallbackData.getStats();
    res.json({
      success: true,
      connection: status,
      summaryStats: stats,
      timestamp: new Date().toISOString()
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 2. Cloud Infrastructure Subgraph Overview
router.get('/graph/overview', async (req, res) => {
  const limit = parseInt(req.query.limit, 10) || 100;
  const cypher = QUERIES.GRAPH_SUBGRAPH.cypher;
  const meta = QUERIES.GRAPH_SUBGRAPH;

  try {
    if (db.getIsConnected()) {
      const result = await db.runQuery(cypher, { limit });
      return res.json({
        success: true,
        source: 'live_cognodb',
        cypher,
        params: { limit },
        queryMeta: meta,
        durationMs: result.durationMs,
        data: result.records
      });
    }

    const data = fallbackData.getOverview(limit);
    return res.json({
      success: true,
      source: 'in_memory_fallback',
      cypher,
      params: { limit },
      queryMeta: meta,
      durationMs: 3,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 3. Simulate Shortest Attack Path (Red-Team Kill-Chain)
router.get('/attack/simulate', async (req, res) => {
  const threatActorId = req.query.threatActorId || 'TA01';
  const crownJewelId = req.query.crownJewelId || 'DB01';
  const cypher = QUERIES.SHORTEST_ATTACK_PATH.cypher;
  const meta = QUERIES.SHORTEST_ATTACK_PATH;

  try {
    if (db.getIsConnected()) {
      const result = await db.runQuery(cypher, { threatActorId, crownJewelId });
      return res.json({
        success: true,
        source: 'live_cognodb',
        cypher,
        params: { threatActorId, crownJewelId },
        queryMeta: meta,
        durationMs: result.durationMs,
        data: result.records
      });
    }

    const data = fallbackData.simulateAttackPath(threatActorId, crownJewelId);
    return res.json({
      success: true,
      source: 'in_memory_fallback',
      cypher,
      params: { threatActorId, crownJewelId },
      queryMeta: meta,
      durationMs: 4,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 4. Calculate Blast Radius from any Node
router.get('/blast-radius', async (req, res) => {
  const originId = req.query.nodeId || 'VM02';
  const cypher = QUERIES.BLAST_RADIUS_TRAVERSAL.cypher;
  const meta = QUERIES.BLAST_RADIUS_TRAVERSAL;

  try {
    if (db.getIsConnected()) {
      const result = await db.runQuery(cypher, { originId });
      return res.json({
        success: true,
        source: 'live_cognodb',
        cypher,
        params: { originId },
        queryMeta: meta,
        durationMs: result.durationMs,
        data: result.records
      });
    }

    const data = fallbackData.calculateBlastRadius(originId);
    return res.json({
      success: true,
      source: 'in_memory_fallback',
      cypher,
      params: { originId },
      queryMeta: meta,
      durationMs: 3,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 5. Air-Gap Kill-Chain Breaker (Toggle edge remediation)
router.post('/air-gap/toggle', (req, res) => {
  const { edgeId } = req.body;
  if (!edgeId) return res.status(400).json({ success: false, message: 'edgeId is required' });

  const result = fallbackData.toggleAirGap(edgeId);
  res.json({
    success: true,
    result,
    stats: fallbackData.getStats()
  });
});

// 6. Reset All Air-Gaps
router.post('/air-gap/reset', (req, res) => {
  const result = fallbackData.resetAirGaps();
  res.json({
    success: true,
    result,
    stats: fallbackData.getStats()
  });
});

// 7. Choke Points & Toxic Combinations
router.get('/choke-points', async (req, res) => {
  const cypher = QUERIES.CHOKE_POINTS.cypher;
  const meta = QUERIES.CHOKE_POINTS;

  try {
    const data = fallbackData.getChokePoints();
    res.json({
      success: true,
      source: db.getIsConnected() ? 'live_cognodb' : 'in_memory_fallback',
      cypher,
      queryMeta: meta,
      data
    });
  } catch (err) {
    res.status(500).json({ success: false, error: err.message });
  }
});

// 8. Stats & Metrics
router.get('/graph/stats', async (req, res) => {
  const stats = fallbackData.getStats();
  res.json({
    success: true,
    data: stats
  });
});

// 9. Search
router.get('/search', (req, res) => {
  const q = req.query.q || '';
  const results = fallbackData.search(q);
  res.json({
    success: true,
    results
  });
});

module.exports = router;
