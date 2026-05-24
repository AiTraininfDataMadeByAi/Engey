/* ===== FORGE ENGINE — Event Bus ===== */
FORGE.Events = {
  _listeners: {},
  
  on(event, fn, context) {
    if (!this._listeners[event]) this._listeners[event] = [];
    this._listeners[event].push({ fn, context });
  },
  
  off(event, fn) {
    if (!this._listeners[event]) return;
    this._listeners[event] = this._listeners[event].filter(l => l.fn !== fn);
  },
  
  emit(event, ...args) {
    if (!this._listeners[event]) return;
    for (const l of this._listeners[event]) {
      l.fn.apply(l.context || null, args);
    }
  },
  
  once(event, fn, context) {
    const wrapper = (...args) => {
      this.off(event, wrapper);
      fn.apply(context || null, args);
    };
    this.on(event, wrapper, context);
  }
};

// Common events:
// scene:changed, scene:loaded, scene:saved
// selection:changed (entity)
// gameobject:added (entity), gameobject:removed (id)
// component:added (entity, compName), component:removed (entity, compName)
// play:start, play:pause, play:stop
// tool:changed (toolName)
// console:log (type, message)
// plugin:loaded (pluginInfo)
// viewport:resize
// project:new, project:save, project:load
