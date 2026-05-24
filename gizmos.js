/* ===== FORGE ENGINE — Viewport Gizmo (orientation cube) ===== */

FORGE.Gizmos = {
  init() {
    // The orientation gizmo in top-right of viewport
    this._buildOrientationGizmo();
  },
  
  _buildOrientationGizmo() {
    const container = document.getElementById('viewport-gizmo');
    if (!container) return;
    
    container.style.cssText = `
      position: absolute;
      top: 36px;
      right: 12px;
      width: 80px;
      height: 80px;
      z-index: 10;
      pointer-events: auto;
    `;
    
    // Create a mini Three.js scene for the gizmo
    const canvas = document.createElement('canvas');
    canvas.width = 80;
    canvas.height = 80;
    canvas.style.cssText = 'width:80px;height:80px;cursor:pointer;border-radius:50%;';
    container.appendChild(canvas);
    
    // We'll draw a simple CSS/SVG gizmo instead of a second Three.js scene for performance
    this._drawGizmo(canvas);
    
    // Update gizmo orientation each frame
    const update = () => {
      requestAnimationFrame(update);
      if (FORGE.Renderer && FORGE.Renderer.camera) {
        this._drawGizmo(canvas);
      }
    };
    update();
    
    // Click to set view
    canvas.addEventListener('click', (e) => {
      const rect = canvas.getBoundingClientRect();
      const x = (e.clientX - rect.left) / rect.width - 0.5;
      const y = (e.clientY - rect.top) / rect.height - 0.5;
      
      // Determine which axis was clicked based on position
      if (Math.abs(x) > Math.abs(y)) {
        if (x > 0) FORGE.Renderer.setViewCamera('right');
        else FORGE.Renderer.setViewCamera('front');
      } else {
        if (y < 0) FORGE.Renderer.setViewCamera('top');
        else FORGE.Renderer.setViewCamera('perspective');
      }
    });
  },
  
  _drawGizmo(canvas) {
    const ctx = canvas.getContext('2d');
    const w = canvas.width;
    const h = canvas.height;
    const cx = w / 2;
    const cy = h / 2;
    const r = 30;
    
    ctx.clearRect(0, 0, w, h);
    
    // Background circle
    ctx.beginPath();
    ctx.arc(cx, cy, r + 6, 0, Math.PI * 2);
    ctx.fillStyle = 'rgba(13,13,26,0.7)';
    ctx.fill();
    ctx.strokeStyle = 'rgba(100,100,150,0.3)';
    ctx.lineWidth = 1;
    ctx.stroke();
    
    if (!FORGE.Renderer || !FORGE.Renderer.camera) return;
    
    // Get camera rotation
    const cam = FORGE.Renderer.camera;
    const mat = cam.matrixWorldInverse;
    
    // Transform axes through camera view matrix
    const axes = [
      { label: 'X', color: '#f44336', dir: [1, 0, 0] },
      { label: 'Y', color: '#4caf50', dir: [0, 1, 0] },
      { label: 'Z', color: '#2196f3', dir: [0, 0, 1] }
    ];
    
    const projected = axes.map(axis => {
      const [x, y, z] = axis.dir;
      // Apply camera rotation (just the rotation part)
      const px = mat.elements[0] * x + mat.elements[4] * y + mat.elements[8] * z;
      const py = mat.elements[1] * x + mat.elements[5] * y + mat.elements[9] * z;
      const pz = mat.elements[2] * x + mat.elements[6] * y + mat.elements[10] * z;
      return { ...axis, px: px * r, py: -py * r, pz };
    });
    
    // Sort by depth (draw back-to-front)
    projected.sort((a, b) => a.pz - b.pz);
    
    for (const axis of projected) {
      const alpha = axis.pz > 0 ? 1 : 0.3;
      
      // Line
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(cx + axis.px, cy + axis.py);
      ctx.strokeStyle = axis.color;
      ctx.globalAlpha = alpha;
      ctx.lineWidth = 2;
      ctx.stroke();
      
      // Dot/label
      ctx.beginPath();
      ctx.arc(cx + axis.px, cy + axis.py, 6, 0, Math.PI * 2);
      ctx.fillStyle = axis.color;
      ctx.fill();
      
      ctx.fillStyle = '#fff';
      ctx.font = 'bold 7px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(axis.label, cx + axis.px, cy + axis.py);
    }
    
    ctx.globalAlpha = 1;
  }
};
