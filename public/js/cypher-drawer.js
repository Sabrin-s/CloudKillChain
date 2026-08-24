/**
 * CloudKillChain — openCypher Console Controller
 */

class CypherDrawer {
  constructor() {
    this.console = document.getElementById('cypher-console');
    this.toggleBtn = document.getElementById('cypher-toggle-btn');
    this.codeDisplay = document.getElementById('code-cypher-display');
    this.paramsDisplay = document.getElementById('code-params-display');
    this.timingDisplay = document.getElementById('cypher-timing');
    this.noteDisplay = document.getElementById('sql-struggle-note');
    this.copyBtn = document.getElementById('btn-copy-cypher');

    this.currentCypher = '';
    this.init();
  }

  init() {
    this.toggleBtn.addEventListener('click', () => {
      this.console.classList.toggle('collapsed');
    });

    this.copyBtn.addEventListener('click', () => {
      if (this.currentCypher) {
        navigator.clipboard.writeText(this.currentCypher).then(() => {
          const orig = this.copyBtn.innerText;
          this.copyBtn.innerText = 'COPIED! ✓';
          setTimeout(() => this.copyBtn.innerText = orig, 1500);
        });
      }
    });
  }

  update(cypher, params = {}, durationMs = 4, meta = null, source = 'live_cognodb') {
    this.currentCypher = (cypher || '').trim();

    this.codeDisplay.innerText = this.currentCypher;
    this.paramsDisplay.innerText = JSON.stringify(params, null, 2);

    const sourceLabel = source === 'live_cognodb' ? 'CognoDB Bolt 5.4' : 'In-Memory Engine';
    this.timingDisplay.innerText = `⏱️ ${durationMs}ms (${sourceLabel})`;

    if (meta && meta.whyRelationalStruggles) {
      this.noteDisplay.innerHTML = `
        <div style="font-weight: 700; color: #fff; margin-bottom: 4px;">${meta.name || 'Graph Attack Path Traversal'}</div>
        <p>${meta.whyRelationalStruggles}</p>
      `;
    }
  }
}

window.CypherDrawer = CypherDrawer;
