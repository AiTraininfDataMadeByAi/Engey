/* ===== FORGE ENGINE — Menu Bar ===== */

FORGE.Menubar = {
  _menus: {},
  _openMenu: null,
  
  init() {
    this._defineMenus();
    
    // Menu item clicks
    document.querySelectorAll('.menu-item').forEach(el => {
      el.addEventListener('click', (e) => {
        e.stopPropagation();
        const menuName = el.dataset.menu;
        if (this._openMenu === menuName) {
          this._closeMenu();
        } else {
          this._showMenu(menuName, el);
        }
      });
    });
    
    // Close on click outside
    document.addEventListener('click', () => this._closeMenu());
    
    // Play/Pause/Stop
    document.getElementById('btn-play').addEventListener('click', () => this._play());
    document.getElementById('btn-pause').addEventListener('click', () => this._pause());
    document.getElementById('btn-stop').addEventListener('click', () => this._stop());
  },
  
  _defineMenus() {
    this._menus = {
      file: [
        { label: 'New Project', shortcut: '', action: () => this._newProject() },
        { label: 'Open Project...', shortcut: '', action: () => this._openProject() },
        { sep: true },
        { label: 'Save', shortcut: 'Ctrl+S', action: () => FORGE.Project.saveToLocalStorage() },
        { label: 'Save As File...', shortcut: '', action: () => this._saveAsFile() },
        { sep: true },
        { label: 'Import Asset...', shortcut: '', action: () => document.getElementById('assets-file-input').click() },
      ],
      edit: [
        { label: 'Undo', shortcut: 'Ctrl+Z', action: () => {} , disabled: true },
        { label: 'Redo', shortcut: 'Ctrl+Y', action: () => {} , disabled: true },
        { sep: true },
        { label: 'Duplicate', shortcut: 'Ctrl+D', action: () => this._duplicate() },
        { label: 'Delete', shortcut: 'Del', action: () => this._delete() },
        { sep: true },
        { label: 'Scene Settings...', action: () => this._sceneSettings() },
      ],
      view: [
        { label: 'Perspective', action: () => FORGE.Renderer.setViewCamera('perspective') },
        { label: 'Top', action: () => FORGE.Renderer.setViewCamera('top') },
        { label: 'Front', action: () => FORGE.Renderer.setViewCamera('front') },
        { label: 'Right', action: () => FORGE.Renderer.setViewCamera('right') },
        { sep: true },
        { label: 'Toggle Grid', action: () => FORGE.Renderer.toggleGrid() },
        { label: 'Toggle Snap', action: () => FORGE.Renderer.toggleSnap() },
        { sep: true },
        { label: 'Focus Selected', shortcut: 'F', action: () => FORGE.Renderer.focusSelected() },
      ],
      gameobject: [
        { label: 'Empty Object', action: () => this._addGameObject('Empty') },
        { sep: true },
        { label: 'Cube', action: () => this._addGameObject('Cube') },
        { label: 'Sphere', action: () => this._addGameObject('Sphere') },
        { label: 'Cylinder', action: () => this._addGameObject('Cylinder') },
        { label: 'Plane', action: () => this._addGameObject('Plane') },
        { label: 'Cone', action: () => this._addGameObject('Cone') },
        { label: 'Torus', action: () => this._addGameObject('Torus') },
        { sep: true },
        { label: 'Point Light', action: () => this._addGameObject('PointLight') },
        { label: 'Directional Light', action: () => this._addGameObject('DirectionalLight') },
        { label: 'Spot Light', action: () => this._addGameObject('SpotLight') },
        { label: 'Ambient Light', action: () => this._addGameObject('AmbientLight') },
        { sep: true },
        { label: 'Camera', action: () => this._addGameObject('Camera') },
      ],
      tools: [
        { label: 'Script Editor', action: () => this._switchTab('scripts') },
        { label: 'Console', action: () => this._switchTab('console') },
        { label: 'Asset Browser', action: () => this._switchTab('assets') },
      ],
      plugins: [
        { label: 'Plugin Manager...', action: () => this._pluginManager() },
        { label: 'Load Plugin File...', action: () => this._loadPluginFile() },
        { sep: true },
        // Dynamic plugin entries added here
      ],
      help: [
        { label: 'About ForgeEngine', action: () => this._about() },
        { label: 'Keyboard Shortcuts', action: () => this._shortcuts() },
        { label: 'Plugin API Docs', action: () => this._pluginDocs() },
      ]
    };
  },
  
  _showMenu(name, anchorEl) {
    const menu = this._menus[name];
    if (!menu) return;
    
    const dropdown = document.getElementById('dropdown-menu');
    dropdown.innerHTML = '';
    
    // For plugins menu, add dynamic entries
    let items = [...menu];
    if (name === 'plugins') {
      const plugins = FORGE.Plugins.getAll().filter(p => p.enabled && p.panel);
      if (plugins.length > 0) {
        for (const p of plugins) {
          items.push({ label: `Open: ${p.name}`, action: () => FORGE.Plugins.openPluginPanel(p.id) });
        }
      }
    }
    
    for (const item of items) {
      if (item.sep) {
        dropdown.appendChild(FORGE.Utils.el('div', { class: 'dropdown-sep' }));
      } else {
        const el = FORGE.Utils.el('div', {
          class: 'dropdown-item' + (item.disabled ? ' disabled' : ''),
        }, [
          item.label,
          item.shortcut ? FORGE.Utils.el('span', { class: 'dropdown-shortcut', text: item.shortcut }) : null
        ].filter(Boolean));
        el.addEventListener('click', (e) => {
          e.stopPropagation();
          this._closeMenu();
          if (item.action) item.action();
        });
        dropdown.appendChild(el);
      }
    }
    
    const rect = anchorEl.getBoundingClientRect();
    dropdown.style.left = rect.left + 'px';
    dropdown.style.top = rect.bottom + 'px';
    dropdown.style.display = 'block';
    this._openMenu = name;
  },
  
  _closeMenu() {
    document.getElementById('dropdown-menu').style.display = 'none';
    this._openMenu = null;
  },
  
  _addGameObject(type) {
    const scene = FORGE.Project.scene;
    if (!scene) return;
    
    let entity;
    switch (type) {
      case 'Empty':
        entity = new FORGE.Entity('Empty Object');
        break;
      case 'Cube':
        entity = new FORGE.Entity('Cube');
        entity.addComponent('MeshRenderer');
        entity.components.MeshRenderer.meshType = 'box';
        entity.components.Transform.position.y = 0.5;
        break;
      case 'Sphere':
        entity = new FORGE.Entity('Sphere');
        entity.addComponent('MeshRenderer');
        entity.components.MeshRenderer.meshType = 'sphere';
        entity.components.MeshRenderer.color = '#ff6644';
        entity.components.Transform.position.y = 0.5;
        break;
      case 'Cylinder':
        entity = new FORGE.Entity('Cylinder');
        entity.addComponent('MeshRenderer');
        entity.components.MeshRenderer.meshType = 'cylinder';
        entity.components.MeshRenderer.color = '#44ff88';
        entity.components.Transform.position.y = 0.5;
        break;
      case 'Plane':
        entity = new FORGE.Entity('Plane');
        entity.addComponent('MeshRenderer');
        entity.components.MeshRenderer.meshType = 'plane';
        entity.components.Transform.scale = { x: 5, y: 5, z: 1 };
        entity.components.Transform.rotation.x = -90;
        break;
      case 'Cone':
        entity = new FORGE.Entity('Cone');
        entity.addComponent('MeshRenderer');
        entity.components.MeshRenderer.meshType = 'cone';
        entity.components.MeshRenderer.color = '#ffaa22';
        entity.components.Transform.position.y = 0.5;
        break;
      case 'Torus':
        entity = new FORGE.Entity('Torus');
        entity.addComponent('MeshRenderer');
        entity.components.MeshRenderer.meshType = 'torus';
        entity.components.MeshRenderer.color = '#aa44ff';
        entity.components.Transform.position.y = 1;
        break;
      case 'PointLight':
        entity = new FORGE.Entity('Point Light');
        entity.addComponent('Light');
        entity.components.Light.type = 'point';
        entity.components.Transform.position.y = 3;
        break;
      case 'DirectionalLight':
        entity = new FORGE.Entity('Directional Light');
        entity.addComponent('Light');
        entity.components.Light.type = 'directional';
        entity.components.Transform.position = { x: 5, y: 10, z: 5 };
        entity.components.Transform.rotation = { x: -45, y: 30, z: 0 };
        break;
      case 'SpotLight':
        entity = new FORGE.Entity('Spot Light');
        entity.addComponent('Light');
        entity.components.Light.type = 'spot';
        entity.components.Transform.position.y = 5;
        entity.components.Transform.rotation.x = -90;
        break;
      case 'AmbientLight':
        entity = new FORGE.Entity('Ambient Light');
        entity.addComponent('Light');
        entity.components.Light.type = 'ambient';
        entity.components.Light.intensity = 0.5;
        break;
      case 'Camera':
        entity = new FORGE.Entity('Camera');
        entity.addComponent('Camera');
        entity.components.Transform.position = { x: 0, y: 3, z: 8 };
        entity.components.Transform.rotation.x = -15;
        break;
    }
    
    if (entity) {
      scene.addEntity(entity);
      FORGE.Project.select(entity);
    }
  },
  
  _play() {
    if (FORGE.Renderer._isPlaying) return;
    // Save scene state for restore on stop
    FORGE.Renderer._savedScene = FORGE.Project.scene.serialize();
    FORGE.Renderer._isPlaying = true;
    FORGE.Scripting.startAll();
    FORGE.Physics._enabled = true;
    
    document.getElementById('btn-play').disabled = true;
    document.getElementById('btn-pause').disabled = false;
    document.getElementById('btn-stop').disabled = false;
    document.getElementById('btn-play').style.color = 'var(--accent-green)';
    
    FORGE.Events.emit('play:start');
  },
  
  _pause() {
    FORGE.Renderer._isPlaying = !FORGE.Renderer._isPlaying;
    const btn = document.getElementById('btn-pause');
    btn.style.color = FORGE.Renderer._isPlaying ? '' : 'var(--accent-yellow)';
    FORGE.Events.emit('play:pause');
  },
  
  _stop() {
    FORGE.Renderer._isPlaying = false;
    FORGE.Scripting.stopAll();
    FORGE.Physics._enabled = false;
    
    // Restore scene state
    if (FORGE.Renderer._savedScene) {
      FORGE.Project.scene = FORGE.Scene.deserialize(FORGE.Renderer._savedScene);
      FORGE.Renderer._savedScene = null;
      FORGE.Renderer.rebuildScene();
    }
    
    document.getElementById('btn-play').disabled = false;
    document.getElementById('btn-pause').disabled = true;
    document.getElementById('btn-stop').disabled = true;
    document.getElementById('btn-play').style.color = '';
    document.getElementById('btn-pause').style.color = '';
    
    FORGE.Events.emit('play:stop');
  },
  
  _duplicate() {
    if (!FORGE.Project.selectedEntity) return;
    const json = FORGE.Project.selectedEntity.serialize();
    json.id = FORGE.Utils.uid();
    json.name += ' (Copy)';
    const dup = FORGE.Entity.deserialize(json);
    FORGE.Project.scene.addEntity(dup);
    FORGE.Project.select(dup);
  },
  
  _delete() {
    if (!FORGE.Project.selectedEntity) return;
    const id = FORGE.Project.selectedEntity.id;
    FORGE.Project.deselect();
    FORGE.Project.scene.removeEntity(id);
  },
  
  _newProject() {
    if (!confirm('Create a new project? Unsaved changes will be lost.')) return;
    FORGE.Project.name = 'My Game';
    FORGE.Project.scripts = {};
    FORGE.Project.scene = FORGE.Scene.createDefault();
    FORGE.Project.deselect();
    FORGE.Events.emit('scene:loaded');
    FORGE.Events.emit('console:log', 'info', 'New project created');
  },
  
  _openProject() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.forge';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const text = await file.text();
      if (FORGE.Project.loadFromJSON(text)) {
        FORGE.Events.emit('console:log', 'info', `Project loaded: ${FORGE.Project.name}`);
      }
    };
    input.click();
  },
  
  _saveAsFile() {
    const json = FORGE.Project.saveToJSON();
    const blob = new Blob([json], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = (FORGE.Project.name || 'project') + '.forge.json';
    a.click();
    URL.revokeObjectURL(a.href);
    FORGE.Events.emit('console:log', 'info', 'Project saved to file');
  },
  
  _switchTab(tabName) {
    document.querySelectorAll('#panel-bottom .p-tab').forEach(t => t.classList.remove('active'));
    document.querySelectorAll('#panel-bottom .tab-content').forEach(t => {
      t.style.display = 'none';
      t.classList.remove('active-tab');
    });
    const tab = document.querySelector(`.p-tab[data-tab="${tabName}"]`);
    const content = document.getElementById('tab-' + tabName);
    if (tab) tab.classList.add('active');
    if (content) { content.style.display = 'flex'; content.classList.add('active-tab'); }
  },
  
  _sceneSettings() {
    const s = FORGE.Project.scene.settings;
    const html = `
      <div class="modal-row"><span class="modal-label">Sky Color</span><input type="color" class="insp-color" id="ss-sky" value="${s.skyColor}"></div>
      <div class="modal-row"><span class="modal-label">Ambient Color</span><input type="color" class="insp-color" id="ss-ambient" value="${s.ambientColor}"></div>
      <div class="modal-row"><span class="modal-label">Ambient Int.</span><input type="range" class="insp-range" id="ss-ambient-int" min="0" max="2" step="0.05" value="${s.ambientIntensity}"><span id="ss-ambient-int-val">${s.ambientIntensity}</span></div>
      <div class="modal-row"><span class="modal-label">Fog</span><input type="checkbox" class="insp-check" id="ss-fog" ${s.fogEnabled ? 'checked' : ''}></div>
      <div class="modal-row"><span class="modal-label">Fog Color</span><input type="color" class="insp-color" id="ss-fogcolor" value="${s.fogColor}"></div>
      <div class="modal-row"><span class="modal-label">Fog Near</span><input type="number" class="modal-input" id="ss-fognear" value="${s.fogNear}"></div>
      <div class="modal-row"><span class="modal-label">Fog Far</span><input type="number" class="modal-input" id="ss-fogfar" value="${s.fogFar}"></div>
      <div class="modal-row"><span class="modal-label">Gravity Y</span><input type="number" class="modal-input" id="ss-gravity" value="${s.gravity.y}" step="0.1"></div>
      <br><button class="modal-btn" id="ss-apply">Apply</button>
    `;
    FORGE.Editor.showModal('Scene Settings', html, (container) => {
      container.querySelector('#ss-ambient-int').addEventListener('input', (e) => {
        container.querySelector('#ss-ambient-int-val').textContent = e.target.value;
      });
      container.querySelector('#ss-apply').addEventListener('click', () => {
        s.skyColor = container.querySelector('#ss-sky').value;
        s.ambientColor = container.querySelector('#ss-ambient').value;
        s.ambientIntensity = parseFloat(container.querySelector('#ss-ambient-int').value);
        s.fogEnabled = container.querySelector('#ss-fog').checked;
        s.fogColor = container.querySelector('#ss-fogcolor').value;
        s.fogNear = parseFloat(container.querySelector('#ss-fognear').value);
        s.fogFar = parseFloat(container.querySelector('#ss-fogfar').value);
        s.gravity.y = parseFloat(container.querySelector('#ss-gravity').value);
        FORGE.Renderer.rebuildScene();
        FORGE.Editor.hideModal();
      });
    });
  },
  
  _pluginManager() {
    const plugins = FORGE.Plugins.getAll();
    let html = '<p style="color:var(--text-dim);font-size:12px;margin-bottom:12px;">Manage installed plugins. Load new plugins via JS files.</p>';
    
    if (plugins.length === 0) {
      html += '<p style="color:var(--text-dim);font-size:12px;text-align:center;margin:20px 0;">No plugins installed</p>';
    } else {
      for (const p of plugins) {
        html += `
          <div class="plugin-item">
            <div class="plugin-info">
              <div class="plugin-name">${p.name} <span style="color:var(--text-dim);font-size:10px;">v${p.version || '?'}</span></div>
              <div class="plugin-desc">${p.description || ''}</div>
            </div>
            <button class="plugin-toggle ${p.enabled ? 'enabled' : ''}" data-plugin="${p.id}">${p.enabled ? 'Enabled' : 'Disabled'}</button>
          </div>
        `;
      }
    }
    
    html += `<br><button class="modal-btn secondary" id="pm-load">Load Plugin from File...</button>`;
    
    FORGE.Editor.showModal('Plugin Manager', html, (container) => {
      container.querySelectorAll('.plugin-toggle').forEach(btn => {
        btn.addEventListener('click', () => {
          FORGE.Plugins.toggle(btn.dataset.plugin);
          this._pluginManager(); // Refresh
        });
      });
      container.querySelector('#pm-load').addEventListener('click', () => {
        this._loadPluginFile();
      });
    });
  },
  
  _loadPluginFile() {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.js';
    input.onchange = async (e) => {
      const file = e.target.files[0];
      if (!file) return;
      const code = await file.text();
      FORGE.Plugins.loadFromCode(code);
    };
    input.click();
  },
  
  _about() {
    FORGE.Editor.showModal('About ForgeEngine', `
      <div style="text-align:center;padding:20px;">
        <h2 style="color:var(--accent);font-size:24px;margin-bottom:8px;">⚡ FORGE ENGINE</h2>
        <p style="color:var(--text-dim);font-size:12px;">v0.1.0</p>
        <p style="margin-top:16px;font-size:13px;">A modular, extensible 3D game engine<br>built for the browser.</p>
        <p style="margin-top:12px;color:var(--text-dim);font-size:11px;">GDevelop meets Unity — in your browser.</p>
        <p style="margin-top:16px;font-size:11px;color:var(--text-dim);">Extend with plugins • Script with JavaScript • Build in 3D</p>
      </div>
    `);
  },
  
  _shortcuts() {
    FORGE.Editor.showModal('Keyboard Shortcuts', `
      <table style="width:100%;font-size:12px;border-collapse:collapse;">
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">Q</td><td>Select tool</td></tr>
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">W</td><td>Move tool</td></tr>
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">E</td><td>Rotate tool</td></tr>
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">R</td><td>Scale tool</td></tr>
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">F</td><td>Focus selected</td></tr>
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">Delete</td><td>Delete selected</td></tr>
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">Ctrl+S</td><td>Save project</td></tr>
        <tr style="border-bottom:1px solid var(--border);"><td style="padding:4px 8px;">Ctrl+D</td><td>Duplicate selected</td></tr>
        <tr><td style="padding:4px 8px;">Right-click drag</td><td>Orbit camera</td></tr>
      </table>
    `);
  },
  
  _pluginDocs() {
    FORGE.Editor.showModal('Plugin API', `
      <div style="font-size:12px;line-height:1.8;">
        <p><strong>Creating a Plugin:</strong></p>
        <pre style="background:var(--bg-mid);padding:12px;border-radius:4px;font-size:11px;overflow-x:auto;white-space:pre-wrap;">
// my-plugin.js
FORGE.Plugins.register({
  id: 'my-plugin',
  name: 'My Plugin',
  description: 'A custom tool',
  version: '1.0.0',
  
  // Add menu items
  menuItems: [
    { label: 'My Action', action: () => alert('Hi!') }
  ],
  
  // Add a panel (opened via Plugins menu)
  panel: {
    title: 'My Tool',
    html: '&lt;div&gt;Custom HTML here&lt;/div&gt;',
    css: '.my-class { color: red; }',
    onMount: (el) => { /* el is the container */ },
  },
  
  // Add custom components
  components: {
    'Health': {
      icon: '❤️',
      description: 'Health system',
      default: () => ({ hp: 100, maxHp: 100 })
    }
  },
  
  init() { console.log('Plugin activated!'); },
  destroy() { console.log('Plugin deactivated!'); }
});
        </pre>
        <p style="margin-top:12px;"><strong>Available APIs:</strong></p>
        <ul style="padding-left:20px;">
          <li>FORGE.Project — scene, scripts, selection</li>
          <li>FORGE.Events — event bus (on, off, emit)</li>
          <li>FORGE.Renderer — Three.js access</li>
          <li>FORGE.Assets — asset storage</li>
          <li>FORGE.Scripting — game scripts</li>
          <li>FORGE.Editor — showModal(), hideModal()</li>
          <li>FORGE.Input — keyboard/mouse</li>
        </ul>
      </div>
    `);
  }
};
