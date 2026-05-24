/* ===== FORGE ENGINE — Toolbar ===== */

FORGE.Toolbar = {
  _currentTool: 'select',
  
  init() {
    document.querySelectorAll('.tool-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        const tool = btn.dataset.tool;
        
        if (tool === 'grid-toggle') {
          FORGE.Renderer.toggleGrid();
          btn.classList.toggle('active');
          return;
        }
        if (tool === 'snap-toggle') {
          FORGE.Renderer.toggleSnap();
          btn.classList.toggle('active');
          return;
        }
        
        this._setTool(tool);
      });
    });
    
    FORGE.Events.on('tool:changed', (tool) => this._setTool(tool));
  },
  
  _setTool(tool) {
    this._currentTool = tool;
    
    // Update button states
    document.querySelectorAll('.tool-btn').forEach(btn => {
      const t = btn.dataset.tool;
      if (t === 'grid-toggle' || t === 'snap-toggle') return;
      btn.classList.toggle('active', t === tool);
    });
    
    FORGE.Renderer._onToolChanged(tool);
    
    // Update status
    const statusEl = document.getElementById('status-left');
    if (statusEl) {
      const names = { select: 'Select', move: 'Move', rotate: 'Rotate', scale: 'Scale' };
      statusEl.textContent = `Tool: ${names[tool] || tool}`;
    }
  }
};
