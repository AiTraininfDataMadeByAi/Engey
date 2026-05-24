// ===== Example Plugin: Terrain Generator =====
// Adds a custom Terrain component and a generation tool

FORGE.Plugins.register({
  id: 'terrain-generator',
  name: 'Terrain Generator',
  description: 'Generate procedural terrain meshes',
  version: '1.0.0',
  
  // Add a custom component
  components: {
    'Terrain': {
      icon: '🏔️',
      description: 'Procedural terrain mesh',
      default: () => ({
        width: 20,
        depth: 20,
        segments: 32,
        heightScale: 3,
        seed: Math.floor(Math.random() * 10000),
        color: '#4a7a4a'
      })
    }
  },
  
  panel: {
    title: 'Terrain Generator',
    html: `
      <div style="padding:8px;">
        <p style="font-size:12px;color:var(--text-dim);margin-bottom:12px;">
          Generate a terrain object in the scene.
        </p>
        <div class="modal-row">
          <span class="modal-label">Width</span>
          <input type="number" class="modal-input" id="tg-width" value="20" min="1">
        </div>
        <div class="modal-row">
          <span class="modal-label">Depth</span>
          <input type="number" class="modal-input" id="tg-depth" value="20" min="1">
        </div>
        <div class="modal-row">
          <span class="modal-label">Segments</span>
          <input type="number" class="modal-input" id="tg-seg" value="32" min="4" max="128">
        </div>
        <div class="modal-row">
          <span class="modal-label">Height</span>
          <input type="number" class="modal-input" id="tg-height" value="3" step="0.5">
        </div>
        <div class="modal-row">
          <span class="modal-label">Seed</span>
          <input type="number" class="modal-input" id="tg-seed" value="42">
        </div>
        <br>
        <button class="modal-btn" id="tg-generate">🏔️ Generate Terrain</button>
      </div>
    `,
    onMount: (container) => {
      container.querySelector('#tg-generate').onclick = () => {
        const w = parseFloat(container.querySelector('#tg-width').value);
        const d = parseFloat(container.querySelector('#tg-depth').value);
        const seg = parseInt(container.querySelector('#tg-seg').value);
        const h = parseFloat(container.querySelector('#tg-height').value);
        const seed = parseInt(container.querySelector('#tg-seed').value);
        
        // Create terrain entity
        const entity = new FORGE.Entity('Terrain');
        entity.addComponent('MeshRenderer');
        entity.components.MeshRenderer.meshType = 'plane';
        entity.components.MeshRenderer.color = '#4a7a4a';
        entity.components.MeshRenderer.material = 'standard';
        entity.components.Transform.scale = { x: w, y: d, z: 1 };
        entity.components.Transform.rotation = { x: -90, y: 0, z: 0 };
        
        FORGE.Project.scene.addEntity(entity);
        FORGE.Project.select(entity);
        
        // After scene rebuild, modify the geometry
        setTimeout(() => {
          const obj = FORGE.Renderer._entityMap.get(entity.id);
          if (obj) {
            obj.traverse(child => {
              if (child.isMesh && child.geometry) {
                const pos = child.geometry.attributes.position;
                // Simple noise using seed
                const noise = (x, y) => {
                  const n = Math.sin(x * 12.9898 + y * 78.233 + seed) * 43758.5453;
                  return n - Math.floor(n);
                };
                for (let i = 0; i < pos.count; i++) {
                  const x = pos.getX(i);
                  const y = pos.getY(i);
                  const height = (noise(x*0.5, y*0.5) + noise(x*0.2, y*0.2)*2) * h / 3;
                  pos.setZ(i, height);
                }
                pos.needsUpdate = true;
                child.geometry.computeVertexNormals();
              }
            });
          }
        }, 100);
        
        FORGE.Editor.hideModal();
        FORGE.Events.emit('console:log', 'info', `Terrain generated: ${w}x${d}, ${seg} segments`);
      };
    }
  },
  
  init() {
    FORGE.Events.emit('console:log', 'info', '🏔️ Terrain Generator plugin activated!');
  }
});
