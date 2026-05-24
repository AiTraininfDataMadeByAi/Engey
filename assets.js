/* ===== FORGE ENGINE — Asset Manager (IndexedDB) ===== */

FORGE.Assets = {
  db: null,
  _cache: new Map(),
  
  async init() {
    return new Promise((resolve, reject) => {
      const req = indexedDB.open('ForgeEngine_Assets', 1);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains('assets')) {
          db.createObjectStore('assets', { keyPath: 'id' });
        }
      };
      req.onsuccess = (e) => {
        this.db = e.target.result;
        resolve();
      };
      req.onerror = (e) => {
        console.error('IndexedDB error:', e);
        resolve(); // Don't block on DB failure
      };
    });
  },
  
  async store(asset) {
    // asset: { id, name, type, mimeType, data (ArrayBuffer or base64), size, folder }
    if (!this.db) return;
    return new Promise((resolve, reject) => {
      const tx = this.db.transaction('assets', 'readwrite');
      tx.objectStore('assets').put(asset);
      tx.oncomplete = () => {
        this._cache.set(asset.id, asset);
        FORGE.Events.emit('assets:changed');
        resolve(asset);
      };
      tx.onerror = reject;
    });
  },
  
  async get(id) {
    if (this._cache.has(id)) return this._cache.get(id);
    if (!this.db) return null;
    return new Promise((resolve) => {
      const tx = this.db.transaction('assets', 'readonly');
      const req = tx.objectStore('assets').get(id);
      req.onsuccess = () => {
        if (req.result) this._cache.set(id, req.result);
        resolve(req.result || null);
      };
      req.onerror = () => resolve(null);
    });
  },
  
  async getAll() {
    if (!this.db) return [];
    return new Promise((resolve) => {
      const tx = this.db.transaction('assets', 'readonly');
      const req = tx.objectStore('assets').getAll();
      req.onsuccess = () => {
        for (const a of req.result) this._cache.set(a.id, a);
        resolve(req.result);
      };
      req.onerror = () => resolve([]);
    });
  },
  
  async remove(id) {
    if (!this.db) return;
    return new Promise((resolve) => {
      const tx = this.db.transaction('assets', 'readwrite');
      tx.objectStore('assets').delete(id);
      tx.oncomplete = () => {
        this._cache.delete(id);
        FORGE.Events.emit('assets:changed');
        resolve();
      };
    });
  },
  
  async importFile(file) {
    const id = FORGE.Utils.uid();
    const data = await file.arrayBuffer();
    const type = this._getAssetType(file.type, file.name);
    
    const asset = {
      id,
      name: file.name,
      type,
      mimeType: file.type,
      data: this._arrayBufferToBase64(data),
      size: file.size,
      folder: '/',
      created: Date.now()
    };
    
    await this.store(asset);
    FORGE.Events.emit('console:log', 'info', `Imported: ${file.name} (${type})`);
    return asset;
  },
  
  _getAssetType(mime, name) {
    if (mime.startsWith('image/')) return 'texture';
    if (mime.startsWith('audio/')) return 'audio';
    if (mime.startsWith('video/')) return 'video';
    if (name.endsWith('.glb') || name.endsWith('.gltf') || name.endsWith('.obj') || name.endsWith('.fbx')) return 'model';
    if (name.endsWith('.js')) return 'script';
    if (name.endsWith('.json')) return 'data';
    return 'other';
  },
  
  _arrayBufferToBase64(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  },
  
  _base64ToArrayBuffer(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  },
  
  getAssetURL(asset) {
    if (!asset || !asset.data) return null;
    const buffer = this._base64ToArrayBuffer(asset.data);
    const blob = new Blob([buffer], { type: asset.mimeType });
    return URL.createObjectURL(blob);
  },
  
  getIcon(type) {
    const icons = {
      texture: '🖼️',
      audio: '🎵',
      model: '🧊',
      script: '📜',
      data: '📄',
      video: '🎬',
      other: '📁'
    };
    return icons[type] || '📁';
  }
};
