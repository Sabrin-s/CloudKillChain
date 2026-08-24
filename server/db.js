const neo4j = require('neo4j-driver');
const config = require('./config');
const fallbackData = require('./fallback-data');

let driver = null;
let isConnected = false;
let connectionError = null;

function initDriver() {
  if (driver) return driver;

  const { uri, user, password } = config.cognodb;

  if (!uri || !password) {
    console.warn('⚠️  CognoDB credentials not configured in .env. Operating in high-fidelity In-Memory Graph Mode.');
    isConnected = false;
    connectionError = 'Missing credentials in environment variables';
    return null;
  }

  try {
    driver = neo4j.driver(
      uri,
      neo4j.auth.basic(user, password),
      {
        maxConnectionPoolSize: 50,
        connectionTimeout: 10000,
        disableLosslessIntegers: true
      }
    );
    console.log(`🔌 Initialized Neo4j/CognoDB driver for ${uri}`);
    return driver;
  } catch (err) {
    console.error('❌ Failed to initialize CognoDB driver:', err.message);
    connectionError = err.message;
    return null;
  }
}

async function verifyConnection() {
  const d = initDriver();
  if (!d) {
    return { connected: false, mode: 'demo_fallback', message: connectionError || 'No credentials configured' };
  }

  const session = d.session();
  try {
    const result = await session.run('RETURN 1 AS ping');
    if (result.records && result.records.length > 0) {
      isConnected = true;
      connectionError = null;
      console.log('✅ Successfully connected to CognoDB Cloud!');
      return { connected: true, mode: 'live_cognodb', uri: config.cognodb.uri };
    }
    return { connected: false, mode: 'demo_fallback', message: 'Unexpected ping response' };
  } catch (err) {
    console.warn(`⚠️ CognoDB Cloud is unreachable (${err.message}). Using seamless high-fidelity fallback dataset.`);
    isConnected = false;
    connectionError = err.message;
    return { connected: false, mode: 'demo_fallback', message: err.message };
  } finally {
    await session.close();
  }
}

async function runQuery(cypher, params = {}) {
  const d = initDriver();
  const startTime = Date.now();

  // If driver exists and connected, run in CognoDB
  if (d && isConnected) {
    const session = d.session();
    try {
      const result = await session.run(cypher, params);
      const durationMs = Date.now() - startTime;
      return {
        success: true,
        source: 'live_cognodb',
        records: result.records.map(r => r.toObject()),
        durationMs,
        summary: {
          nodesCreated: result.summary?.counters?.updates()?.nodesCreated || 0,
          relationshipsCreated: result.summary?.counters?.updates()?.relationshipsCreated || 0
        }
      };
    } catch (err) {
      console.error(`Cypher execution error: ${err.message}`);
      throw err;
    } finally {
      await session.close();
    }
  }

  // Graceful in-memory fallback execution for uninterrupted demo & offline resilience
  return fallbackData.executeFallback(cypher, params);
}

module.exports = {
  initDriver,
  verifyConnection,
  runQuery,
  getIsConnected: () => isConnected
};
