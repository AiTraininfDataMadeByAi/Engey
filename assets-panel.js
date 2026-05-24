/* ===== FORGE ENGINE — Assets Panel ===== */

FORGE.AssetsPanel = {
  init() {
    // Import button
    document.getElementById('assets-import').addEventListener('click', () => {
      document.getElementById('assets-file-input').click();
    });
    
    // File input
    document.getElementById('assets-file-input').addEventListener('change', async (e) => {
      for (const file of e.target.files) {
        await FORGE.Assets.importFile(file);
      }
      e.target.value = '';
      this.refresh();
    });
    
    // New folder
    document.getElementById('assets-folder').addEventListener('click', () => {
      FORGE.Events.emit('console:log', 'info', 'Folders coming soon');
    });
    
    FORGE.Events.on('assets:changed', () => this.refresh());
    
    this.refresh();
  },
  
  async refresh() {
    const grid = document.getElementById('assets-grid');
    if (!grid) return;
    grid.innerHTML = '';
    
    const assets = await FORGE.Assets.getAll();
    
    if (assets.length === 0) {
      grid.innerHTML = '<div style="grid-column:1/-1;text-align:center;color:var(--text-dim);font-size:12px;margin-top:20px;">No assets. Click Import to add files.</div>';
      return;
    }
    
    for (const asset of assets) {
      const item = FORGE.Utils.el('div', { class: 'asset-item', 'data-id': asset.id });
      
      // Icon or thumbnail
      if (asset.type === 'texture' && asset.data) {
        const img = FORGE.Utils.el('img', {
          style: { width: '48px', height: '48px', objectFit: 'cover', borderRadius: '4px' }
        });
        img.src = `data:${asset.mimeType};base64,${asset.data}`;
        item.appendChild(img);
      } else {
        item.appendChild(FORGE.Utils.el('div', { class: 'asset-icon', text: FORGE.Assets.getIcon(asset.type) }));
      }
      
      item.appendChild(FORGE.Utils.el('div', { class: 'asset-name', text: asset.name }));
      
      // Click to select
      item.addEventListener('click', () => {
        grid.querySelectorAll('.asset-item').forEach(i => i.classList.remove('selected'));
        item.classList.add('selected');
      });
      
      // Double click to inspect
      item.addEventListener('dblclick', () => {
        this._showAssetInfo(asset);
      });
      
      // Right click
      item.addEventListener('contextmenu', (e) => {
        e.preventDefault();
        if (confirm(`Delete asset "${asset.name}"?`)) {
          FORGE.Assets.remove(asset.id);
        }
      });
      
      grid.appendChild(item);
    }
  },
  
  _showAssetInfo(asset) {
    let preview = '';
    if (asset.type === 'texture') {
      preview = `<img src="data:${asset.mimeType};base64,${asset.data}" style="max-width:100%;max-height:200px;border-radius:4px;margin-bottom:12px;">`;
    }
    
    FORGE.Editor.showModal('Asset: ' + asset.name, `
      ${preview}
      <div class="modal-row"><span class="modal-label">Name</span><span>${asset.name}</span></div>
      <div class="modal-row"><span class="modal-label">Type</span><span>${asset.type}</span></div>
      <div class="modal-row"><span class="modal-label">MIME</span><span>${asset.mimeType}</span></div>
      <div class="modal-row"><span class="modal-label">Size</span><span>${(asset.size / 1024).toFixed(1)} KB</span></div>
      <div class="modal-row"><span class="modal-label">ID</span><span style="font-family:monospace;font-size:10px;">${asset.id}</span></div>
      <br>
      <button class="modal-btn secondary" onclick="FORGE.Assets.remove('${asset.id}'); FORGE.Editor.hideModal();">Delete</button>
    `);
  }
};
