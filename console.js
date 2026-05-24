/* ===== FORGE ENGINE — Console Panel ===== */

FORGE.Console = {
  _lines: [],
  _maxLines: 500,
  
  init() {
    FORGE.Events.on('console:log', (type, msg) => this.log(type, msg));
    
    // Intercept console.log etc
    const origLog = console.log;
    const origWarn = console.warn;
    const origError = console.error;
    
    console.log = (...args) => {
      origLog.apply(console, args);
      this.log('log', args.map(a => typeof a === 'object' ? JSON.stringify(a) : String(a)).join(' '));
    };
    console.warn = (...args) => {
      origWarn.apply(console, args);
      this.log('warn', args.join(' '));
    };
    console.error = (...args) => {
      origError.apply(console, args);
      this.log('error', args.join(' '));
    };
    
    // Clear button
    document.getElementById('console-clear').addEventListener('click', () => {
      this._lines = [];
      this._render();
    });
    
    // Console input
    const input = document.getElementById('console-input');
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Enter') {
        const cmd = input.value.trim();
        if (!cmd) return;
        this.log('info', '> ' + cmd);
        try {
          const result = eval(cmd);
          if (result !== undefined) {
            this.log('log', String(result));
          }
        } catch (err) {
          this.log('error', err.message);
        }
        input.value = '';
      }
    });
  },
  
  log(type, message) {
    const time = new Date().toLocaleTimeString('en-US', { hour12: false });
    this._lines.push({ type, message, time });
    if (this._lines.length > this._maxLines) {
      this._lines = this._lines.slice(-this._maxLines);
    }
    this._renderLine({ type, message, time });
  },
  
  _renderLine(line) {
    const output = document.getElementById('console-output');
    if (!output) return;
    
    const el = FORGE.Utils.el('div', { class: 'console-line ' + line.type });
    el.appendChild(FORGE.Utils.el('span', { class: 'console-time', text: line.time }));
    el.appendChild(document.createTextNode(line.message));
    output.appendChild(el);
    output.scrollTop = output.scrollHeight;
  },
  
  _render() {
    const output = document.getElementById('console-output');
    if (!output) return;
    output.innerHTML = '';
    for (const line of this._lines) {
      this._renderLine(line);
    }
  }
};
