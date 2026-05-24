// ===== Example Plugin: Color Randomizer =====
// Load this via Plugins > Load Plugin File...

FORGE.Plugins.register({
  id: 'color-randomizer',
  name: 'Color Randomizer',
  description: 'Randomize colors of all mesh objects in the scene',
  version: '1.0.0',
  
  panel: {
    title: 'Color Randomizer',
    html: `
      <div style="text-align:center;padding:16px;">
        <p style="margin-bottom:16px;font-size:12px;color:var(--text-dim);">
          Click to randomize colors of all MeshRenderer components.
        </p>
        <button id="cr-randomize" class="modal-btn">🎨 Randomize Colors!</button>
        <br><br>
        <button id="cr-grayscale" class="modal-btn secondary">Grayscale</button>
        <button id="cr-warm" class="modal-btn secondary">Warm Tones</button>
        <button id="cr-cool" class="modal-btn secondary">Cool Tones</button>
      </div>
    `,
    onMount: (container) => {
      const randomHex = () => '#' + Math.floor(Math.random()*16777215).toString(16).padStart(6,'0');
      const randomRange = (h1,h2,s1,s2,l1,l2) => {
        const h = Math.floor(Math.random()*(h2-h1)+h1);
        const s = Math.floor(Math.random()*(s2-s1)+s1);
        const l = Math.floor(Math.random()*(l2-l1)+l1);
        return `hsl(${h},${s}%,${l}%)`;
      };
      
      const apply = (colorFn) => {
        const entities = FORGE.Project.scene.getAllEntities();
        let count = 0;
        for (const e of entities) {
          if (e.components.MeshRenderer) {
            e.components.MeshRenderer.color = colorFn();
            count++;
          }
        }
        FORGE.Renderer.rebuildScene();
        FORGE.Events.emit('console:log','info',`Randomized ${count} objects`);
      };
      
      container.querySelector('#cr-randomize').onclick = () => apply(randomHex);
      container.querySelector('#cr-grayscale').onclick = () => apply(() => randomRange(0,0,0,0,20,80));
      container.querySelector('#cr-warm').onclick = () => apply(() => randomRange(0,60,60,100,40,70));
      container.querySelector('#cr-cool').onclick = () => apply(() => randomRange(180,260,60,100,40,70));
    }
  },
  
  init() {
    FORGE.Events.emit('console:log', 'info', '🎨 Color Randomizer plugin activated!');
  },
  
  destroy() {
    FORGE.Events.emit('console:log', 'info', '🎨 Color Randomizer plugin deactivated');
  }
});
