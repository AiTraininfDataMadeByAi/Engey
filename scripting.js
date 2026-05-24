/* ===== FORGE ENGINE — Scripting System ===== */

FORGE.Scripting = {
  _instances: new Map(), // entityId -> [scriptInstances]
  _running: false,
  
  // Default script template
  defaultTemplate: `// ForgeEngine Script
// Available: this.entity, this.transform, this.scene
// Input: FORGE.Input.getKey('KeyW'), etc.
// Time: this.dt (delta time), this.time (total time)

class MyScript {
  // Called once when play starts
  start() {
    console.log('Started:', this.entity.name);
  }
  
  // Called every frame
  update(dt) {
    // Example: rotate the object
    // this.transform.rotation.y += 45 * dt;
  }
  
  // Called when play stops
  onDestroy() {
  }
}

return MyScript;
`,
  
  // Create a new script
  createScript(name) {
    if (!name) name = 'NewScript';
    // Ensure unique name
    let finalName = name;
    let i = 1;
    while (FORGE.Project.scripts[finalName]) {
      finalName = name + i;
      i++;
    }
    FORGE.Project.scripts[finalName] = this.defaultTemplate;
    FORGE.Events.emit('scripts:changed');
    return finalName;
  },
  
  // Start all scripts (play mode)
  startAll() {
    this._instances.clear();
    this._time = 0;
    this._running = true;
    
    const entities = FORGE.Project.scene.getAllEntities();
    for (const entity of entities) {
      if (entity.components.Scripts) {
        for (const scriptComp of entity.components.Scripts) {
          if (!scriptComp.scriptName) continue;
          const code = FORGE.Project.scripts[scriptComp.scriptName];
          if (!code) continue;
          
          try {
            const ScriptClass = new Function(code)();
            const instance = new ScriptClass();
            instance.entity = entity;
            instance.transform = entity.components.Transform;
            instance.scene = FORGE.Project.scene;
            instance.dt = 0;
            instance.time = 0;
            
            if (!this._instances.has(entity.id)) {
              this._instances.set(entity.id, []);
            }
            this._instances.get(entity.id).push(instance);
            
            if (instance.start) instance.start();
          } catch (e) {
            FORGE.Events.emit('console:log', 'error', `Script error in ${scriptComp.scriptName}: ${e.message}`);
          }
        }
      }
    }
    
    FORGE.Events.emit('console:log', 'info', 'Play mode started');
  },
  
  // Update all scripts
  update(dt) {
    if (!this._running) return;
    this._time = (this._time || 0) + dt;
    
    this._instances.forEach((scripts, entityId) => {
      for (const inst of scripts) {
        inst.dt = dt;
        inst.time = this._time;
        try {
          if (inst.update) inst.update(dt);
          // Sync transform back to Three.js
          const entity = FORGE.Project.scene.findEntity(entityId);
          if (entity) {
            const obj = FORGE.Renderer._entityMap.get(entityId);
            if (obj && entity.components.Transform) {
              const t = entity.components.Transform;
              obj.position.set(t.position.x, t.position.y, t.position.z);
              obj.rotation.set(
                FORGE.Utils.degToRad(t.rotation.x),
                FORGE.Utils.degToRad(t.rotation.y),
                FORGE.Utils.degToRad(t.rotation.z)
              );
              obj.scale.set(t.scale.x, t.scale.y, t.scale.z);
            }
          }
        } catch (e) {
          FORGE.Events.emit('console:log', 'error', `Runtime error: ${e.message}`);
          this._running = false;
        }
      }
    });
  },
  
  // Stop all scripts
  stopAll() {
    this._instances.forEach((scripts) => {
      for (const inst of scripts) {
        try {
          if (inst.onDestroy) inst.onDestroy();
        } catch (e) {}
      }
    });
    this._instances.clear();
    this._running = false;
    FORGE.Events.emit('console:log', 'info', 'Play mode stopped');
  }
};
