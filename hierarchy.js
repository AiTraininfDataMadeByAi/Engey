/* ===== FORGE ENGINE — Hierarchy Panel ===== */

FORGE.Hierarchy = {
  _expandedNodes: new Set(),
  _searchFilter: '',
  
  init() {
    this.refresh();
    
    // Events
    FORGE.Events.on('scene:loaded', () => this.refresh());
    FORGE.Events.on('scene:changed', () => this.refresh());
    FORGE.Events.on('gameobject:added', () => this.refresh());
    FORGE.Events.on('gameobject:removed', () => this.refresh());
    FORGE.Events.on('selection:changed', () => this.refresh());
    
    // Add button
    document.getElementById('hierarchy-add').addEventListener('click', (e) => {
      e.stopPropagation();
      this._showAddMenu(e);
    });
    
    // Search
    document.getElementById('hierarchy-search').addEventListener('input', (e) => {
      this._searchFilter = e.target.value.toLowerCase();
      this.refresh();
    });
  },
  
  refresh() {
    const container = document.getElementById('hierarchy-tree');
    if (!container) return;
    container.innerHTML = '';
    
    const scene = FORGE.Project.scene;
    if (!scene) return;
    
    // Scene name header
    const sceneHeader = FORGE.Utils.el('div', {
      class: 'hierarchy-node',
      style: { fontWeight: '600', color: 'var(--accent)', paddingLeft: '4px' }
    }, [
      FORGE.Utils.el('span', { class: 'node-icon', text: '🎬' }),
      document.createTextNode(scene.name)
    ]);
    container.appendChild(sceneHeader);
    
    // Build tree
    for (const entity of scene.entities) {
      this._buildNode(container, entity, 0);
    }
  },
  
  _buildNode(parent, entity, depth) {
    // Filter
    if (this._searchFilter && !entity.name.toLowerCase().includes(this._searchFilter)) {
      // Check children
      let hasVisibleChild = false;
      for (const child of entity.children) {
        if (child.name.toLowerCase().includes(this._searchFilter)) {
          hasVisibleChild = true;
          break;
        }
      }
      if (!hasVisibleChild) return;
    }
    
    const isSelected = FORGE.Project.selectedEntity && FORGE.Project.selectedEntity.id === entity.id;
    const hasChildren = entity.children.length > 0;
    const isExpanded = this._expandedNodes.has(entity.id);
    
    const node = FORGE.Utils.el('div', {
      class: 'hierarchy-node' + (isSelected ? ' selected' : ''),
      style: { paddingLeft: (8 + depth * 16) + 'px' },
      'data-id': entity.id
    });
    
    // Expand/collapse toggle
    if (hasChildren) {
      const expander = FORGE.Utils.el('span', {
        class: 'node-expand',
        text: isExpanded ? '▼' : '▶'
      });
      expander.addEventListener('click', (e) => {
        e.stopPropagation();
        if (this._expandedNodes.has(entity.id)) {
          this._expandedNodes.delete(entity.id);
        } else {
          this._expandedNodes.add(entity.id);
        }
        this.refresh();
      });
      node.appendChild(expander);
    } else {
      node.appendChild(FORGE.Utils.el('span', { class: 'node-expand', text: ' ' }));
    }
    
    // Icon
    const icon = this._getEntityIcon(entity);
    node.appendChild(FORGE.Utils.el('span', { class: 'node-icon', text: icon }));
    
    // Name
    node.appendChild(document.createTextNode(entity.name));
    
    // Inactive indicator
    if (!entity.active) {
      node.style.opacity = '0.4';
    }
    
    // Click to select
    node.addEventListener('click', (e) => {
      e.stopPropagation();
      FORGE.Project.select(entity);
    });
    
    // Double-click to rename
    node.addEventListener('dblclick', (e) => {
      e.stopPropagation();
      const newName = prompt('Rename:', entity.name);
      if (newName !== null && newName.trim()) {
        entity.name = newName.trim();
        FORGE.Events.emit('scene:changed');
      }
    });
    
    // Right-click context menu
    node.addEventListener('contextmenu', (e) => {
      e.preventDefault();
      e.stopPropagation();
      this._showContextMenu(e, entity);
    });
    
    parent.appendChild(node);
    
    // Children
    if (hasChildren && isExpanded) {
      const childContainer = FORGE.Utils.el('div', { class: 'hierarchy-children' });
      for (const child of entity.children) {
        this._buildNode(childContainer, child, depth + 1);
      }
      parent.appendChild(childContainer);
    }
  },
  
  _getEntityIcon(entity) {
    if (entity.components.Camera) return '📷';
    if (entity.components.Light) return '💡';
    if (entity.components.MeshRenderer) return '🧊';
    if (entity.components.ParticleSystem) return '✨';
    if (entity.components.AudioSource) return '🔊';
    return '⬜';
  },
  
  _showAddMenu(e) {
    const items = [
      { label: 'Empty', type: 'Empty' },
      null,
      { label: 'Cube', type: 'Cube' },
      { label: 'Sphere', type: 'Sphere' },
      { label: 'Cylinder', type: 'Cylinder' },
      { label: 'Plane', type: 'Plane' },
      { label: 'Cone', type: 'Cone' },
      { label: 'Torus', type: 'Torus' },
      null,
      { label: 'Point Light', type: 'PointLight' },
      { label: 'Dir. Light', type: 'DirectionalLight' },
      { label: 'Camera', type: 'Camera' },
    ];
    
    this._showDropdown(e, items.map(item => {
      if (!item) return { sep: true };
      return { label: item.label, action: () => FORGE.Menubar._addGameObject(item.type) };
    }));
  },
  
  _showContextMenu(e, entity) {
    this._showDropdown(e, [
      { label: 'Rename', action: () => {
        const n = prompt('Rename:', entity.name);
        if (n !== null && n.trim()) { entity.name = n.trim(); FORGE.Events.emit('scene:changed'); }
      }},
      { label: 'Duplicate', action: () => {
        const json = entity.serialize();
        json.id = FORGE.Utils.uid();
        json.name += ' (Copy)';
        FORGE.Project.scene.addEntity(FORGE.Entity.deserialize(json));
      }},
      { sep: true },
      { label: 'Add Child', action: () => {
        const child = new FORGE.Entity('Child');
        entity.addChild(child);
        FORGE.Events.emit('scene:changed');
      }},
      { sep: true },
      { label: 'Delete', action: () => {
        FORGE.Project.deselect();
        FORGE.Project.scene.removeEntity(entity.id);
      }}
    ]);
  },
  
  _showDropdown(e, items) {
    const dropdown = document.getElementById('dropdown-menu');
    dropdown.innerHTML = '';
    
    for (const item of items) {
      if (item.sep) {
        dropdown.appendChild(FORGE.Utils.el('div', { class: 'dropdown-sep' }));
      } else {
        const el = FORGE.Utils.el('div', { class: 'dropdown-item', text: item.label });
        el.addEventListener('click', (ev) => {
          ev.stopPropagation();
          dropdown.style.display = 'none';
          if (item.action) item.action();
        });
        dropdown.appendChild(el);
      }
    }
    
    dropdown.style.left = e.clientX + 'px';
    dropdown.style.top = e.clientY + 'px';
    dropdown.style.display = 'block';
    
    const close = () => {
      dropdown.style.display = 'none';
      document.removeEventListener('click', close);
    };
    setTimeout(() => document.addEventListener('click', close), 0);
  }
};
