/**
 * CloudKillChain — Force-Directed Cyber Attack Canvas Visualizer
 * Renders laser attack paths, air-gap severed edge strikes, blast radius halos, and node physics.
 */

class CyberGraphVisualizer {
  constructor(canvasId, containerId) {
    this.canvas = document.getElementById(canvasId);
    this.container = document.getElementById(containerId);
    this.ctx = this.canvas.getContext('2d');

    this.nodes = [];
    this.links = [];
    this.nodeMap = new Map();
    this.severedEdgeIds = new Set();

    // Viewport transform
    this.transform = { x: 0, y: 0, k: 1 };
    this.isDragging = false;
    this.dragNode = null;
    this.hoverNode = null;
    this.selectedNode = null;

    // Highlights
    this.attackPathNodes = new Set();
    this.attackPathLinks = new Set();
    this.blastRadiusNodes = new Set();
    this.activePulses = [];

    // Filter
    this.visibleLabels = new Set(['ThreatActor', 'Vulnerability', 'Entrypoint', 'ComputeAsset', 'IdentityRole', 'DataAsset']);

    // Physics
    this.physicsRunning = true;
    this.alpha = 1.0;

    // Colors (light-mode friendly — saturated but readable on white/light backgrounds)
    this.colors = {
      ThreatActor: '#e11d48',     // Rose-600
      Vulnerability: '#ea580c',   // Orange-600
      Entrypoint: '#7c3aed',      // Violet-700
      ComputeAsset: '#2563eb',    // Blue-600
      IdentityRole: '#d97706',    // Amber-600
      DataAsset: '#059669',       // Emerald-600
      Default: '#64748b'
    };

    this.radii = {
      ThreatActor: 18,
      Vulnerability: 13,
      Entrypoint: 15,
      ComputeAsset: 16,
      IdentityRole: 15,
      DataAsset: 20
    };

    this.initEvents();
    this.resize();
    this.animate();
  }

  resize() {
    const rect = this.container.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    this.width = rect.width;
    this.height = rect.height;
    this.canvas.width = this.width * dpr;
    this.canvas.height = this.height * dpr;
    this.ctx.scale(dpr, dpr);

    if (this.transform.x === 0 && this.transform.y === 0) {
      this.transform.x = this.width / 2;
      this.transform.y = this.height / 2;
    }
  }

  initEvents() {
    window.addEventListener('resize', () => this.resize());

    let startX = 0;
    let startY = 0;

    this.canvas.addEventListener('mousedown', (e) => {
      const mouse = this.getCanvasPoint(e);
      const hit = this.findNodeAt(mouse.x, mouse.y);

      if (hit) {
        this.dragNode = hit;
        this.dragNode.fx = this.dragNode.x;
        this.dragNode.fy = this.dragNode.y;
        this.alpha = 0.3;
      } else {
        this.isDragging = true;
        startX = e.clientX - this.transform.x;
        startY = e.clientY - this.transform.y;
      }
    });

    window.addEventListener('mousemove', (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.clientX - rect.left;
      const clientY = e.clientY - rect.top;
      const mouse = this.getCanvasPoint({ clientX: e.clientX, clientY: e.clientY });

      if (this.dragNode) {
        this.dragNode.x = mouse.x;
        this.dragNode.y = mouse.y;
        this.dragNode.fx = mouse.x;
        this.dragNode.fy = mouse.y;
        this.alpha = 0.2;
      } else if (this.isDragging) {
        this.transform.x = e.clientX - startX;
        this.transform.y = e.clientY - startY;
      } else {
        const prevHover = this.hoverNode;
        this.hoverNode = this.findNodeAt(mouse.x, mouse.y);
        this.canvas.style.cursor = this.hoverNode ? 'pointer' : 'default';

        if (this.hoverNode !== prevHover) {
          this.handleHover(this.hoverNode, clientX, clientY);
        }
      }
    });

    window.addEventListener('mouseup', () => {
      if (this.dragNode) {
        this.dragNode.fx = null;
        this.dragNode.fy = null;
        this.dragNode = null;
      }
      this.isDragging = false;
    });

    this.canvas.addEventListener('click', (e) => {
      const mouse = this.getCanvasPoint(e);
      const hit = this.findNodeAt(mouse.x, mouse.y);
      if (hit && this.onNodeClick) {
        this.selectedNode = hit;
        this.onNodeClick(hit);
      }
    });

    this.canvas.addEventListener('wheel', (e) => {
      e.preventDefault();
      const zoomFactor = e.deltaY < 0 ? 1.1 : 0.9;
      const mouse = this.getCanvasPoint(e);
      this.transform.x = mouse.clientX - (mouse.clientX - this.transform.x) * zoomFactor;
      this.transform.y = mouse.clientY - (mouse.clientY - this.transform.y) * zoomFactor;
      this.transform.k *= zoomFactor;
      this.transform.k = Math.max(0.2, Math.min(4.0, this.transform.k));
    }, { passive: false });
  }

  getCanvasPoint(e) {
    const rect = this.canvas.getBoundingClientRect();
    const clientX = e.clientX - rect.left;
    const clientY = e.clientY - rect.top;
    const x = (clientX - this.transform.x) / this.transform.k;
    const y = (clientY - this.transform.y) / this.transform.k;
    return { x, y, clientX, clientY };
  }

  findNodeAt(x, y) {
    for (let i = this.nodes.length - 1; i >= 0; i--) {
      const n = this.nodes[i];
      if (!this.visibleLabels.has(n.label)) continue;
      const r = (this.radii[n.label] || 15) + 4;
      const dx = n.x - x;
      const dy = n.y - y;
      if (dx * dx + dy * dy < r * r) return n;
    }
    return null;
  }

  setData(nodesData, linksData, severedIds = []) {
    this.nodeMap.clear();
    this.nodes = [];
    this.links = [];
    this.severedEdgeIds = new Set(severedIds);

    nodesData.forEach(n => {
      const label = n.label || (n.labels && n.labels[0]) || 'CloudAsset';
      const nodeObj = {
        ...n,
        label,
        x: (Math.random() - 0.5) * 450,
        y: (Math.random() - 0.5) * 450,
        vx: 0,
        vy: 0
      };
      this.nodeMap.set(n.id, nodeObj);
      this.nodes.push(nodeObj);
    });

    linksData.forEach(l => {
      const sourceId = l.startNode || l.from || (typeof l.source === 'object' ? l.source.id : l.source);
      const targetId = l.endNode || l.to || (typeof l.target === 'object' ? l.target.id : l.target);

      const sourceNode = this.nodeMap.get(sourceId);
      const targetNode = this.nodeMap.get(targetId);

      if (sourceNode && targetNode) {
        this.links.push({
          id: l.id || `edge_${sourceId}_${targetId}_${l.type}`,
          source: sourceNode,
          target: targetNode,
          type: l.type || 'CONNECTS',
          properties: l.properties || {},
          isAirGapped: l.isAirGapped || this.severedEdgeIds.has(l.id)
        });
      }
    });

    this.alpha = 1.0;
  }

  highlightAttackPath(nodeIds) {
    this.attackPathNodes = new Set(nodeIds);
    this.attackPathLinks.clear();
    this.blastRadiusNodes.clear();

    this.links.forEach(link => {
      if (nodeIds.includes(link.source.id) && nodeIds.includes(link.target.id)) {
        this.attackPathLinks.add(link);
      }
    });

    this.activePulses = [];
    for (let i = 0; i < nodeIds.length - 1; i++) {
      const s = this.nodeMap.get(nodeIds[i]);
      const t = this.nodeMap.get(nodeIds[i + 1]);
      if (s && t) {
        this.activePulses.push({
          source: s,
          target: t,
          progress: (i * 0.3) % 1.0,
          speed: 0.012
        });
      }
    }
  }

  highlightBlastRadius(nodeIds) {
    this.blastRadiusNodes = new Set(nodeIds);
    this.attackPathNodes.clear();
    this.attackPathLinks.clear();
    this.activePulses = [];
  }

  clearHighlights() {
    this.attackPathNodes.clear();
    this.attackPathLinks.clear();
    this.blastRadiusNodes.clear();
    this.activePulses = [];
  }

  togglePhysics() {
    this.physicsRunning = !this.physicsRunning;
    if (this.physicsRunning) this.alpha = 0.3;
    return this.physicsRunning;
  }

  resetView() {
    this.transform = { x: this.width / 2, y: this.height / 2, k: 1.0 };
    this.alpha = 0.4;
  }

  zoomBy(factor) {
    this.transform.k = Math.max(0.2, Math.min(4.0, this.transform.k * factor));
  }

  stepPhysics() {
    if (!this.physicsRunning || this.alpha < 0.001) return;

    const repulsion = 1900;
    const springLength = 110;
    const springStrength = 0.04;
    const centerGravity = 0.012;

    for (let i = 0; i < this.nodes.length; i++) {
      const n1 = this.nodes[i];
      if (!this.visibleLabels.has(n1.label)) continue;

      for (let j = i + 1; j < this.nodes.length; j++) {
        const n2 = this.nodes[j];
        if (!this.visibleLabels.has(n2.label)) continue;

        let dx = n2.x - n1.x;
        let dy = n2.y - n1.y;
        let distSq = dx * dx + dy * dy || 1;
        let dist = Math.sqrt(distSq);

        let force = (repulsion / distSq) * this.alpha;
        let fx = (dx / dist) * force;
        let fy = (dy / dist) * force;

        if (n1 !== this.dragNode) { n1.vx -= fx; n1.vy -= fy; }
        if (n2 !== this.dragNode) { n2.vx += fx; n2.vy += fy; }
      }

      if (n1 !== this.dragNode) {
        n1.vx -= n1.x * centerGravity * this.alpha;
        n1.vy -= n1.y * centerGravity * this.alpha;
      }
    }

    this.links.forEach(l => {
      if (!this.visibleLabels.has(l.source.label) || !this.visibleLabels.has(l.target.label)) return;

      let dx = l.target.x - l.source.x;
      let dy = l.target.y - l.source.y;
      let dist = Math.sqrt(dx * dx + dy * dy) || 1;
      let diff = dist - springLength;

      let force = diff * springStrength * this.alpha;
      let fx = (dx / dist) * force;
      let fy = (dy / dist) * force;

      if (l.source !== this.dragNode) { l.source.vx += fx; l.source.vy += fy; }
      if (l.target !== this.dragNode) { l.target.vx -= fx; l.target.vy -= fy; }
    });

    this.nodes.forEach(n => {
      if (n === this.dragNode) return;
      n.vx *= 0.85;
      n.vy *= 0.85;
      n.x += n.vx;
      n.y += n.vy;
    });

    this.alpha = Math.max(0, this.alpha - 0.005);
  }

  animate() {
    this.stepPhysics();
    this.draw();
    requestAnimationFrame(() => this.animate());
  }

  draw() {
    this.ctx.clearRect(0, 0, this.width, this.height);

    // Light pastel background
    const grad = this.ctx.createLinearGradient(0, 0, this.width, this.height);
    grad.addColorStop(0, '#eef2ff');
    grad.addColorStop(0.5, '#f0f4ff');
    grad.addColorStop(1, '#f5f0ff');
    this.ctx.fillStyle = grad;
    this.ctx.fillRect(0, 0, this.width, this.height);

    this.ctx.save();
    this.ctx.translate(this.transform.x, this.transform.y);
    this.ctx.scale(this.transform.k, this.transform.k);

    const hasAttack = this.attackPathNodes.size > 0;
    const hasBlast = this.blastRadiusNodes.size > 0;

    // 1. Draw Links
    this.links.forEach(link => {
      if (!this.visibleLabels.has(link.source.label) || !this.visibleLabels.has(link.target.label)) return;

      const isAttackLink = this.attackPathLinks.has(link);
      const isSevered = link.isAirGapped || this.severedEdgeIds.has(link.id);

      this.ctx.beginPath();
      this.ctx.moveTo(link.source.x, link.source.y);
      this.ctx.lineTo(link.target.x, link.target.y);

      if (isSevered) {
        this.ctx.setLineDash([5, 4]);
        this.ctx.strokeStyle = '#0891b2';
        this.ctx.lineWidth = 2 / this.transform.k;
        this.ctx.shadowColor = 'transparent';
      } else if (isAttackLink) {
        this.ctx.setLineDash([]);
        this.ctx.strokeStyle = '#e11d48';
        this.ctx.lineWidth = 3 / this.transform.k;
        this.ctx.shadowColor = 'rgba(225,29,72,0.35)';
        this.ctx.shadowBlur = 8;
      } else {
        this.ctx.setLineDash([]);
        this.ctx.strokeStyle = hasAttack || hasBlast ? 'rgba(99,102,241,0.10)' : 'rgba(99,102,241,0.22)';
        this.ctx.lineWidth = 1.2 / this.transform.k;
        this.ctx.shadowColor = 'transparent';
      }

      this.ctx.stroke();
      this.ctx.setLineDash([]);
      this.ctx.shadowBlur = 0;
    });

    // 2. Draw Red Laser Attack Pulses
    this.activePulses.forEach(pulse => {
      pulse.progress = (pulse.progress + pulse.speed) % 1.0;
      const px = pulse.source.x + (pulse.target.x - pulse.source.x) * pulse.progress;
      const py = pulse.source.y + (pulse.target.y - pulse.source.y) * pulse.progress;

      this.ctx.beginPath();
      this.ctx.arc(px, py, 5 / this.transform.k, 0, Math.PI * 2);
      this.ctx.fillStyle = '#ff2b56';
      this.ctx.shadowColor = '#ff2b56';
      this.ctx.shadowBlur = 14;
      this.ctx.fill();
      this.ctx.shadowBlur = 0;
    });

    // 3. Draw Nodes
    this.nodes.forEach(node => {
      if (!this.visibleLabels.has(node.label)) return;

      const isHovered = (node === this.hoverNode);
      const isSelected = (node === this.selectedNode);
      const isAttackNode = this.attackPathNodes.has(node.id);
      const isBlastNode = this.blastRadiusNodes.has(node.id);

      const color = this.colors[node.label] || this.colors.Default;
      const baseR = this.radii[node.label] || 15;
      const r = (isHovered || isSelected || isAttackNode || isBlastNode) ? baseR * 1.25 : baseR;

      // Glow halo
      if (isAttackNode) {
        this.ctx.beginPath();
        this.ctx.arc(node.x, node.y, r + 7, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(225,29,72,0.18)';
        this.ctx.fill();
      } else if (isBlastNode) {
        this.ctx.beginPath();
        this.ctx.arc(node.x, node.y, r + 7, 0, Math.PI * 2);
        this.ctx.fillStyle = 'rgba(217,119,6,0.15)';
        this.ctx.fill();
      }

      // Main Node Circle
      this.ctx.beginPath();
      this.ctx.arc(node.x, node.y, r, 0, Math.PI * 2);
      this.ctx.fillStyle = (hasAttack && !isAttackNode) || (hasBlast && !isBlastNode) ? '#d1d5f0' : color;
      this.ctx.shadowColor = (isAttackNode || isHovered) ? color : 'transparent';
      this.ctx.shadowBlur = (isAttackNode || isHovered) ? 10 : 0;
      this.ctx.fill();

      // White inner border for contrast
      this.ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      this.ctx.lineWidth = 2 / this.transform.k;
      this.ctx.stroke();
      this.ctx.shadowBlur = 0;

      // Node Label Text
      const displayName = node.name || node.id;
      const fSize = Math.max(9, Math.min(12, 10.5 / Math.sqrt(this.transform.k)));
      this.ctx.font = `600 ${fSize}px 'Space Grotesk', sans-serif`;
      this.ctx.textAlign = 'center';
      this.ctx.textBaseline = 'top';
      this.ctx.fillStyle = (hasAttack && !isAttackNode) || (hasBlast && !isBlastNode) ? 'rgba(30,41,59,0.25)' : '#1e293b';

      this.ctx.fillText(
        displayName.length > 15 ? displayName.substring(0, 13) + '…' : displayName,
        node.x,
        node.y + r + 6
      );
    });

    this.ctx.restore();
  }

  handleHover(node, clientX, clientY) {
    const tooltip = document.getElementById('cyber-tooltip');
    if (!node) {
      tooltip.style.display = 'none';
      return;
    }

    const color = this.colors[node.label] || '#6366f1';
    tooltip.innerHTML = `
      <div class="tt-name">${node.name || node.id}</div>
      <div class="tt-tag" style="color: ${color}; font-weight:800;">${node.label}${node.isCrownJewel ? ' &nbsp;👑 CROWN JEWEL' : ''}</div>
      <div class="tt-desc">${node.description || node.permissions || node.motivation || node.runtime || 'Click to inspect neighborhood connections.'}</div>
    `;

    tooltip.style.left = `${Math.min(window.innerWidth - 280, clientX + 16)}px`;
    tooltip.style.top = `${Math.min(window.innerHeight - 140, clientY + 16)}px`;
    tooltip.style.display = 'block';
  }
}

window.CyberGraphVisualizer = CyberGraphVisualizer;
