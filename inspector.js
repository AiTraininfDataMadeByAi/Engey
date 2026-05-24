/* ===== FORGE ENGINE — Inspector Panel ===== */

FORGE.Inspector = {
  _entity: null,
  
  init() {
    FORGE.Events.on('selection:changed', (entity) => {
      this._entity = entity;
      this.refresh();
    });
  },
  
  refresh() {
    const container = document.getElementById('inspector-content');
    if (!container) return;
    container.innerHTML = '';
    
    const entity = this._entity;
    if (!entity) {
      container.innerHTML = '<div class="inspector-empty">Select a GameObject</div>';
      return;
    }
    
    // Name + Active row
    const nameRow = FORGE.Utils.el('div', { class: 'inspector-name-row' });
    
    const activeCheck = FORGE.Utils.el('input', {
      type: 'checkbox',
      class: 'inspector-active-check',
      title: 'Active'
    });
    activeCheck.checked = entity.active;
    activeCheck.addEventListener('change', () => {
      entity.active = activeCheck.checked;
      FORGE.Events.emit('scene:changed');
    });
    nameRow.appendChild(activeCheck);
    
    const nameInput = FORGE.Utils.el('input', {
      type: 'text',
      class: 'inspector-name-input',
      value: entity.name
    });
    nameInput.addEventListener('change', () => {
      entity.name = nameInput.value;
      FORGE.Events.emit('scene:changed');
    });
    nameRow.appendChild(nameInput);
    
    // Tag select
    const tagSelect = FORGE.Utils.el('select', { class: 'inspector-tag-select' });
    ['Untagged', 'Player', 'Enemy', 'NPC', 'Environment', 'UI', 'Trigger'].forEach(tag => {
      const opt = FORGE.Utils.el('option', { value: tag, text: tag });
      if (tag === entity.tag) opt.selected = true;
      tagSelect.appendChild(opt);
    });
    tagSelect.addEventListener('change', () => { entity.tag = tagSelect.value; });
    nameRow.appendChild(tagSelect);
    
    container.appendChild(nameRow);
    
    // Components
    for (const [compName, compData] of Object.entries(entity.components)) {
      if (compName === 'Scripts') {
        // Handle scripts array
        for (const scriptComp of compData) {
          this._buildScriptSection(container, entity, scriptComp);
        }
        continue;
      }
      this._buildComponentSection(container, entity, compName, compData);
    }
    
    // Add Component button
    const addBtn = FORGE.Utils.el('button', {
      class: 'add-component-btn',
      text: '+ Add Component'
    });
    addBtn.addEventListener('click', () => this._showComponentPicker(entity));
    container.appendChild(addBtn);
  },
  
  _buildComponentSection(container, entity, compName, compData) {
    const section = FORGE.Utils.el('div', { class: 'inspector-section' });
    const def = FORGE.ComponentDefs[compName];
    
    // Header
    const header = FORGE.Utils.el('div', { class: 'inspector-section-header' });
    const expand = FORGE.Utils.el('span', { class: 'section-expand open', text: '▶' });
    header.appendChild(expand);
    header.appendChild(FORGE.Utils.el('span', { class: 'section-icon', text: def ? def.icon : '🔧' }));
    header.appendChild(document.createTextNode(compName));
    
    // Remove button (except Transform)
    if (compName !== 'Transform') {
      const removeBtn = FORGE.Utils.el('button', { class: 'component-remove', text: '×', title: 'Remove' });
      removeBtn.addEventListener('click', (e) => {
        e.stopPropagation();
        entity.removeComponent(compName);
        this.refresh();
        FORGE.Renderer.rebuildScene();
      });
      header.appendChild(removeBtn);
    }
    
    section.appendChild(header);
    
    // Body
    const body = FORGE.Utils.el('div', { class: 'inspector-section-body' });
    
    // Build fields based on component data
    this._buildFields(body, entity, compName, compData);
    
    section.appendChild(body);
    
    // Toggle collapse
    header.addEventListener('click', () => {
      body.classList.toggle('collapsed');
      expand.classList.toggle('open');
    });
    
    container.appendChild(section);
  },
  
  _buildScriptSection(container, entity, scriptComp) {
    const section = FORGE.Utils.el('div', { class: 'inspector-section' });
    
    const header = FORGE.Utils.el('div', { class: 'inspector-section-header' });
    const expand = FORGE.Utils.el('span', { class: 'section-expand open', text: '▶' });
    header.appendChild(expand);
    header.appendChild(FORGE.Utils.el('span', { class: 'section-icon', text: '📜' }));
    header.appendChild(document.createTextNode('Script'));
    
    const removeBtn = FORGE.Utils.el('button', { class: 'component-remove', text: '×', title: 'Remove' });
    removeBtn.addEventListener('click', (e) => {
      e.stopPropagation();
      entity.removeComponent('Script', scriptComp._id);
      this.refresh();
    });
    header.appendChild(removeBtn);
    
    section.appendChild(header);
    
    const body = FORGE.Utils.el('div', { class: 'inspector-section-body' });
    
    // Script selection
    const row = FORGE.Utils.el('div', { class: 'insp-row' });
    row.appendChild(FORGE.Utils.el('span', { class: 'insp-label', text: 'Script' }));
    
    const select = FORGE.Utils.el('select', { class: 'insp-select' });
    select.appendChild(FORGE.Utils.el('option', { value: '', text: '(none)' }));
    for (const name of Object.keys(FORGE.Project.scripts)) {
      const opt = FORGE.Utils.el('option', { value: name, text: name });
      if (name === scriptComp.scriptName) opt.selected = true;
      select.appendChild(opt);
    }
    select.addEventListener('change', () => {
      scriptComp.scriptName = select.value;
    });
    row.appendChild(FORGE.Utils.el('div', { class: 'insp-value' }, [select]));
    body.appendChild(row);
    
    header.addEventListener('click', () => {
      body.classList.toggle('collapsed');
      expand.classList.toggle('open');
    });
    
    section.appendChild(body);
    container.appendChild(section);
  },
  
  _buildFields(body, entity, compName, compData) {
    for (const [key, value] of Object.entries(compData)) {
      if (key.startsWith('_')) continue; // Skip internal fields
      
      if (typeof value === 'object' && value !== null && !Array.isArray(value) && ('x' in value)) {
        // Vector3 field
        this._buildVec3Field(body, compData, key, value);
      } else if (typeof value === 'boolean') {
        this._buildBoolField(body, compData, key, value);
      } else if (typeof value === 'number') {
        this._buildNumberField(body, entity, compName, compData, key, value);
      } else if (typeof value === 'string') {
        if (key.toLowerCase().includes('color')) {
          this._buildColorField(body, entity, compName, compData, key, value);
        } else if (key === 'meshType') {
          this._buildSelectField(body, entity, compName, compData, key, value, 
            ['box', 'sphere', 'cylinder', 'plane', 'cone', 'torus', 'capsule']);
        } else if (key === 'type' && compName === 'Light') {
          this._buildSelectField(body, entity, compName, compData, key, value,
            ['point', 'directional', 'spot', 'ambient', 'hemisphere']);
        } else if (key === 'type' && compName === 'Camera') {
          this._buildSelectField(body, entity, compName, compData, key, value,
            ['perspective', 'orthographic']);
        } else if (key === 'type' && compName === 'Rigidbody') {
          this._buildSelectField(body, entity, compName, compData, key, value,
            ['dynamic', 'static', 'kinematic']);
        } else if (key === 'type' && compName === 'Collider') {
          this._buildSelectField(body, entity, compName, compData, key, value,
            ['box', 'sphere', 'capsule', 'mesh']);
        } else if (key === 'material') {
          this._buildSelectField(body, entity, compName, compData, key, value,
            ['standard', 'basic', 'phong', 'physical']);
        } else if (key === 'shape' && compName === 'ParticleSystem') {
          this._buildSelectField(body, entity, compName, compData, key, value,
            ['sphere', 'cone', 'box', 'circle']);
        } else {
          this._buildStringField(body, compData, key, value);
        }
      }
    }
  },
  
  _buildVec3Field(body, compData, key, value) {
    const row = FORGE.Utils.el('div', { class: 'insp-row' });
    row.appendChild(FORGE.Utils.el('span', { class: 'insp-label', text: key }));
    
    const valDiv = FORGE.Utils.el('div', { class: 'insp-value' });
    ['x', 'y', 'z'].forEach(axis => {
      const input = FORGE.Utils.el('input', {
        type: 'number',
        class: `insp-input num vec-${axis}`,
        value: value[axis],
        step: '0.1'
      });
      input.addEventListener('change', () => {
        compData[key][axis] = parseFloat(input.value) || 0;
        FORGE.Renderer.rebuildScene();
      });
      // Drag to change value
      let isDragging = false;
      let startX, startVal;
      input.addEventListener('mousedown', (e) => {
        if (e.target === document.activeElement) return; // Don't drag when focused
      });
      valDiv.appendChild(input);
    });
    
    row.appendChild(valDiv);
    body.appendChild(row);
  },
  
  _buildBoolField(body, compData, key, value) {
    const row = FORGE.Utils.el('div', { class: 'insp-row' });
    row.appendChild(FORGE.Utils.el('span', { class: 'insp-label', text: key }));
    
    const check = FORGE.Utils.el('input', { type: 'checkbox', class: 'insp-check' });
    check.checked = value;
    check.addEventListener('change', () => {
      compData[key] = check.checked;
      FORGE.Renderer.rebuildScene();
    });
    
    row.appendChild(FORGE.Utils.el('div', { class: 'insp-value' }, [check]));
    body.appendChild(row);
  },
  
  _buildNumberField(body, entity, compName, compData, key, value) {
    const row = FORGE.Utils.el('div', { class: 'insp-row' });
    row.appendChild(FORGE.Utils.el('span', { class: 'insp-label', text: key }));
    
    const input = FORGE.Utils.el('input', {
      type: 'number',
      class: 'insp-input',
      value: value,
      step: key.includes('intensity') || key.includes('speed') || key.includes('rate') ? '0.1' : '1'
    });
    input.addEventListener('change', () => {
      compData[key] = parseFloat(input.value) || 0;
      FORGE.Renderer.rebuildScene();
    });
    
    row.appendChild(FORGE.Utils.el('div', { class: 'insp-value' }, [input]));
    body.appendChild(row);
  },
  
  _buildColorField(body, entity, compName, compData, key, value) {
    const row = FORGE.Utils.el('div', { class: 'insp-row' });
    row.appendChild(FORGE.Utils.el('span', { class: 'insp-label', text: key }));
    
    const color = FORGE.Utils.el('input', { type: 'color', class: 'insp-color', value: value });
    const text = FORGE.Utils.el('input', { type: 'text', class: 'insp-input', value: value, style: { width: '80px' } });
    
    color.addEventListener('input', () => {
      compData[key] = color.value;
      text.value = color.value;
      FORGE.Renderer.rebuildScene();
    });
    text.addEventListener('change', () => {
      compData[key] = text.value;
      color.value = text.value;
      FORGE.Renderer.rebuildScene();
    });
    
    row.appendChild(FORGE.Utils.el('div', { class: 'insp-value' }, [color, text]));
    body.appendChild(row);
  },
  
  _buildSelectField(body, entity, compName, compData, key, value, options) {
    const row = FORGE.Utils.el('div', { class: 'insp-row' });
    row.appendChild(FORGE.Utils.el('span', { class: 'insp-label', text: key }));
    
    const select = FORGE.Utils.el('select', { class: 'insp-select' });
    for (const opt of options) {
      const el = FORGE.Utils.el('option', { value: opt, text: opt });
      if (opt === value) el.selected = true;
      select.appendChild(el);
    }
    select.addEventListener('change', () => {
      compData[key] = select.value;
      FORGE.Renderer.rebuildScene();
    });
    
    row.appendChild(FORGE.Utils.el('div', { class: 'insp-value' }, [select]));
    body.appendChild(row);
  },
  
  _buildStringField(body, compData, key, value) {
    const row = FORGE.Utils.el('div', { class: 'insp-row' });
    row.appendChild(FORGE.Utils.el('span', { class: 'insp-label', text: key }));
    
    const input = FORGE.Utils.el('input', { type: 'text', class: 'insp-input', value: value });
    input.addEventListener('change', () => {
      compData[key] = input.value;
    });
    
    row.appendChild(FORGE.Utils.el('div', { class: 'insp-value' }, [input]));
    body.appendChild(row);
  },
  
  _showComponentPicker(entity) {
    let html = '<div class="component-picker">';
    
    for (const [name, def] of Object.entries(FORGE.ComponentDefs)) {
      if (name === 'Transform') continue; // Already has it
      if (entity.hasComponent(name) && name !== 'Script') continue; // Already has it (except scripts)
      
      html += `
        <div class="component-pick-item" data-comp="${name}">
          <div class="cpi-icon">${def.icon}</div>
          <div class="cpi-name">${name}</div>
          <div class="cpi-desc">${def.description}</div>
        </div>
      `;
    }
    
    html += '</div>';
    
    FORGE.Editor.showModal('Add Component', html, (container) => {
      container.querySelectorAll('.component-pick-item').forEach(el => {
        el.addEventListener('click', () => {
          entity.addComponent(el.dataset.comp);
          FORGE.Editor.hideModal();
          this.refresh();
          FORGE.Renderer.rebuildScene();
        });
      });
    });
  }
};
