/* ===== FORGE ENGINE — Plugin System ===== */

FORGE.Plugins = {
  _registered: {},  // pluginId -> { name, description, version, enabled, init, destroy, panel, menuItems }
  _loaded: {},
  
  /**
   * Register a plugin.
   * 
   * Plugin format:
   * {
   *   id: 'my-plugin',
   *   name: 'My Plugin',
   *   description: 'Does cool stuff',
   *   version: '1.0.0',
   *   
   *   // Optional: add menu items under Tools or Plugins
   *   menuItems: [
   *     { label: 'Open My Tool', action: () => { ... } }
   *   ],
   *   
   *   // Optional: add a panel/tool window
   *   panel: {
   *     title: 'My Tool',
   *     icon: '🔧',
   *     position: 'bottom', // 'bottom', 'modal', 'floating'
   *     html: '<div>...</div>',
   *     css: '...',
   *     onMount: (container) => { ... },
   *     onUnmount: (container) => { ... }
   *   },
   *   
   *   // Optional: add component types
   *   components: {
   *     'MyComponent': {
   *       icon: '🔧',
   *       description: '...',
   *       default: () => ({ myProp: 42 })
   *     }
   *   },
   *   
   *   // Lifecycle
   *   init: () => { ... },
   *   destroy: () => { ... },
   *   update: (dt) => { ... }  // called each frame if playing
   * }
   */
  register(plugin) {
    if (!plugin.id) {
      console.error('Plugin must have an id');
      return;
    }
    
    this._registered[plugin.id] = {
      ...plugin,
      enabled: false
    };
    
    // Register custom components
    if (plugin.components) {
      for (const [name, def] of Object.entries(plugin.components)) {
        FORGE.ComponentDefs[name] = def;
      }
    }
    
    FORGE.Events.emit('plugins:changed');
    FORGE.Events.emit('console:log', 'info', `Plugin registered: ${plugin.name}`);
  },
  
  enable(pluginId) {
    const plugin = this._registered[pluginId];
    if (!plugin) return;
    
    plugin.enabled = true;
    
    // Inject CSS if provided
    if (plugin.panel && plugin.panel.css) {
      const style = document.createElement('style');
      style.id = `plugin-css-${pluginId}`;
      style.textContent = plugin.panel.css;
      document.head.appendChild(style);
    }
    
    // Call init
    try {
      if (plugin.init) plugin.init();
    } catch (e) {
      FORGE.Events.emit('console:log', 'error', `Plugin init error (${plugin.name}): ${e.message}`);
    }
    
    this._loaded[pluginId] = true;
    FORGE.Events.emit('plugin:loaded', plugin);
    FORGE.Events.emit('plugins:changed');
  },
  
  disable(pluginId) {
    const plugin = this._registered[pluginId];
    if (!plugin) return;
    
    plugin.enabled = false;
    
    // Remove CSS
    const style = document.getElementById(`plugin-css-${pluginId}`);
    if (style) style.remove();
    
    // Call destroy
    try {
      if (plugin.destroy) plugin.destroy();
    } catch (e) {}
    
    delete this._loaded[pluginId];
    FORGE.Events.emit('plugins:changed');
  },
  
  toggle(pluginId) {
    const plugin = this._registered[pluginId];
    if (!plugin) return;
    if (plugin.enabled) this.disable(pluginId);
    else this.enable(pluginId);
  },
  
  // Load a plugin from a JS file (string of code)
  loadFromCode(code) {
    try {
      const pluginFactory = new Function('FORGE', code);
      pluginFactory(FORGE);
    } catch (e) {
      FORGE.Events.emit('console:log', 'error', `Plugin load error: ${e.message}`);
    }
  },
  
  // Load from URL
  async loadFromURL(url) {
    try {
      const resp = await fetch(url);
      const code = await resp.text();
      this.loadFromCode(code);
    } catch (e) {
      FORGE.Events.emit('console:log', 'error', `Plugin fetch error: ${e.message}`);
    }
  },
  
  // Open plugin panel in modal
  openPluginPanel(pluginId) {
    const plugin = this._registered[pluginId];
    if (!plugin || !plugin.panel) return;
    
    FORGE.Editor.showModal(plugin.panel.title, plugin.panel.html, (container) => {
      if (plugin.panel.onMount) plugin.panel.onMount(container);
    });
  },
  
  getAll() {
    return Object.values(this._registered);
  }
};
