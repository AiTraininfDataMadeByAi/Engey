/* ===== FORGE ENGINE — Panel Resize Handles ===== */

FORGE.Resize = {
  init() {
    // Vertical resize (left/right panels)
    document.querySelectorAll('.resize-handle').forEach(handle => {
      let startX, startWidth, panel, side;
      
      const onMouseDown = (e) => {
        e.preventDefault();
        handle.classList.add('active');
        startX = e.clientX;
        side = handle.dataset.resize;
        
        if (side === 'left') {
          panel = document.getElementById('panel-left');
          startWidth = panel.offsetWidth;
        } else {
          panel = document.getElementById('panel-right');
          startWidth = panel.offsetWidth;
        }
        
        const onMouseMove = (e) => {
          const dx = e.clientX - startX;
          let newWidth;
          if (side === 'left') {
            newWidth = startWidth + dx;
          } else {
            newWidth = startWidth - dx;
          }
          newWidth = FORGE.Utils.clamp(newWidth, 150, 500);
          panel.style.width = newWidth + 'px';
          
          // Trigger viewport resize
          FORGE.Events.emit('viewport:resize');
        };
        
        const onMouseUp = () => {
          handle.classList.remove('active');
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
          // Trigger resize for renderer
          if (FORGE.Renderer && FORGE.Renderer._onResize) {
            FORGE.Renderer._onResize();
          }
        };
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      };
      
      handle.addEventListener('mousedown', onMouseDown);
    });
    
    // Horizontal resize (bottom panel)
    document.querySelectorAll('.resize-handle-h').forEach(handle => {
      let startY, startHeight;
      
      const onMouseDown = (e) => {
        e.preventDefault();
        handle.classList.add('active');
        startY = e.clientY;
        const panel = document.getElementById('panel-bottom');
        startHeight = panel.offsetHeight;
        
        const onMouseMove = (e) => {
          const dy = startY - e.clientY;
          const newHeight = FORGE.Utils.clamp(startHeight + dy, 60, 600);
          panel.style.height = newHeight + 'px';
        };
        
        const onMouseUp = () => {
          handle.classList.remove('active');
          document.removeEventListener('mousemove', onMouseMove);
          document.removeEventListener('mouseup', onMouseUp);
          if (FORGE.Renderer && FORGE.Renderer._onResize) {
            FORGE.Renderer._onResize();
          }
        };
        
        document.addEventListener('mousemove', onMouseMove);
        document.addEventListener('mouseup', onMouseUp);
      };
      
      handle.addEventListener('mousedown', onMouseDown);
    });
  }
};
