/* ===== FORGE ENGINE — 3D Renderer (Three.js) ===== */

FORGE.Renderer = {
  scene: null,
  camera: null,
  renderer: null,
  orbitControls: null,
  transformControls: null,
  gridHelper: null,
  raycaster: null,
  mouse: null,
  clock: null,
  
  _entityMap: new Map(), // entity.id -> THREE.Object3D
  _objectToEntity: new Map(), // THREE.Object3D.uuid -> entity.id
  _gizmoHelpers: [],
  _lightHelpers: [],
  _cameraHelpers: [],
  
  _frameCount: 0,
  _fpsTime: 0,
  _currentFps: 0,
  _showGrid: true,
  _snapEnabled: false,
  _snapValue: 0.5,
  _currentTool: 'select',
  _isPlaying: false,
  _viewMode: 'scene',
  _shadingMode: 'default',
  
  async init(canvas) {
    // Load Three.js from CDN
    await this._loadThreeJS();
    
    const container = canvas.parentElement;
    const w = container.clientWidth;
    const h = container.clientHeight;
    
    // Scene
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#1e1e30');
    
    // Camera
    this.camera = new THREE.PerspectiveCamera(60, w / h, 0.1, 2000);
    this.camera.position.set(5, 5, 8);
    this.camera.lookAt(0, 0, 0);
    
    // Renderer
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: false });
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.2;
    
    // Grid
    this.gridHelper = new THREE.GridHelper(40, 40, 0x444470, 0x333355);
    this.scene.add(this.gridHelper);
    
    // Axes helper (small)
    const axes = new THREE.AxesHelper(1);
    axes.position.set(0, 0.001, 0);
    this.scene.add(axes);
    
    // Ambient light (editor default)
    this._editorAmbient = new THREE.AmbientLight(0x404060, 0.4);
    this.scene.add(this._editorAmbient);
    
    // Raycaster
    this.raycaster = new THREE.Raycaster();
    this.mouse = new THREE.Vector2();
    
    // Clock
    this.clock = new THREE.Clock();
    
    // Orbit controls
    if (THREE.OrbitControls) {
      this.orbitControls = new THREE.OrbitControls(this.camera, canvas);
      this.orbitControls.enableDamping = true;
      this.orbitControls.dampingFactor = 0.08;
      this.orbitControls.target.set(0, 0, 0);
    }
    
    // Transform controls
    if (THREE.TransformControls) {
      this.transformControls = new THREE.TransformControls(this.camera, canvas);
      this.transformControls.setSize(0.8);
      this.scene.add(this.transformControls);
      
      this.transformControls.addEventListener('dragging-changed', (e) => {
        if (this.orbitControls) this.orbitControls.enabled = !e.value;
      });
      
      this.transformControls.addEventListener('objectChange', () => {
        this._syncTransformToEntity();
      });
    }
    
    // Click detection
    canvas.addEventListener('pointerdown', (e) => this._onPointerDown(e));
    
    // Resize observer
    this._resizeObserver = new ResizeObserver(() => this._onResize());
    this._resizeObserver.observe(container);
    
    // Listen for scene changes
    FORGE.Events.on('scene:loaded', () => this.rebuildScene());
    FORGE.Events.on('scene:changed', () => this._debouncedRebuild());
    FORGE.Events.on('selection:changed', (entity) => this._onSelectionChanged(entity));
    FORGE.Events.on('tool:changed', (tool) => this._onToolChanged(tool));
    FORGE.Events.on('component:added', () => this.rebuildScene());
    FORGE.Events.on('component:removed', () => this.rebuildScene());
    
    this._debouncedRebuild = FORGE.Utils.debounce(() => this.rebuildScene(), 50);
    
    // Start render loop
    this._animate();
  },
  
  async _loadThreeJS() {
    // Load Three.js + controls
    const loadScript = (url) => new Promise((resolve, reject) => {
      // check if already loaded
      if (url.includes('three') && window.THREE) { resolve(); return; }
      const s = document.createElement('script');
      s.src = url;
      s.onload = resolve;
      s.onerror = reject;
      document.head.appendChild(s);
    });
    
    const status = document.getElementById('load-status');
    const bar = document.getElementById('load-bar');
    
    status.textContent = 'Loading Three.js...';
    bar.style.width = '20%';
    await loadScript('https://cdnjs.cloudflare.com/ajax/libs/three.js/r152/three.min.js');
    
    status.textContent = 'Loading controls...';
    bar.style.width = '50%';
    // OrbitControls
    await loadScript('https://cdn.jsdelivr.net/npm/three@0.152.0/examples/js/controls/OrbitControls.js');
    
    status.textContent = 'Loading transform gizmos...';
    bar.style.width = '70%';
    await loadScript('https://cdn.jsdelivr.net/npm/three@0.152.0/examples/js/controls/TransformControls.js');
    
    bar.style.width = '90%';
    status.textContent = 'Ready!';
  },
  
  _animate() {
    requestAnimationFrame(() => this._animate());
    
    const dt = this.clock.getDelta();
    
    // FPS counter
    this._frameCount++;
    this._fpsTime += dt;
    if (this._fpsTime >= 0.5) {
      this._currentFps = Math.round(this._frameCount / this._fpsTime);
      this._fpsTime = 0;
      this._frameCount = 0;
      const fpsEl = document.getElementById('vp-fps');
      if (fpsEl) fpsEl.textContent = this._currentFps + ' FPS';
    }
    
    // Update controls
    if (this.orbitControls) this.orbitControls.update();
    
    // Run game scripts if playing
    if (this._isPlaying) {
      FORGE.Scripting.update(dt);
    }
    
    // Render
    this.renderer.render(this.scene, this.camera);
  },
  
  _onResize() {
    const container = this.renderer.domElement.parentElement;
    if (!container) return;
    const w = container.clientWidth;
    const h = container.clientHeight;
    if (w <= 0 || h <= 0) return;
    
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    
    FORGE.Events.emit('viewport:resize');
  },
  
  _onPointerDown(e) {
    if (this._currentTool !== 'select' && this.transformControls && this.transformControls.dragging) return;
    
    const canvas = this.renderer.domElement;
    const rect = canvas.getBoundingClientRect();
    this.mouse.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
    this.mouse.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;
    
    this.raycaster.setFromCamera(this.mouse, this.camera);
    
    // Get all selectable objects (exclude grid, helpers, gizmos)
    const selectables = [];
    this._entityMap.forEach((obj, entityId) => {
      obj.traverse(child => {
        if (child.isMesh) selectables.push(child);
      });
    });
    
    const intersects = this.raycaster.intersectObjects(selectables, false);
    
    if (intersects.length > 0) {
      // Find which entity this mesh belongs to
      let obj = intersects[0].object;
      while (obj) {
        if (obj.userData.entityId) {
          const entity = FORGE.Project.scene.findEntity(obj.userData.entityId);
          if (entity) {
            FORGE.Project.select(entity);
            return;
          }
        }
        obj = obj.parent;
      }
    } else {
      // Clicked empty space — only deselect if it's a left-click without dragging intent
      if (e.button === 0 && !e.shiftKey) {
        FORGE.Project.deselect();
      }
    }
  },
  
  _onSelectionChanged(entity) {
    if (this.transformControls) {
      if (entity && this._entityMap.has(entity.id)) {
        const obj = this._entityMap.get(entity.id);
        this.transformControls.attach(obj);
      } else {
        this.transformControls.detach();
      }
    }
    
    // Highlight
    this._entityMap.forEach((obj, id) => {
      obj.traverse(child => {
        if (child.isMesh && child._origMaterial) {
          child.material = child._origMaterial;
        }
      });
    });
    
    if (entity && this._entityMap.has(entity.id)) {
      const obj = this._entityMap.get(entity.id);
      obj.traverse(child => {
        if (child.isMesh) {
          child._origMaterial = child.material;
          child.material = child.material.clone();
          child.material.emissive = new THREE.Color(0x003355);
          child.material.emissiveIntensity = 0.3;
        }
      });
    }
  },
  
  _onToolChanged(tool) {
    this._currentTool = tool;
    if (this.transformControls) {
      switch (tool) {
        case 'move': this.transformControls.setMode('translate'); break;
        case 'rotate': this.transformControls.setMode('rotate'); break;
        case 'scale': this.transformControls.setMode('scale'); break;
        case 'select': this.transformControls.setMode('translate'); break;
      }
      if (this._snapEnabled) {
        this.transformControls.setTranslationSnap(this._snapValue);
        this.transformControls.setRotationSnap(FORGE.Utils.degToRad(15));
        this.transformControls.setScaleSnap(0.25);
      } else {
        this.transformControls.setTranslationSnap(null);
        this.transformControls.setRotationSnap(null);
        this.transformControls.setScaleSnap(null);
      }
    }
  },
  
  _syncTransformToEntity() {
    const entity = FORGE.Project.selectedEntity;
    if (!entity) return;
    const obj = this._entityMap.get(entity.id);
    if (!obj) return;
    
    const t = entity.components.Transform;
    t.position.x = parseFloat(obj.position.x.toFixed(4));
    t.position.y = parseFloat(obj.position.y.toFixed(4));
    t.position.z = parseFloat(obj.position.z.toFixed(4));
    t.rotation.x = parseFloat(FORGE.Utils.radToDeg(obj.rotation.x).toFixed(2));
    t.rotation.y = parseFloat(FORGE.Utils.radToDeg(obj.rotation.y).toFixed(2));
    t.rotation.z = parseFloat(FORGE.Utils.radToDeg(obj.rotation.z).toFixed(2));
    t.scale.x = parseFloat(obj.scale.x.toFixed(4));
    t.scale.y = parseFloat(obj.scale.y.toFixed(4));
    t.scale.z = parseFloat(obj.scale.z.toFixed(4));
    
    // Update inspector without rebuilding scene
    FORGE.Events.emit('selection:changed', entity);
  },
  
  toggleGrid() {
    this._showGrid = !this._showGrid;
    if (this.gridHelper) this.gridHelper.visible = this._showGrid;
  },
  
  toggleSnap() {
    this._snapEnabled = !this._snapEnabled;
    this._onToolChanged(this._currentTool);
    FORGE.Events.emit('console:log', 'info', `Snap: ${this._snapEnabled ? 'ON' : 'OFF'}`);
  },
  
  setViewCamera(view) {
    const d = 15;
    switch (view) {
      case 'perspective':
        this.camera.position.set(5, 5, 8);
        if (this.orbitControls) this.orbitControls.target.set(0, 0, 0);
        break;
      case 'top':
        this.camera.position.set(0, d, 0.01);
        if (this.orbitControls) this.orbitControls.target.set(0, 0, 0);
        break;
      case 'front':
        this.camera.position.set(0, 2, d);
        if (this.orbitControls) this.orbitControls.target.set(0, 2, 0);
        break;
      case 'right':
        this.camera.position.set(d, 2, 0);
        if (this.orbitControls) this.orbitControls.target.set(0, 2, 0);
        break;
    }
    this.camera.lookAt(this.orbitControls ? this.orbitControls.target : new THREE.Vector3());
  },
  
  setShadingMode(mode) {
    this._shadingMode = mode;
    this.rebuildScene();
  },
  
  // ---- Build Three.js objects from scene entities ----
  rebuildScene() {
    if (!this.scene || !FORGE.Project.scene) return;
    
    // Remove old entity objects
    this._entityMap.forEach((obj) => {
      this.scene.remove(obj);
      this._disposeObject(obj);
    });
    this._entityMap.clear();
    this._objectToEntity.clear();
    
    // Remove old helpers
    this._lightHelpers.forEach(h => this.scene.remove(h));
    this._cameraHelpers.forEach(h => this.scene.remove(h));
    this._lightHelpers = [];
    this._cameraHelpers = [];
    
    // Update scene settings
    const settings = FORGE.Project.scene.settings;
    this.scene.background = new THREE.Color(settings.skyColor);
    this._editorAmbient.color.set(settings.ambientColor);
    this._editorAmbient.intensity = settings.ambientIntensity;
    
    if (settings.fogEnabled) {
      this.scene.fog = new THREE.Fog(settings.fogColor, settings.fogNear, settings.fogFar);
    } else {
      this.scene.fog = null;
    }
    
    // Build entities
    const allEntities = FORGE.Project.scene.getAllEntities();
    let triCount = 0;
    
    for (const entity of allEntities) {
      const obj = this._buildEntityObject(entity);
      if (obj) {
        // Set parent in Three.js scene
        if (entity.parent && this._entityMap.has(entity.parent.id)) {
          this._entityMap.get(entity.parent.id).add(obj);
        } else {
          this.scene.add(obj);
        }
        this._entityMap.set(entity.id, obj);
        this._objectToEntity.set(obj.uuid, entity.id);
        entity._threeObj = obj;
        
        // Count tris
        obj.traverse(child => {
          if (child.isMesh && child.geometry) {
            const idx = child.geometry.index;
            triCount += idx ? idx.count / 3 : (child.geometry.attributes.position?.count || 0) / 3;
          }
        });
      }
    }
    
    // Update stats
    const trisEl = document.getElementById('vp-tris');
    const objEl = document.getElementById('vp-objects');
    if (trisEl) trisEl.textContent = Math.round(triCount) + ' tris';
    if (objEl) objEl.textContent = allEntities.length + ' objects';
    
    // Re-attach transform controls to selected
    if (FORGE.Project.selectedEntity) {
      this._onSelectionChanged(FORGE.Project.selectedEntity);
    }
  },
  
  _buildEntityObject(entity) {
    const group = new THREE.Group();
    group.name = entity.name;
    group.userData.entityId = entity.id;
    group.visible = entity.active;
    
    const t = entity.components.Transform;
    if (t) {
      group.position.set(t.position.x, t.position.y, t.position.z);
      group.rotation.set(
        FORGE.Utils.degToRad(t.rotation.x),
        FORGE.Utils.degToRad(t.rotation.y),
        FORGE.Utils.degToRad(t.rotation.z)
      );
      group.scale.set(t.scale.x, t.scale.y, t.scale.z);
    }
    
    // MeshRenderer
    const mr = entity.components.MeshRenderer;
    if (mr) {
      const geom = this._createGeometry(mr.meshType);
      let mat;
      
      if (this._shadingMode === 'wireframe') {
        mat = new THREE.MeshBasicMaterial({ color: mr.color, wireframe: true });
      } else if (this._shadingMode === 'unlit') {
        mat = new THREE.MeshBasicMaterial({ color: mr.color });
      } else {
        switch (mr.material) {
          case 'basic':
            mat = new THREE.MeshBasicMaterial({ color: mr.color });
            break;
          case 'phong':
            mat = new THREE.MeshPhongMaterial({ color: mr.color });
            break;
          case 'physical':
            mat = new THREE.MeshPhysicalMaterial({ color: mr.color, roughness: 0.4, metalness: 0.3 });
            break;
          default:
            mat = new THREE.MeshStandardMaterial({ color: mr.color, roughness: 0.6, metalness: 0.1 });
        }
        mat.wireframe = mr.wireframe;
      }
      
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = mr.castShadow;
      mesh.receiveShadow = mr.receiveShadow;
      mesh.visible = mr.visible;
      mesh.userData.entityId = entity.id;
      group.add(mesh);
    }
    
    // Light
    const lc = entity.components.Light;
    if (lc) {
      let light;
      switch (lc.type) {
        case 'directional':
          light = new THREE.DirectionalLight(lc.color, lc.intensity);
          light.castShadow = lc.castShadow;
          light.shadow.mapSize.set(2048, 2048);
          light.shadow.camera.near = 0.5;
          light.shadow.camera.far = 50;
          light.shadow.camera.left = -15;
          light.shadow.camera.right = 15;
          light.shadow.camera.top = 15;
          light.shadow.camera.bottom = -15;
          // Helper
          const dh = new THREE.DirectionalLightHelper(light, 1);
          this.scene.add(dh);
          this._lightHelpers.push(dh);
          break;
        case 'spot':
          light = new THREE.SpotLight(lc.color, lc.intensity, lc.distance, lc.angle, lc.penumbra, lc.decay);
          light.castShadow = lc.castShadow;
          break;
        case 'ambient':
          light = new THREE.AmbientLight(lc.color, lc.intensity);
          break;
        case 'hemisphere':
          light = new THREE.HemisphereLight(lc.color, lc.groundColor, lc.intensity);
          break;
        default: // point
          light = new THREE.PointLight(lc.color, lc.intensity, lc.distance, lc.decay);
          light.castShadow = lc.castShadow;
          const ph = new THREE.PointLightHelper(light, 0.3);
          this.scene.add(ph);
          this._lightHelpers.push(ph);
      }
      group.add(light);
    }
    
    // Camera component (show helper in editor)
    const cc = entity.components.Camera;
    if (cc && this._viewMode === 'scene') {
      const gameCam = new THREE.PerspectiveCamera(cc.fov, 16/9, cc.near, cc.far);
      const ch = new THREE.CameraHelper(gameCam);
      gameCam.updateProjectionMatrix();
      group.add(gameCam);
      this.scene.add(ch);
      this._cameraHelpers.push(ch);
    }
    
    return group;
  },
  
  _createGeometry(type) {
    switch (type) {
      case 'sphere': return new THREE.SphereGeometry(0.5, 32, 16);
      case 'cylinder': return new THREE.CylinderGeometry(0.5, 0.5, 1, 32);
      case 'plane': return new THREE.PlaneGeometry(1, 1);
      case 'cone': return new THREE.ConeGeometry(0.5, 1, 32);
      case 'torus': return new THREE.TorusGeometry(0.4, 0.15, 16, 32);
      case 'capsule':
        if (THREE.CapsuleGeometry) return new THREE.CapsuleGeometry(0.3, 0.6, 8, 16);
        return new THREE.SphereGeometry(0.5, 32, 16);
      default: return new THREE.BoxGeometry(1, 1, 1); // box
    }
  },
  
  _disposeObject(obj) {
    obj.traverse(child => {
      if (child.geometry) child.geometry.dispose();
      if (child.material) {
        if (Array.isArray(child.material)) child.material.forEach(m => m.dispose());
        else child.material.dispose();
      }
    });
  },
  
  // Focus on selected object
  focusSelected() {
    const entity = FORGE.Project.selectedEntity;
    if (!entity || !this._entityMap.has(entity.id)) return;
    const obj = this._entityMap.get(entity.id);
    const box = new THREE.Box3().setFromObject(obj);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3()).length();
    
    if (this.orbitControls) {
      this.orbitControls.target.copy(center);
    }
    this.camera.position.copy(center).add(new THREE.Vector3(size, size * 0.7, size));
  }
};
