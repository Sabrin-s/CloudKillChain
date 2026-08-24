/**
 * CloudKillChain — Database Seed Script for CognoDB Cloud / Neo4j
 * 
 * Usage:
 *   npm run seed
 *   or: node server/seed.js
 */

const neo4j = require('neo4j-driver');
const config = require('./config');
const { nodes, relationships } = require('./seed-data');

async function seedDatabase() {
  console.log('========================================================');
  console.log('🛡️ CloudKillChain — Database Seed Script for CognoDB');
  console.log('========================================================');

  const { uri, user, password } = config.cognodb;

  if (!uri || !password) {
    console.error('❌ Error: CognoDB credentials not found in .env!');
    console.error('Please configure COGNODB_URI and COGNODB_PASSWORD in your .env file.');
    process.exit(1);
  }

  console.log(`📡 Connecting to CognoDB Cloud: ${uri}`);
  const driver = neo4j.driver(uri, neo4j.auth.basic(user, password), {
    maxConnectionPoolSize: 10,
    disableLosslessIntegers: true
  });

  const session = driver.session();

  try {
    console.log('⏳ Verifying Bolt connection...');
    await session.run('RETURN 1 AS test');
    console.log('✅ Connected successfully to CognoDB Cloud!');

    console.log('🧹 Clearing previous graph data...');
    await session.run('MATCH (n) DETACH DELETE n');

    console.log('📦 Loading Cloud Security & Threat nodes...');

    // Threat Actors
    await session.run(
      `UNWIND $items AS item MERGE (n:ThreatActor {id: item.id}) SET n += item`,
      { items: nodes.threatActors }
    );

    // Vulnerabilities
    await session.run(
      `UNWIND $items AS item MERGE (n:Vulnerability {id: item.id}) SET n += item`,
      { items: nodes.vulnerabilities }
    );

    // Entrypoints
    await session.run(
      `UNWIND $items AS item MERGE (n:Entrypoint {id: item.id}) SET n += item`,
      { items: nodes.entrypoints }
    );

    // Compute Assets
    await session.run(
      `UNWIND $items AS item MERGE (n:ComputeAsset {id: item.id}) SET n += item`,
      { items: nodes.computeAssets }
    );

    // Identity Roles
    await session.run(
      `UNWIND $items AS item MERGE (n:IdentityRole {id: item.id}) SET n += item`,
      { items: nodes.identityRoles }
    );

    // Data Assets (Crown Jewels)
    await session.run(
      `UNWIND $items AS item MERGE (n:DataAsset {id: item.id}) SET n += item`,
      { items: nodes.dataAssets }
    );

    console.log('🔗 Wiring Cloud Attack & IAM Relationships...');
    const groupedRels = {};
    relationships.forEach(r => {
      if (!groupedRels[r.type]) groupedRels[r.type] = [];
      groupedRels[r.type].push(r);
    });

    for (const [type, rels] of Object.entries(groupedRels)) {
      const cypherQuery = `
        UNWIND $rels AS r
        MATCH (from {id: r.from})
        MATCH (to {id: r.to})
        MERGE (from)-[rel:${type}]->(to)
        SET rel += r.properties
      `;
      await session.run(cypherQuery, { rels });
    }

    const nodeCountRes = await session.run('MATCH (n) RETURN count(n) AS count');
    const relCountRes = await session.run('MATCH ()-[r]->() RETURN count(r) AS count');

    console.log('========================================================');
    console.log(`🎉 CloudKillChain Seeding Complete!`);
    console.log(`📊 Nodes: ${nodeCountRes.records[0].get('count')}`);
    console.log(`🔗 Relationships: ${relCountRes.records[0].get('count')}`);
    console.log('========================================================');
  } catch (err) {
    console.error('❌ Seeding failed with error:', err.message);
    process.exit(1);
  } finally {
    await session.close();
    await driver.close();
  }
}

if (require.main === module) {
  seedDatabase();
}

module.exports = { seedDatabase };
