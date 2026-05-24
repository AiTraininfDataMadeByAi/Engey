/* ===== FORGE ENGINE — Viewport Controls ===== */

FORGE.Viewport = {
  _currentView: 'scene',
  
  init() {
    // View tabs (Scene/Game)
    document.querySelectorAll('.vp-tab').forEach(tab => {
      tab.addEventListener('click', () => {
        document.querySelectorAll('.vp-tab').forEach(t => t.classList.remove('active'));
        tab.classList.add('active');
        this._currentView = tab.dataset.view;
        FORGE.Renderer._viewMode = this._currentView;
        FORGE.Renderer.rebuildScene();
      });
    });
    
    // Shading mode
    document.getElementById('vp-shading').addEventListener('change', (e) => {
      FORGE.Renderer.setShadingMode(e.target.value);
    });
    
    // Camera view
    document.getElementById('vp-camera').addEventListener('change', (e) => {
      FORGE.Renderer.setViewCamera(e.target.value);
    });
  }
};
