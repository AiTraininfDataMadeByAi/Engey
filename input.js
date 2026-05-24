/* ===== FORGE ENGINE — Input System ===== */

FORGE.Input = {
  keys: {},
  keysDown: {},
  keysUp: {},
  mousePos: { x: 0, y: 0 },
  mouseButtons: {},
  _listeners: [],
  
  init() {
    window.addEventListener('keydown', (e) => {
      if (e.target.tagName === 'INPUT' || e.target.tagName === 'TEXTAREA' || e.target.tagName === 'SELECT') return;
      
      this.keys[e.code] = true;
      this.keysDown[e.code] = true;
      
      // Keyboard shortcuts
      if (!e.ctrlKey && !e.metaKey) {
        switch (e.code) {
          case 'KeyQ': FORGE.Events.emit('tool:changed', 'select'); break;
          case 'KeyW': FORGE.Events.emit('tool:changed', 'move'); break;
          case 'KeyE': FORGE.Events.emit('tool:changed', 'rotate'); break;
          case 'KeyR': FORGE.Events.emit('tool:changed', 'scale'); break;
          case 'KeyF':
            if (FORGE.Renderer) FORGE.Renderer.focusSelected();
            break;
          case 'Delete':
          case 'Backspace':
            if (FORGE.Project.selectedEntity) {
              const id = FORGE.Project.selectedEntity.id;
              FORGE.Project.deselect();
              FORGE.Project.scene.removeEntity(id);
            }
            break;
        }
      }
      
      // Ctrl shortcuts
      if (e.ctrlKey || e.metaKey) {
        switch (e.code) {
          case 'KeyS':
            e.preventDefault();
            FORGE.Project.saveToLocalStorage();
            break;
          case 'KeyZ':
            e.preventDefault();
            FORGE.Events.emit('console:log', 'info', 'Undo (not yet implemented)');
            break;
          case 'KeyD':
            e.preventDefault();
            if (FORGE.Project.selectedEntity) {
              // Duplicate
              const json = FORGE.Project.selectedEntity.serialize();
              json.id = FORGE.Utils.uid();
              json.name = json.name + ' (Copy)';
              const dup = FORGE.Entity.deserialize(json);
              FORGE.Project.scene.addEntity(dup);
              FORGE.Project.select(dup);
            }
            break;
        }
      }
    });
    
    window.addEventListener('keyup', (e) => {
      this.keys[e.code] = false;
      this.keysUp[e.code] = true;
    });
    
    window.addEventListener('mousemove', (e) => {
      this.mousePos.x = e.clientX;
      this.mousePos.y = e.clientY;
    });
    
    window.addEventListener('mousedown', (e) => { this.mouseButtons[e.button] = true; });
    window.addEventListener('mouseup', (e) => { this.mouseButtons[e.button] = false; });
  },
  
  // Called each frame to clear one-frame states
  lateUpdate() {
    this.keysDown = {};
    this.keysUp = {};
  },
  
  // API for game scripts
  getKey(code) { return !!this.keys[code]; },
  getKeyDown(code) { return !!this.keysDown[code]; },
  getKeyUp(code) { return !!this.keysUp[code]; },
  getMouseButton(btn) { return !!this.mouseButtons[btn]; }
};
