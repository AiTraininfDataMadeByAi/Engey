/* ===== FORGE ENGINE — App Initialization ===== */

FORGE.Editor = {
  showModal(title, html, onMount) {
    const overlay = document.getElementById('modal-overlay');
    const titleEl = document.getElementById('modal-title');
    const body = document.getElementById('modal-body');
    
    titleEl.textContent = title;
    body.innerHTML = html;
    overlay.style.display = 'flex';
    
    if (onMount) onMount(body);
  },
  
  hideModal() {
    document.getElementById('modal-overlay').style.display = 'none';
  }
};

// Modal close button
document.getElementById('modal-close').addEventListener('click', () => FORGE.Editor.hideModal());
document.getElementById('modal-overlay').addEventListener('click', (e) => {
  if (e.target === e.currentTarget) FORGE.Editor.hideModal();
});

// Bottom panel tab switching
document.querySelectorAll('#panel-bottom .p-tab').forEach(tab => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('#panel-bottom .p-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('#panel-bottom .tab-content').forEach(c => {
      c.style.display = 'none';
      c.classList.remove('active-tab');
    });
    tab.classList.add('active');
    const content = document.getElementById('tab-' + tab.dataset.tab);
    if (content) { content.style.display = 'flex'; content.classList.add('active-tab'); }
  });
});

// ---- BOOT ----
(async function boot() {
  const bar = document.getElementById('load-bar');
  const status = document.getElementById('load-status');
  
  try {
    // Initialize renderer (loads Three.js)
    await FORGE.Renderer.init(document.getElementById('viewport-canvas'));
    bar.style.width = '90%';
    status.textContent = 'Setting up editor...';
    
    // Initialize assets DB
    await FORGE.Assets.init();
    
    // Initialize input
    FORGE.Input.init();
    
    // Initialize physics
    FORGE.Physics.init();
    
    // Initialize editor modules
    FORGE.Menubar.init();
    FORGE.Hierarchy.init();
    FORGE.Inspector.init();
    FORGE.Viewport.init();
    FORGE.Console.init();
    FORGE.AssetsPanel.init();
    FORGE.ScriptEditor.init();
    FORGE.Resize.init();
    FORGE.Toolbar.init();
    FORGE.Gizmos.init();
    
    bar.style.width = '95%';
    
    // Try loading saved project, or create default
    if (!FORGE.Project.loadFromLocalStorage()) {
      FORGE.Project.scene = FORGE.Scene.createDefault();
      FORGE.Events.emit('scene:loaded');
    }
    
    bar.style.width = '100%';
    status.textContent = 'Complete!';
    
    // Hide loading screen, show app
    setTimeout(() => {
      document.getElementById('loading-screen').style.display = 'none';
      document.getElementById('app').style.display = 'block';
      
      // Trigger initial resize
      FORGE.Renderer._onResize();
      FORGE.Renderer.rebuildScene();
      
      FORGE.Events.emit('console:log', 'info', '⚡ ForgeEngine v0.1.0 initialized');
      FORGE.Events.emit('console:log', 'info', 'Scene loaded with ' + 
        (FORGE.Project.scene ? FORGE.Project.scene.getAllEntities().length : 0) + ' entities');
    }, 400);
    
  } catch (err) {
    status.textContent = 'Error: ' + err.message;
    status.style.color = '#f44';
    console.error('Boot error:', err);
  }
})();
