/**
 * CloudKillChain — Parameterized openCypher Query Library for CognoDB
 * Uses strict driver parameters and optimized graph traversal.
 */

const QUERIES = {
  // 1. Shortest Cyber Attack Path (Kill-Chain Traversal)
  SHORTEST_ATTACK_PATH: {
    name: 'Multi-Hop Cyber Attack Path Traversal (shortestPath)',
    category: 'Kill-Chain Path Discovery',
    whyRelationalStruggles: 'In relational SQL, finding dynamic lateral movement paths from an external attacker through CVEs, container pods, IAM roles, and into production databases requires 6+ recursive table JOINs. Calculating shortest path across heterogeneous tables causes severe Cartesian explosion.',
    cypher: `
      MATCH (attacker:ThreatActor {id: $threatActorId})
      MATCH (target:DataAsset {id: $crownJewelId})
      MATCH p = shortestPath((attacker)-[*..8]-(target))
      RETURN 
        nodes(p) AS pathNodes,
        relationships(p) AS pathRelationships,
        length(p) AS hopCount
    `
  },

  // 2. Multi-Hop Blast Radius & Lateral Reachability
  BLAST_RADIUS_TRAVERSAL: {
    name: 'Compromised Node Blast Radius (Multi-Hop Outward Traversal)',
    category: 'Blast Radius & Reachability',
    whyRelationalStruggles: 'Calculating the transitive closure of all assets reachable within 4 hops in SQL requires recursive CTEs with expensive visited tracking. Graph databases follow memory pointers in O(1) per edge.',
    cypher: `
      MATCH (origin {id: $originId})
      MATCH p = (origin)-[*1..4]->(reachable)
      RETURN DISTINCT
        reachable.id AS assetId,
        reachable.name AS assetName,
        labels(reachable)[0] AS assetType,
        reachable.isCrownJewel AS isCrownJewel,
        min(length(p)) AS minHopsAway
      ORDER BY minHopsAway ASC, isCrownJewel DESC
    `
  },

  // 3. Toxic Combinations & IAM Privilege Escalation Choke-Points
  CHOKE_POINTS: {
    name: 'Toxic IAM Combinations & Critical Choke Points',
    category: 'Vulnerability Cycle & Cut-Vertex Analysis',
    whyRelationalStruggles: 'Detecting toxic combinations (e.g. EC2 instance profile granting PassRole + AssumeRole into Admin) requires multi-hop path self-joins across permission assignment tables that relational databases find difficult to optimize.',
    cypher: `
      MATCH (comp:ComputeAsset)-[:ASSUMES_ROLE]->(iam1:IdentityRole)-[:ESCALATES_TO]->(iam2:IdentityRole)-[:CAN_READ]->(crownJewel:DataAsset {isCrownJewel: true})
      RETURN 
        comp.name AS vulnerableCompute,
        iam1.name AS initialRole,
        iam2.name AS escalatedAdminRole,
        crownJewel.name AS exposedCrownJewel
    `
  },

  // 4. Cloud Infrastructure Subgraph
  GRAPH_SUBGRAPH: {
    name: 'Cloud Topology & Attack Surface Subgraph',
    category: 'Topology Visualization',
    whyRelationalStruggles: 'Visualizing a hybrid topology across 6 asset types and 8 relationship types requires 14 separate SQL SELECT queries with UNION ALL normalization.',
    cypher: `
      MATCH (n)
      OPTIONAL MATCH (n)-[r]->(m)
      RETURN 
        collect(DISTINCT n) AS nodes,
        collect(DISTINCT r) AS relationships
      LIMIT $limit
    `
  },

  // 5. Crown Jewel Exposure Assessment
  CROWN_JEWEL_EXPOSURE: {
    name: 'Crown Jewel Inbound Threat Vectors',
    category: 'Exposure Assessment',
    whyRelationalStruggles: 'Querying all unauthenticated or low-privilege pathways leading into a critical database requires reverse graph traversal with dynamic path pruning.',
    cypher: `
      MATCH (crownJewel:DataAsset {isCrownJewel: true})<-[r*1..3]-(source)
      RETURN 
        crownJewel.name AS crownJewelName,
        labels(source)[0] AS sourceType,
        source.name AS sourceName,
        min(length(r)) AS shortestHopDistance
    `
  },

  // 6. Global Topology Statistics
  GRAPH_STATISTICS: {
    name: 'Cloud Security Posture Stats & Label Aggregation',
    category: 'Security Analytics',
    whyRelationalStruggles: 'Generating unified asset counts, relationship densities, and posture metrics across multi-cloud models requires multiple full-table scans in SQL.',
    cypher: `
      CALL {
        MATCH (n) RETURN labels(n)[0] AS label, count(n) AS nodeCount
      }
      WITH collect({label: label, count: nodeCount}) AS nodeStats
      CALL {
        MATCH ()-[r]->() RETURN type(r) AS relType, count(r) AS relCount
      }
      RETURN 
        nodeStats,
        collect({type: relType, count: relCount}) AS relationshipStats
    `
  }
};

module.exports = {
  QUERIES
};
