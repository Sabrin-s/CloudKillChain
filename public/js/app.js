/**
 * CloudKillChain — Cyber Operations Controller
 */

document.addEventListener('DOMContentLoaded', async () => {
  const graph = new CyberGraphVisualizer('cyber-canvas', 'graph-container');
  const cypherConsole = new CypherDrawer();

  let globalNodes = [];
  let globalRels = [];
  let currentSeveredEdges = new Set();

  // DOM Elements
  const statusBadge = document.getElementById('db-status-badge');
  const statusText = document.getElementById('status-text');
  const hudStatus = document.getElementById('hud-attack-status');
  const hudHopCount = document.getElementById('hud-hop-count');
  const hudRiskScore = document.getElementById('hud-risk-score');
  const intelTimeline = document.getElementById('killchain-timeline');
  const nodeInspector = document.getElementById('node-inspector-view');
  const intelEmpty = document.getElementById('intel-empty-state');
  const intelLivePill = document.getElementById('intel-live-pill');

  // Tabs
  const tabRed = document.getElementById('tab-red-team');
  const tabBlue = document.getElementById('tab-blue-team');
  const tabBlast = document.getElementById('tab-blast-radius');
  const secRed = document.getElementById('section-red-team');
  const secBlue = document.getElementById('section-blue-team');
  const secBlast = document.getElementById('section-blast-radius');

  // Inputs
  const selectThreat = document.getElementById('select-threat-actor');
  const selectCrown = document.getElementById('select-crown-jewel');
  const btnLaunch = document.getElementById('btn-launch-attack');
  const selectBlastOrigin = document.getElementById('select-blast-origin');
  const btnCalcBlast = document.getElementById('btn-calc-blast');
  const btnResetAirgaps = document.getElementById('btn-reset-airgaps');
  const chokePointsList = document.getElementById('choke-points-list');

  // Controls
  document.getElementById('btn-zoom-in').addEventListener('click', () => graph.zoomBy(1.2));
  document.getElementById('btn-zoom-out').addEventListener('click', () => graph.zoomBy(0.8));
  document.getElementById('btn-reset-view').addEventListener('click', () => graph.resetView());
  document.getElementById('btn-toggle-physics').addEventListener('click', (e) => {
    const running = graph.togglePhysics();
    e.target.innerText = running ? '⏸️' : '▶️';
  });

  // Layer filters
  document.querySelectorAll('.cyber-legend-grid input[type="checkbox"]').forEach(cb => {
    cb.addEventListener('change', (e) => {
      const type = e.target.dataset.type;
      if (e.target.checked) graph.visibleLabels.add(type);
      else graph.visibleLabels.delete(type);
      graph.alpha = 0.2;
    });
  });

  // Tab Switcher
  function switchTab(tabName) {
    [tabRed, tabBlue, tabBlast].forEach(t => t.classList.remove('active'));
    [secRed, secBlue, secBlast].forEach(s => s.style.display = 'none');

    if (tabName === 'red') {
      tabRed.classList.add('active');
      secRed.style.display = 'flex';
    } else if (tabName === 'blue') {
      tabBlue.classList.add('active');
      secBlue.style.display = 'flex';
      loadChokePoints();
    } else if (tabName === 'blast') {
      tabBlast.classList.add('active');
      secBlast.style.display = 'flex';
    }
  }

  tabRed.addEventListener('click', () => switchTab('red'));
  tabBlue.addEventListener('click', () => switchTab('blue'));
  tabBlast.addEventListener('click', () => switchTab('blast'));

  // Database Connection Health Check
  async function checkHealth() {
    try {
      const res = await fetch('/api/status');
      const data = await res.json();

      if (data.connection?.connected) {
        statusBadge.style.borderColor = '#10b981';
        statusText.innerText = 'CognoDB Cloud (Live Bolt 5.4)';
        statusText.style.color = '#10b981';
      } else {
        statusBadge.style.borderColor = '#06b6d4';
        statusText.innerText = 'High-Fidelity Cyber Engine';
        statusText.style.color = '#06b6d4';
      }

      if (data.summaryStats?.totalNodes) {
        document.getElementById('total-nodes-badge').innerText = `${data.summaryStats.totalNodes} Assets`;
      }
    } catch (err) {
      statusText.innerText = 'Offline Mode';
    }
  }

  // Load Cloud Subgraph
  async function loadGraph() {
    try {
      const res = await fetch('/api/graph/overview');
      const json = await res.json();

      let nodes = json.data?.nodes || [];
      let rels = json.data?.relationships || [];
      let severed = json.data?.severedEdges || [];

      globalNodes = nodes;
      globalRels = rels;
      currentSeveredEdges = new Set(severed);

      graph.setData(nodes, rels, severed);
      cypherConsole.update(json.cypher, json.params, json.durationMs, json.queryMeta, json.source);

      // Populate blast dropdown
      selectBlastOrigin.innerHTML = nodes.map(n => `
        <option value="${n.id}">${n.name} [${n.label}]</option>
      `).join('');
    } catch (err) {
      console.error(err);
    }
  }

  // Launch Attack Simulation
  async function launchAttack(threatId, targetId) {
    try {
      hudStatus.innerText = 'CALCULATING ATTACK PATH...';
      hudStatus.className = 'hud-stat-value text-amber';

      const res = await fetch(`/api/attack/simulate?threatActorId=${threatId}&crownJewelId=${targetId}`);
      const json = await res.json();
      const data = json.data || {};

      cypherConsole.update(json.cypher, json.params, json.durationMs, json.queryMeta, json.source);

      if (!data.pathFound) {
        // Attack Blocked / Neutralized
        hudStatus.innerText = 'NEUTRALIZED BY AIR-GAP';
        hudStatus.className = 'hud-stat-value text-cyan';
        hudHopCount.innerText = '0 (BLOCKED)';
        hudRiskScore.innerText = '0% (SAFE)';
        intelLivePill.innerText = 'BLOCKED';
        intelLivePill.style.background = 'rgba(6,182,212,0.2)';
        intelLivePill.style.color = '#06b6d4';

        graph.clearHighlights();

        intelEmpty.style.display = 'none';
        nodeInspector.style.display = 'none';
        intelTimeline.style.display = 'flex';

        intelTimeline.innerHTML = `
          <div style="background:rgba(8,145,178,0.08); border:1.5px solid #0891b2; padding:16px; border-radius:10px; text-align:center;">
            <div style="font-size:28px; margin-bottom:6px;">🛡️</div>
            <div style="font-size:13px; font-weight:800; color:#1e293b;">ATTACK ROUTE ELIMINATED</div>
            <div style="font-size:11px; color:#64748b; margin-top:4px;">Adversary reached a severed air-gap link. No path to crown jewel exists.</div>
          </div>
        `;
        return;
      }

      // Attack Path Active
      hudStatus.innerText = 'CRITICAL BREACH ACTIVE';
      hudStatus.className = 'hud-stat-value text-crimson';
      hudHopCount.innerText = `${data.hopCount} HOPS`;
      hudRiskScore.innerText = `${data.riskScore}% (CRITICAL)`;
      intelLivePill.innerText = 'ACTIVE BREACH';
      intelLivePill.style.background = 'rgba(244,63,94,0.2)';
      intelLivePill.style.color = '#f43f5e';

      const pathNodeIds = data.nodes.map(n => n.id);
      graph.highlightAttackPath(pathNodeIds);

      // Render Kill-Chain Timeline
      intelEmpty.style.display = 'none';
      nodeInspector.style.display = 'none';
      intelTimeline.style.display = 'flex';

      intelTimeline.innerHTML = (data.killChainPhases || []).map(step => `
        <div class="killchain-step-card" data-node-id="${step.nodeId}">
          <div class="step-top">
            <span class="step-num">STEP 0${step.step}</span>
            <span class="step-tactic">${step.tactic}</span>
          </div>
          <div class="step-name">${step.name}</div>
          <div style="font-size:10px; font-family:var(--font-mono); color:var(--text-dim);">${step.label}</div>
        </div>
      `).join('');

      // Step click inspection
      intelTimeline.querySelectorAll('.killchain-step-card').forEach(card => {
        card.addEventListener('click', () => {
          const node = graph.nodeMap.get(card.dataset.nodeId);
          if (node) showNodeDetails(node);
        });
      });

    } catch (err) {
      console.error(err);
    }
  }

  // Calculate Blast Radius
  async function runBlastRadius(originId) {
    try {
      hudStatus.innerText = 'BLAST RADIUS SCAN';
      hudStatus.className = 'hud-stat-value text-amber';

      const res = await fetch(`/api/blast-radius?nodeId=${originId}`);
      const json = await res.json();
      const data = json.data || {};

      cypherConsole.update(json.cypher, json.params, json.durationMs, json.queryMeta, json.source);

      const reachableNodeIds = [originId, ...(data.reachableNodes || []).map(r => r.node.id)];
      graph.highlightBlastRadius(reachableNodeIds);

      hudHopCount.innerText = `${data.totalReachable || 0} ASSETS`;
      hudRiskScore.innerText = `${data.compromisedCrownJewelsCount || 0} CROWN JEWELS`;

      intelEmpty.style.display = 'none';
      nodeInspector.style.display = 'none';
      intelTimeline.style.display = 'flex';

      intelTimeline.innerHTML = `
        <div style="font-size:11px; font-weight:800; color:var(--text-main); margin-bottom:4px; text-transform:uppercase; letter-spacing:0.3px;">Reachable from ${data.originNode?.name}:</div>
        ${(data.reachableNodes || []).map(r => `
          <div class="killchain-step-card" style="border-left-color: ${r.node.isCrownJewel ? '#059669' : '#d97706'};">
            <div class="step-top">
              <span class="step-num">${r.hopsAway} HOPS AWAY</span>
              <span class="step-tactic">${r.node.isCrownJewel ? '👑 CROWN JEWEL' : r.node.label}</span>
            </div>
            <div class="step-name">${r.node.name}</div>
          </div>
        `).join('')}
      `;
    } catch (err) {
      console.error(err);
    }
  }

  // Load Choke Points
  async function loadChokePoints() {
    try {
      const res = await fetch('/api/choke-points');
      const json = await res.json();
      const chokes = json.data?.chokePoints || [];

      cypherConsole.update(json.cypher, {}, json.durationMs || 3, json.queryMeta, json.source);

      chokePointsList.innerHTML = chokes.map(cp => {
        const isSevered = currentSeveredEdges.has(cp.edgeId);
        return `
          <div class="choke-item ${isSevered ? 'air-gapped' : ''}">
            <div class="choke-head">
              <span class="choke-title">${cp.sourceName} ➔ ${cp.targetName}</span>
              <span class="choke-pct">${cp.pathsBrokenPct} REDUCTION</span>
            </div>
            <div class="choke-desc">${cp.remediationSummary}</div>
            <button class="btn-sever-edge ${isSevered ? 'active-severed' : ''}" data-edge-id="${cp.edgeId}">
              ${isSevered ? '✓ CONNECTION AIR-GAPPED' : '⚡ SEVER CONNECTION'}
            </button>
          </div>
        `;
      }).join('');

      chokePointsList.querySelectorAll('.btn-sever-edge').forEach(btn => {
        btn.addEventListener('click', async () => {
          const edgeId = btn.dataset.edgeId;
          const toggleRes = await fetch('/api/air-gap/toggle', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ edgeId })
          });
          const toggleJson = await toggleRes.json();
          if (toggleJson.result?.state === 'AIR_GAPPED') {
            currentSeveredEdges.add(edgeId);
          } else {
            currentSeveredEdges.delete(edgeId);
          }
          await loadGraph();
          await loadChokePoints();
          // Auto re-simulate active attack
          await launchAttack(selectThreat.value, selectCrown.value);
        });
      });
    } catch (err) {
      console.error(err);
    }
  }

  // Reset Air Gaps
  btnResetAirgaps.addEventListener('click', async () => {
    await fetch('/api/air-gap/reset', { method: 'POST' });
    currentSeveredEdges.clear();
    await loadGraph();
    await loadChokePoints();
    await launchAttack(selectThreat.value, selectCrown.value);
  });

  // Node Inspector View
  function showNodeDetails(node) {
    intelEmpty.style.display = 'none';
    intelTimeline.style.display = 'none';
    nodeInspector.style.display = 'flex';

    let propsHtml = '';
    const skip = ['id', 'label', 'labels', 'x', 'y', 'vx', 'vy', 'fx', 'fy'];
    for (const [k, v] of Object.entries(node)) {
      if (!skip.includes(k) && typeof v !== 'object') {
        propsHtml += `
          <div style="display:flex; justify-content:space-between; font-size:11px; padding:3px 0; border-bottom:1px solid rgba(255,255,255,0.04);">
            <span style="color:var(--text-dim); font-family:var(--font-mono);">${k}</span>
            <span style="color:#fff; font-weight:600;">${v}</span>
          </div>
        `;
      }
    }

    nodeInspector.innerHTML = `
      <div style="background:var(--bg-card); border:1.5px solid var(--border-subtle); padding:14px; border-radius:var(--radius-lg); box-shadow:var(--shadow-sm);">
        <div style="font-size:14px; font-weight:800; color:var(--text-main);">${node.name || node.id}</div>
        <span class="hud-badge red" style="margin:6px 0; display:inline-block;">${node.label}</span>
        <div style="margin-top:8px;">${propsHtml}</div>
        <button id="btn-blast-from-inspector" class="cyber-btn-blast" style="width:100%; margin-top:10px; padding:8px;">
          💥 SCAN BLAST RADIUS
        </button>
      </div>
    `;

    document.getElementById('btn-blast-from-inspector')?.addEventListener('click', () => {
      runBlastRadius(node.id);
    });
  }

  graph.onNodeClick = (node) => {
    showNodeDetails(node);
  };

  // Buttons & Preset Listeners
  btnLaunch.addEventListener('click', () => {
    launchAttack(selectThreat.value, selectCrown.value);
  });

  btnCalcBlast.addEventListener('click', () => {
    runBlastRadius(selectBlastOrigin.value);
  });

  // Scenario Ribbon Pills
  document.getElementById('btn-scenario-ransomware').addEventListener('click', (e) => {
    document.querySelectorAll('.scenario-btn').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    selectThreat.value = 'TA01';
    selectCrown.value = 'DB01';
    switchTab('red');
    launchAttack('TA01', 'DB01');
  });

  document.getElementById('btn-scenario-apt').addEventListener('click', (e) => {
    document.querySelectorAll('.scenario-btn').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    selectThreat.value = 'TA02';
    selectCrown.value = 'DB02';
    switchTab('red');
    launchAttack('TA02', 'DB02');
  });

  document.getElementById('btn-scenario-insider').addEventListener('click', (e) => {
    document.querySelectorAll('.scenario-btn').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    selectThreat.value = 'TA03';
    selectCrown.value = 'DB03';
    switchTab('red');
    launchAttack('TA03', 'DB03');
  });

  document.getElementById('btn-scenario-chokepoints').addEventListener('click', (e) => {
    document.querySelectorAll('.scenario-btn').forEach(b => b.classList.remove('active'));
    e.currentTarget.classList.add('active');
    switchTab('blue');
  });

  // Global Search
  const searchInput = document.getElementById('global-search-input');
  const searchDropdown = document.getElementById('search-dropdown');

  searchInput.addEventListener('input', async (e) => {
    const q = e.target.value.trim();
    if (q.length < 2) {
      searchDropdown.style.display = 'none';
      return;
    }

    try {
      const res = await fetch(`/api/search?q=${encodeURIComponent(q)}`);
      const json = await res.json();
      const results = json.results || [];

      if (results.length === 0) {
        searchDropdown.innerHTML = '<div style="padding:8px; font-size:11px; color:var(--text-dim);">No assets found</div>';
      } else {
        searchDropdown.innerHTML = results.map(r => `
          <div class="search-item" data-id="${r.id}" style="padding:6px 10px; cursor:pointer; display:flex; justify-content:space-between; border-bottom:1px solid rgba(255,255,255,0.03);">
            <span style="font-size:12px; font-weight:600; color:#fff;">${r.name}</span>
            <span style="font-size:9px; font-family:var(--font-mono); color:var(--text-dim);">${r.label}</span>
          </div>
        `).join('');

        searchDropdown.querySelectorAll('.search-item').forEach(item => {
          item.addEventListener('click', () => {
            const node = graph.nodeMap.get(item.dataset.id);
            if (node) {
              graph.selectedNode = node;
              showNodeDetails(node);
              searchDropdown.style.display = 'none';
              searchInput.value = '';
            }
          });
        });
      }
      searchDropdown.style.display = 'block';
    } catch (err) {
      console.error(err);
    }
  });

  document.addEventListener('click', (e) => {
    if (!searchInput.contains(e.target) && !searchDropdown.contains(e.target)) {
      searchDropdown.style.display = 'none';
    }
  });

  // Initial Boot
  await checkHealth();
  await loadGraph();
  await launchAttack('TA01', 'DB01');
});
