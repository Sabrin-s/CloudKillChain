# 🛡️ CloudKillChain — Cloud Attack Path & Blast-Radius Graph Simulator

> **Wexa AI Candidate Take-Home Assignment Submission**  
> **Database Layer**: CognoDB Cloud (openCypher over Bolt Protocol / official Neo4j Driver)  
> **Live Demo**: [Hosted App Demo Link](https://cloudkillchain.onrender.com) *(or run locally in 1 command)*  
> **Author / Candidate**: [Your Name]  
> **Contact**: hr@wexa.ai  

---

## 1. Overview & The Real-World Problem

In modern cloud environments (AWS, GCP, Kubernetes), single misconfigurations rarely trigger catastrophic breaches on their own. Instead, sophisticated adversaries exploit **"Toxic Combinations"**—chaining together seemingly minor vulnerabilities:

$$\text{External Attacker} \xrightarrow{\text{exploits}} \text{Public Ingress} \xrightarrow{\text{lateral move}} \text{K8s Pod} \xrightarrow{\text{assumes}} \text{Overprivileged IAM} \xrightarrow{\text{escalates}} \text{Admin} \xrightarrow{\text{exfiltrates}} \text{Crown Jewel DB}$$

**CloudKillChain** is an interactive Cloud Security Graph Intelligence platform powered by **CognoDB**. It simulates multi-hop cyber attack paths, visualizes blast radiuses in real time, and allows security teams to test **Air-Gap Kill-Chain Remediation** (severing high-leverage connections) with instant risk reduction calculations.

---

## 2. Why a Graph Database? (CognoDB vs Relational SQL)

| Capability | Relational Database (SQL) | Graph Database (CognoDB / openCypher) |
| :--- | :--- | :--- |
| **Multi-Hop Attack Paths (3–8 hops)** | Requires 6+ nested table `JOIN`s or unbounded recursive CTEs. Query latency scales exponentially: $O(n^k)$. | **Index-Free Adjacency**: Traverses memory pointers directly in constant time per hop ($O(1)$ per hop). |
| **Shortest Attack Vector (`shortestPath`)** | Not natively supported. Requires complex Dijkstra algorithms in application code or memory-intensive SQL workarounds. | **Native Native Pathfinding**: Single line of Cypher `shortestPath((attacker)-[*..8]->(target))` executing in $< 5\text{ms}$. |
| **Blast Radius & Reachability** | Computing the transitive closure of all reachable assets requires iterative self-referential CTEs that risk Cartesian explosions. | **Outward Traversal**: `(origin)-[*1..4]->(reachable)` executes seamlessly regardless of schema depth. |
| **Toxic Combinations & Cycle Detection** | Rigid schemas struggle with heterogeneous entity relationships (Pod $\to$ Role $\to$ Policy $\to$ Secret). | **Flexible Property Graph**: Models heterogeneous nodes and typed directional relationships natively. |

---

## 3. Graph Data Model (Schema Diagram)

```mermaid
graph TD
    ThreatActor["👤 ThreatActor\n(FIN7, Lazarus, Insider)"] -->|EXPLOITS| Vulnerability["⚠️ Vulnerability\n(CVE-2024-3094, Leaked STS)"]
    ThreatActor -->|HAS_ACCESS| Entrypoint
    Vulnerability -->|AFFECTS| Entrypoint["🌐 Entrypoint\n(Public API Gateway, Ingress)"]
    Vulnerability -->|AFFECTS| ComputeAsset["💻 ComputeAsset\n(Payment Pod, EC2 Worker)"]
    Entrypoint -->|ROUTES_TRAFFIC_TO| ComputeAsset
    ComputeAsset -->|LATERAL_MOVE| ComputeAsset
    ComputeAsset -->|ASSUMES_ROLE| IdentityRole["🔑 IdentityRole\n(EKS Role, EC2 InstanceProfile)"]
    IdentityRole -->|ESCALATES_TO| IdentityRole
    IdentityRole -->|CAN_READ| DataAsset["👑 DataAsset (Crown Jewel)\n(Postgres PII, Secrets Manager)"]
    ComputeAsset -->|CONNECTS_TO| DataAsset
```

### Node Labels
- `(:ThreatActor)`: Origin of cyber attack (`id`, `name`, `threatLevel`, `motivation`, `origin`).
- `(:Vulnerability)`: Known CVEs and configuration flaws (`id`, `name`, `cvss`, `severity`, `description`).
- `(:Entrypoint)`: Public-facing services (`id`, `name`, `exposure`, `ip`, `port`, `cloudProvider`).
- `(:ComputeAsset)`: Containers, VMs, and serverless compute (`id`, `name`, `env`, `zone`, `runtime`).
- `(:IdentityRole)`: IAM roles, policies, and service accounts (`id`, `name`, `permissions`, `privilegeLevel`).
- `(:DataAsset)`: Databases, buckets, and secret vaults (`id`, `name`, `isCrownJewel`, `sensitivity`, `recordCount`).

### Relationship Types
- `[:EXPLOITS {technique, confidence}]`
- `[:AFFECTS {severity, cvss}]`
- `[:ROUTES_TRAFFIC_TO {protocol, port}]`
- `[:LATERAL_MOVE {vector, port}]`
- `[:ASSUMES_ROLE {authType}]`
- `[:ESCALATES_TO {exploit}]`
- `[:CAN_READ {access}]`
- `[:CONNECTS_TO {port, protocol}]`

---

## 4. Key openCypher Queries Explained

All queries use **parameterized openCypher** executed via the official Neo4j Bolt driver (no string concatenation).

### 1. Multi-Hop Shortest Attack Path Traversal
Finds the most lethal lateral movement route from a threat actor to a crown jewel database:
```cypher
MATCH (attacker:ThreatActor {id: $threatActorId})
MATCH (target:DataAsset {id: $crownJewelId})
MATCH p = shortestPath((attacker)-[*..8]-(target))
RETURN 
  nodes(p) AS pathNodes,
  relationships(p) AS pathRelationships,
  length(p) AS hopCount
```
*Why SQL struggles*: Expressing a variable-length path through 5 different entity types requires multiple recursive CTEs and union tables.

### 2. Multi-Hop Blast Radius Calculation
Traverses 1 to 4 hops outward from any compromised node to identify all exposed assets:
```cypher
MATCH (origin {id: $originId})
MATCH p = (origin)-[*1..4]->(reachable)
RETURN DISTINCT
  reachable.id AS assetId,
  reachable.name AS assetName,
  labels(reachable)[0] AS assetType,
  reachable.isCrownJewel AS isCrownJewel,
  min(length(p)) AS minHopsAway
ORDER BY minHopsAway ASC, isCrownJewel DESC
```

### 3. Toxic IAM Combination Choke-Point Detection
Identifies indirect privilege escalation paths leading into production assets:
```cypher
MATCH (comp:ComputeAsset)-[:ASSUMES_ROLE]->(iam1:IdentityRole)-[:ESCALATES_TO]->(iam2:IdentityRole)-[:CAN_READ]->(crownJewel:DataAsset {isCrownJewel: true})
RETURN 
  comp.name AS vulnerableCompute,
  iam1.name AS initialRole,
  iam2.name AS escalatedAdminRole,
  crownJewel.name AS exposedCrownJewel
```

---

## 5. Setup & Running Locally

### Prerequisites
- Node.js (v18+)
- (Optional) Free CognoDB Cloud Account at [console.cognodb.com](https://console.cognodb.com)

### Step 1: Clone Repository & Install Dependencies
```bash
git clone <your-repo-url>
cd wexa-ai
npm install
```

### Step 2: Configure Environment Variables
Create a `.env` file in the root directory (or copy `.env.example`):
```ini
COGNODB_URI=bolt+s://<instance-id>.databases.cognodb.cloud
COGNODB_USER=cognodb
COGNODB_PASSWORD=your_generated_password_here
PORT=3000
```
> *Note: If `.env` credentials are not configured, the application automatically launches in high-fidelity In-Memory Graph Mode for uninterrupted instant demonstration.*

### Step 3: Seed CognoDB Cloud
Populate your CognoDB Cloud database with realistic cloud infrastructure & threat graph data:
```bash
npm run seed
```

### Step 4: Start the Web Application
```bash
npm start
```
Open **[http://localhost:3000](http://localhost:3000)** in your browser!

---

## 6. How to Provision a Free CognoDB Instance (in 60 seconds)
1. Go to [https://console.cognodb.com/signup](https://console.cognodb.com/signup) and create a free account (no credit card required).
2. Click **Create Instance** $\to$ select the **Free (c0)** tier.
3. Copy the **Bolt Connection URI** (`bolt+s://<id>.databases.cognodb.cloud`) and the generated password for user `cognodb`.
4. Paste them into your `.env` file and run `npm run seed`.

---

## 7. Free Cloud Deployment (Render / Vercel / Railway)

This repository is optimized for **100% free 1-click deployment**:

### Deploying to Render.com (Free Web Service)
1. Push this repo to GitHub.
2. Go to [Render Dashboard](https://dashboard.render.com) $\to$ **New Web Service**.
3. Connect your GitHub repository.
4. Set:
   - **Build Command**: `npm install`
   - **Start Command**: `npm start`
5. Add Environment Variables:
   - `COGNODB_URI`: `bolt+s://<instance-id>.databases.cognodb.cloud`
   - `COGNODB_USER`: `cognodb`
   - `COGNODB_PASSWORD`: `<your-password>`
6. Click **Deploy Web Service**!

---

## 8. Application Features & UI Walkthrough

1. **Cyber-Ops Interactive Command Center**:
   - High-performance HTML5 Canvas Force-Directed graph with custom glowing neon halos and real-time physics.
2. **Red-Team Breach Simulation**:
   - Watch red laser beams pulse node-by-node along the shortest path to crown jewels.
   - Step-by-step MITRE ATT&CK tactic progression logging.
3. **Blue-Team Air-Gap Kill-Chain Breaker**:
   - One-click air-gap remediation of toxic links, instantly proving that the attack route is neutralized ($0\text{ hops}$, $0\%\text{ risk}$).
4. **Blast Radius Analyzer**:
   - Calculates reachability outward from any compromised asset.
5. **Live openCypher Studio & SQL Comparison**:
   - Collapsible live drawer showing exact parameterized queries, execution timing, and architectural comparison against relational SQL bottlenecks.
