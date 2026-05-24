/* ===== FORGE ENGINE — Script Editor (fallback textarea) ===== */

FORGE.ScriptEditor = {
  _currentScript: null,
  _editor: null, // Monaco instance or textarea
  _useMonaco: false,
  
  init() {
    // New script button
    document.getElementById('scripts-new').addEventListener('click', () => {
      const name = prompt('Script name:', 'NewScript');
      if (!name) return;
      const finalName = FORGE.Scripting.createScript(name);
      this._refreshList();
      this._selectScript(finalName);
    });
    
    // Script list change
    document.getElementById('scripts-list').addEventListener('change', (e) => {
      this._selectScript(e.target.value);
    });
    
    FORGE.Events.on('scripts:changed', () => this._refreshList());
    FORGE.Events.on('scene:loaded', () => this._refreshList());
    
    // Create fallback editor
    this._createFallbackEditor();
    this._refreshList();
    
    // Try loading Monaco (async, non-blocking)
    this._tryLoadMonaco();
  },
  
  _createFallbackEditor() {
    const container = document.getElementById('script-editor-container');
    if (!container) return;
    
    const textarea = FORGE.Utils.el('textarea', {
      class: 'script-editor-fallback',
      placeholder: 'Create or select a script to edit...',
      spellcheck: 'false'
    });
    
    textarea.addEventListener('input', FORGE.Utils.debounce(() => {
      if (this._currentScript) {
        FORGE.Project.scripts[this._currentScript] = textarea.value;
      }
    }, 300));
    
    container.appendChild(textarea);
    this._editor = textarea;
  },
  
  async _tryLoadMonaco() {
    // Try to load Monaco editor for a better experience
    try {
      // We won't block on this - fallback textarea works fine
      // Monaco would be loaded as a plugin
    } catch (e) {
      // Fallback is already there
    }
  },
  
  _refreshList() {
    const select = document.getElementById('scripts-list');
    if (!select) return;
    
    select.innerHTML = '';
    select.appendChild(FORGE.Utils.el('option', { value: '', text: '-- Select Script --' }));
    
    for (const name of Object.keys(FORGE.Project.scripts)) {
      const opt = FORGE.Utils.el('option', { value: name, text: name });
      if (name === this._currentScript) opt.selected = true;
      select.appendChild(opt);
    }
  },
  
  _selectScript(name) {
    this._currentScript = name;
    
    if (this._editor) {
      if (name && FORGE.Project.scripts[name] !== undefined) {
        this._editor.value = FORGE.Project.scripts[name];
        this._editor.disabled = false;
      } else {
        this._editor.value = '';
        this._editor.disabled = true;
      }
    }
  },
  
  getCurrentCode() {
    if (this._editor) return this._editor.value;
    return '';
  }
};
