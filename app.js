// Multi-PiP Stream Monitoring App
// Powered by Document Picture-in-Picture API & Screen Capture API

let slots = [];
const DEFAULT_TITLES = ['Live Stream 1', 'Live Stream 2', 'Live Stream 3', 'Live Stream 4'];

// Check browser capability for Document Picture-in-Picture
const isDocPipSupported = 'documentPictureInPicture' in window;

// Global PiP Window State (Chrome only allows 1 active PiP window per page)
let globalPipWindow = null;
let globalPipActive = false;

document.addEventListener('DOMContentLoaded', () => {
  initCompatibilityBanner();
  loadSlots();
  initializeLoadedStreams();
  setupGlobalControls();
  renderGrid();
});

// Update the compatibility alert banner
function initCompatibilityBanner() {
  const banner = document.getElementById('compatBanner');
  if (window.location.protocol === 'file:') {
    banner.classList.remove('supported');
    banner.style.background = 'linear-gradient(90deg, rgba(239, 68, 68, 0.25) 0%, rgba(245, 158, 11, 0.2) 100%)';
    banner.style.borderBottom = '1px solid rgba(239, 68, 68, 0.5)';
    banner.innerHTML = `
      <div class="compat-status-dot" style="background-color: #ef4444;"></div>
      <span><strong>Peringatan Keamanan:</strong> Anda membuka file ini langsung (file://). Browser memblokir fitur <strong>Screen/Tab Capture</strong> pada file lokal. Harap jalankan menggunakan <code>run-local.sh</code> dan buka <strong>http://localhost:8000</strong>.</span>
    `;
    return;
  }
  
  if (isDocPipSupported) {
    banner.classList.add('supported');
    banner.innerHTML = `
      <div class="compat-status-dot"></div>
      <span><strong>Document Picture-in-Picture didukung!</strong> Anda dapat mempop-out seluruh Grid berisi banyak video sekaligus ke satu jendela melayang.</span>
    `;
  } else {
    banner.classList.remove('supported');
    banner.innerHTML = `
      <div class="compat-status-dot"></div>
      <span><strong>Browser Anda belum mendukung Document PiP.</strong> Gunakan Chrome/Edge v116+ untuk mempop-out grid ke jendela melayang di atas VS Code.</span>
    `;
  }
}

// Global Dashboard controls
function setupGlobalControls() {
  document.getElementById('btnAddSlot').addEventListener('click', () => {
    addSlot();
  });

  document.getElementById('btnClearAll').addEventListener('click', () => {
    if (confirm('Apakah Anda yakin ingin menghapus semua slot streaming?')) {
      slots.forEach(slot => destroySlotStream(slot.id));
      slots = [];
      saveSlotsState();
      renderGrid();
      showToast('Semua slot telah dibersihkan');
    }
  });

  document.getElementById('btnGlobalPip').addEventListener('click', () => {
    toggleGlobalPiP();
  });

  document.getElementById('btnFitPip').addEventListener('click', () => {
    fitPipWindow();
  });

  // Grid Presets
  const gridContainer = document.getElementById('streamsGrid');
  document.querySelectorAll('.preset-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.preset-btn').forEach(b => b.classList.remove('btn-active'));
      const val = btn.getAttribute('data-cols');
      gridContainer.setAttribute('data-layout', val);
      btn.classList.add('btn-active');
      
      // Sync layout to PiP if open
      if (globalPipActive && globalPipWindow) {
        const pipGrid = globalPipWindow.document.getElementById('streamsGrid');
        if (pipGrid) {
          pipGrid.setAttribute('data-layout', val);
        }
        // Auto fit the window aspect-ratio after layout preset changes
        setTimeout(fitPipWindow, 100);
      }
    });
  });
}

// Save & Load State from localStorage
function saveSlotsState() {
  const serializable = slots.map(s => ({
    id: s.id,
    title: s.title,
    type: s.type,
    url: s.url,
  }));
  localStorage.setItem('multi_pip_slots', JSON.stringify(serializable));
}

function loadSlots() {
  try {
    const raw = localStorage.getItem('multi_pip_slots');
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed.length > 0) {
        slots = parsed.map(s => ({
          ...s,
          mediaStream: null,
          hlsPlayer: null,
          pipWindow: null,
          pipActive: false,
          playerElement: null,
        }));
        return;
      }
    }
  } catch (e) {
    console.error('Error loading saved state', e);
  }

  // Default slots if empty
  for (let i = 0; i < 2; i++) {
    slots.push(createEmptySlotObject(DEFAULT_TITLES[i]));
  }
}

function createEmptySlotObject(title) {
  return {
    id: 'slot_' + Math.random().toString(36).substr(2, 9),
    title: title || 'Live Stream',
    type: 'none', // 'screen', 'hls', 'embed', 'none'
    url: '',
    mediaStream: null,
    hlsPlayer: null,
    pipWindow: null,
    pipActive: false,
    playerElement: null,
  };
}

function addSlot() {
  const newTitle = `Live Stream ${slots.length + 1}`;
  const slotObj = createEmptySlotObject(newTitle);
  slots.push(slotObj);
  saveSlotsState();
  renderGrid();
  showToast(`Slot baru ditambahkan: ${newTitle}`);
}

function removeSlot(id) {
  destroySlotStream(id);
  slots = slots.filter(s => s.id !== id);
  saveSlotsState();
  renderGrid();
}

// Clean up streams in slot to prevent memory leaks and stop webcam/sharing icons
function destroySlotStream(id) {
  const slot = slots.find(s => s.id === id);
  if (!slot) return;

  // Stop MediaStream (Screen Share)
  if (slot.mediaStream) {
    slot.mediaStream.getTracks().forEach(track => track.stop());
    slot.mediaStream = null;
  }

  // Clear any active health intervals
  const video = slot.playerElement;
  if (video && video._healthInterval) {
    clearInterval(video._healthInterval);
  }

  // Destroy HLS Player instance
  if (slot.hlsPlayer) {
    slot.hlsPlayer.destroy();
    slot.hlsPlayer = null;
  }

  slot.type = 'none';
  slot.url = '';
  slot.playerElement = null;
}

// Main Render Function
function renderGrid() {
  const doc = globalPipActive && globalPipWindow ? globalPipWindow.document : document;
  const targetGrid = doc.getElementById('streamsGrid');

  if (!targetGrid) return;

  targetGrid.innerHTML = '';

  if (slots.length === 0) {
    targetGrid.innerHTML = `
      <div class="empty-state">
        <div class="empty-state-icon">📺</div>
        <h2>Belum ada slot monitoring</h2>
        <p>Tambahkan slot monitoring baru dan mulai membagikan live stream dari tab, file, atau link HLS.</p>
        <button class="btn btn-primary" id="btnEmptyAdd">Tambah Slot Pertama</button>
      </div>
    `;
    const addBtn = targetGrid.querySelector('#btnEmptyAdd');
    if (addBtn) addBtn.addEventListener('click', addSlot);
    return;
  }

  slots.forEach(slot => {
    const card = doc.createElement('div');
    card.className = `stream-card`;
    card.id = `card_${slot.id}`;
    


    card.addEventListener('dragover', (e) => {
      e.preventDefault();
    });

    card.addEventListener('dragenter', (e) => {
      e.preventDefault();
      card.classList.add('drag-over');
    });

    card.addEventListener('dragleave', () => {
      card.classList.remove('drag-over');
    });

    card.addEventListener('drop', (e) => {
      e.preventDefault();
      const draggedId = e.dataTransfer.getData('text/plain');
      const targetId = slot.id;
      if (draggedId && draggedId !== targetId) {
        swapSlots(draggedId, targetId);
      }
    });

    // Header HTML
    const headerHtml = `
      <div class="stream-card-header">
        <div class="stream-title-wrapper">
          <input type="text" class="stream-card-title" value="${escapeHtml(slot.title)}" data-id="${slot.id}" placeholder="Nama Stream">
          ${slot.type !== 'none' ? `<span class="stream-badge type-${slot.type}">${slot.type}</span>` : ''}
        </div>
        <div class="stream-actions">
          ${slot.type === 'embed' && (slot.url.includes('youtube.com') || slot.url.includes('youtu.be')) ? `
            <button class="btn btn-icon" style="background: rgba(255,255,255,0.05); border: 1px solid rgba(255,255,255,0.15); color: #fff; font-size: 0.7rem; padding: 4px 8px; border-radius: 4px;" title="Ganti Server Bypass Youtube" onclick="window.parentScript.rotateInvidiousInstance('${slot.id}')">
              ⚡ Server
            </button>
          ` : ''}
          ${slot.type !== 'none' ? `
            <button class="btn btn-icon btn-danger" title="Hentikan Stream" onclick="window.parentScript.resetSlot('${slot.id}')">
              🔄
            </button>
          ` : ''}
          <button class="btn btn-icon btn-danger" title="Hapus Slot" onclick="window.parentScript.removeSlot('${slot.id}')">
            🗑️
          </button>
        </div>
      </div>
    `;

    // Content/Viewport HTML
    const viewport = doc.createElement('div');
    viewport.className = 'stream-viewport';
    viewport.id = `viewport_${slot.id}`;

    // Setup overlay shown if no stream active
    if (slot.type === 'none') {
      const setupOverlay = doc.createElement('div');
      setupOverlay.className = 'setup-overlay';
      setupOverlay.innerHTML = `
        <h3>Konfigurasi Stream</h3>
        
        <div class="setup-tab-headers">
          <button class="setup-tab-btn active" data-tab="screen_${slot.id}">🖥️ Capture</button>
          <button class="setup-tab-btn" data-tab="hls_${slot.id}">📡 HLS</button>
          <button class="setup-tab-btn" data-tab="embed_${slot.id}">🔗 Embed</button>
        </div>

        <!-- TAB: Screen Capture -->
        <div class="setup-tab-content active" id="tab_screen_${slot.id}">
          <button class="btn btn-primary" onclick="window.parentScript.startScreenShare('${slot.id}')">Capture Tab/Window</button>
        </div>

        <!-- TAB: HLS Stream -->
        <div class="setup-tab-content" id="tab_hls_${slot.id}">
          <div class="form-group">
            <input type="text" class="form-input" id="hls_url_${slot.id}" placeholder="https://stream.example.com/live.m3u8" value="${escapeHtml(slot.url)}">
          </div>
          <button class="btn btn-primary" onclick="window.parentScript.startHlsStream('${slot.id}')">Putar Stream</button>
        </div>

        <!-- TAB: Embeds -->
        <div class="setup-tab-content" id="tab_embed_${slot.id}">
          <div class="form-group">
            <input type="text" class="form-input" id="embed_url_${slot.id}" placeholder="Link Youtube atau Twitch" value="${escapeHtml(slot.url)}">
          </div>
          <button class="btn btn-primary" onclick="window.parentScript.startEmbedStream('${slot.id}')">Embed URL</button>
        </div>
      `;
      viewport.appendChild(setupOverlay);

      // Handle setup tab switching
      setTimeout(() => {
        const tabs = setupOverlay.querySelectorAll('.setup-tab-btn');
        tabs.forEach(tab => {
          tab.addEventListener('click', () => {
            setupOverlay.querySelectorAll('.setup-tab-btn').forEach(t => t.classList.remove('active'));
            setupOverlay.querySelectorAll('.setup-tab-content').forEach(c => c.classList.remove('active'));
            
            tab.classList.add('active');
            const target = tab.getAttribute('data-tab');
            setupOverlay.querySelector(`#tab_${target}`).classList.add('active');
          });
        });
      }, 0);

    } else {
      // Normal display: stream is active
      if (slot.playerElement) {
        viewport.appendChild(slot.playerElement);
        // Autoplay if it's a media element
        if (slot.playerElement.play) {
          slot.playerElement.play().catch(e => console.log('Autoplay blocked:', e));
        }
      }
    }

    card.innerHTML = headerHtml;
    card.appendChild(viewport);

    // Enable Drag and Drop via handle overlay (Appended AFTER setting innerHTML)
    if (slot.type !== 'none') {
      const handle = doc.createElement('div');
      handle.className = 'stream-drag-handle';
      handle.setAttribute('draggable', 'true');
      handle.title = 'Tarik untuk memindahkan posisi video';
      handle.innerHTML = '⠿';

      handle.addEventListener('dragstart', (e) => {
        e.dataTransfer.setData('text/plain', slot.id);
        card.classList.add('dragging');
      });

      handle.addEventListener('dragend', () => {
        card.classList.remove('dragging');
        const activeDoc = globalPipActive && globalPipWindow ? globalPipWindow.document : document;
        activeDoc.querySelectorAll('.stream-card').forEach(c => c.classList.remove('drag-over'));
      });

      card.appendChild(handle);
    }

    targetGrid.appendChild(card);

    // Bind dynamic rename
    const titleInput = card.querySelector('.stream-card-title');
    titleInput.addEventListener('change', (e) => {
      slot.title = e.target.value;
      saveSlotsState();
    });
  });
}

function resetSlot(id) {
  destroySlotStream(id);
  renderGrid();
}

function swapSlots(id1, id2) {
  const index1 = slots.findIndex(s => s.id === id1);
  const index2 = slots.findIndex(s => s.id === id2);
  if (index1 !== -1 && index2 !== -1) {
    const temp = slots[index1];
    slots[index1] = slots[index2];
    slots[index2] = temp;
    saveSlotsState();
    renderGrid();
    showToast('Posisi stream ditukar');
  }
}

// Capture Tab/Window / Screen Share (getDisplayMedia)
async function startScreenShare(id) {
  const slot = slots.find(s => s.id === id);
  if (!slot) return;

  try {
    const stream = await navigator.mediaDevices.getDisplayMedia({
      video: {
        cursor: "always"
      },
      audio: false
    });

    slot.type = 'screen';
    slot.mediaStream = stream;

    const video = document.createElement('video');
    video.className = 'stream-element';
    video.srcObject = stream;
    video.autoplay = true;
    video.playsInline = true;
    video.muted = true;
    video.controls = true;

    // Handle user stopping share from browser UI native bar
    stream.getVideoTracks()[0].onended = () => {
      resetSlot(id);
    };

    slot.playerElement = video;
    saveSlotsState();
    renderGrid();
    showToast(`Screen share aktif pada slot "${slot.title}"`);
  } catch (err) {
    console.error('Screen capture error:', err);
    showToast('Gagal membagikan screen: ' + err.message);
  }
}

// HLS Playback implementation
function startHlsStream(id) {
  // Read value from either the main window or pip window inputs
  const doc = globalPipActive && globalPipWindow ? globalPipWindow.document : document;
  const urlInput = doc.getElementById(`hls_url_${id}`);
  const url = urlInput ? urlInput.value.trim() : '';

  if (!url) {
    showToast('Masukkan URL .m3u8 terlebih dahulu.');
    return;
  }

  const slot = slots.find(s => s.id === id);
  if (!slot) return;

  slot.type = 'hls';
  slot.url = url;

  const video = document.createElement('video');
  video.className = 'stream-element';
  video.controls = true;
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;

  if (url.endsWith('.mp4') || !window.Hls) {
    // Standard html5 video
    video.src = url;
  } else {
    // Hls.js initialization
    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: true
    });
    hls.loadSource(url);
    hls.attachMedia(video);
    slot.hlsPlayer = hls;

    hls.on(Hls.Events.ERROR, function (event, data) {
      if (data.fatal) {
        console.error('Fatal HLS error:', data);
        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            showToast(`Koneksi HLS terganggu untuk "${slot.title}". Mencoba memulihkan...`);
            hls.startLoad();
            break;
          case Hls.ErrorTypes.MEDIA_ERROR:
            showToast(`Masalah media HLS untuk "${slot.title}". Mencoba memulihkan...`);
            hls.recoverMediaError();
            break;
          default:
            showToast(`Koneksi HLS terputus untuk "${slot.title}". Menyambungkan ulang...`);
            setTimeout(() => reloadStream(id), 3000);
            break;
        }
      }
    });

    // Monitor video playback health for freezes/buffering blocks
    monitorVideoHealth(video, slot);
  }

  slot.playerElement = video;
  saveSlotsState();
  renderGrid();
  showToast(`HLS Stream diputar pada slot "${slot.title}"`);
}

// Embed YouTube/Twitch Frame
function startEmbedStream(id) {
  const doc = globalPipActive && globalPipWindow ? globalPipWindow.document : document;
  const urlInput = doc.getElementById(`embed_url_${id}`);
  const url = urlInput ? urlInput.value.trim() : '';

  if (!url) {
    showToast('Masukkan URL Embed atau URL Website.');
    return;
  }

  const slot = slots.find(s => s.id === id);
  if (!slot) return;

  slot.type = 'embed';
  slot.url = url;

  const iframe = document.createElement('iframe');
  iframe.className = 'stream-element';
  iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;

  // Process YouTube link through standard embed with origin tracking or fallback bypass
  let finalUrl = url;
  if (url.includes('youtube.com/watch?v=') || url.includes('youtu.be/') || url.includes('youtube.com/embed/')) {
    slot.invidiousIndex = 0; // Default to official player with local origin tracking
    finalUrl = getEmbedUrl(url, 0);
  } else if (url.includes('twitch.tv/') && !url.includes('player.twitch.tv')) {
    const channel = url.split('twitch.tv/')[1].split('/')[0].split('?')[0];
    finalUrl = `https://player.twitch.tv/?channel=${channel}&parent=${window.location.hostname}&autoplay=true&muted=true`;
  }

  iframe.src = finalUrl;
  slot.playerElement = iframe;

  saveSlotsState();
  renderGrid();
  showToast(`Embed URL loaded pada slot "${slot.title}"`);
}

// EXPOSE API to window so actions from inside PiP DOM can call parent script functions
window.parentScript = {
  resetSlot,
  removeSlot,
  startScreenShare,
  startHlsStream,
  startEmbedStream,
  rotateInvidiousInstance
};

// GLOBAL PIP MECHANISM: Moves the entire grid container into one PiP window
async function toggleGlobalPiP() {
  if (!isDocPipSupported) {
    showToast('Browser Anda tidak mendukung Document PiP API.');
    return;
  }

  const gridContainer = document.getElementById('streamsGrid');

  if (globalPipActive) {
    if (globalPipWindow) {
      globalPipWindow.close();
    }
  } else {
    try {
      // Request Document PiP Window
      const pipWindow = await documentPictureInPicture.requestWindow({
        width: 900,
        height: 600,
      });

      globalPipWindow = pipWindow;
      globalPipActive = true;

      // Expose parentScript to the PiP window context
      pipWindow.parentScript = window.parentScript;

      // Update button visual
      document.getElementById('btnGlobalPip').innerHTML = '<span>❌</span> Masukkan Grid Kembali';
      document.getElementById('btnGlobalPip').classList.add('btn-danger');
      document.getElementById('btnFitPip').style.display = 'inline-flex';

      // Copy all style sheets so the layout renders perfectly in PiP
      [...document.styleSheets].forEach((styleSheet) => {
        try {
          const cssRules = [...styleSheet.cssRules].map((rule) => rule.cssText).join('');
          const style = document.createElement('style');
          style.textContent = cssRules;
          pipWindow.document.head.appendChild(style);
        } catch (e) {
          const link = document.createElement('link');
          link.rel = 'stylesheet';
          link.href = styleSheet.href;
          pipWindow.document.head.appendChild(link);
        }
      });

      // Style PiP document body
      pipWindow.document.body.className = 'pip-body';
      pipWindow.document.body.style.backgroundColor = '#000';
      pipWindow.document.body.style.margin = '0';
      pipWindow.document.body.style.padding = '0';
      pipWindow.document.body.style.minHeight = '100vh';
      pipWindow.document.body.style.overflow = 'hidden';

      // Add pip-mode styling class
      gridContainer.classList.add('pip-mode');

      // Move grid container to PiP
      pipWindow.document.body.appendChild(gridContainer);

      // Create Sidebar Container
      const sidebar = pipWindow.document.createElement('div');
      sidebar.className = 'pip-sidebar';

      // 1. Fit Window Button (⚡)
      const sideFitBtn = pipWindow.document.createElement('button');
      sideFitBtn.className = 'pip-side-btn';
      sideFitBtn.innerHTML = '⚡';
      sideFitBtn.title = 'Sesuaikan dimensi jendela ke video';
      sideFitBtn.addEventListener('click', () => {
        fitPipWindow();
      });
      sidebar.appendChild(sideFitBtn);

      // 2. Toggle Layout Button (🔄)
      const sideLayoutBtn = pipWindow.document.createElement('button');
      sideLayoutBtn.className = 'pip-side-btn';
      sideLayoutBtn.innerHTML = '🔄';
      sideLayoutBtn.title = 'Ubah Tata Letak (Kiri-Kanan / Atas-Bawah)';
      sideLayoutBtn.addEventListener('click', () => {
        const layoutVal = gridContainer.getAttribute('data-layout');
        const nextLayout = (layoutVal === '1') ? '2' : '1';
        
        // Update grid layout inside PiP window DOM
        gridContainer.setAttribute('data-layout', nextLayout);
        
        // Sync to parent page's preset layout attribute
        const parentGrid = document.getElementById('streamsGrid');
        if (parentGrid) {
          parentGrid.setAttribute('data-layout', nextLayout);
          
          // Update active preset button style on parent page
          document.querySelectorAll('.preset-btn').forEach(b => {
            b.classList.remove('btn-active');
            if (b.getAttribute('data-cols') === nextLayout || (nextLayout === '2' && b.getAttribute('data-cols') === 'auto')) {
              b.classList.add('btn-active');
            }
          });
        }
        
        // Auto-fit PiP window dimensions to the new aspect ratio
        setTimeout(fitPipWindow, 100);
      });
      sidebar.appendChild(sideLayoutBtn);

      // 3. Return to Dashboard Button (❌)
      const sideCloseBtn = pipWindow.document.createElement('button');
      sideCloseBtn.className = 'pip-side-btn';
      sideCloseBtn.style.color = '#f87171';
      sideCloseBtn.style.borderColor = 'rgba(239, 68, 68, 0.3)';
      sideCloseBtn.innerHTML = '❌';
      sideCloseBtn.title = 'Kembalikan Grid ke Dashboard';
      sideCloseBtn.addEventListener('click', () => {
        pipWindow.close();
      });
      sidebar.appendChild(sideCloseBtn);

      pipWindow.document.body.appendChild(sidebar);

      // Re-trigger plays to ensure streams continue playing
      slots.forEach(slot => {
        if (slot.playerElement && slot.playerElement.play) {
          slot.playerElement.play().catch(e => console.log('Re-play error in PiP:', e));
        }
      });

      // Handle PiP exit
      pipWindow.addEventListener('pagehide', () => {
        globalPipActive = false;
        globalPipWindow = null;

        // Remove pip-mode class to restore default layout
        gridContainer.classList.remove('pip-mode');

        // Move grid back to the main document page
        document.querySelector('main').appendChild(gridContainer);

        // Reset button state
        document.getElementById('btnGlobalPip').innerHTML = '<span>📺</span> Pop Out Grid (Multi-PiP)';
        document.getElementById('btnGlobalPip').classList.remove('btn-danger');
        document.getElementById('btnFitPip').style.display = 'none';

        // Rebuild embed elements back inside the parent document context
        rebuildEmbedPlayers();
        renderGrid();
        showToast('Jendela melayang Multi-PiP ditutup.');
      });

      // Rebuild embed elements inside the PiP context to avoid origin/iframe-transfer crashes
      rebuildEmbedPlayers();
      // Update render inside PiP context
      renderGrid();
      showToast('Seluruh Grid dipindahkan ke jendela melayang.');

    } catch (err) {
      console.error('Failed to open PiP Window:', err);
      showToast('Gagal mempop-out grid: ' + err.message);
    }
  }
}

// Fits the PiP window's dimensions to the exact combined aspect ratio of the active videos
function fitPipWindow() {
  if (!globalPipActive || !globalPipWindow) return;

  const activeCount = slots.filter(s => s.type !== 'none').length;
  if (activeCount === 0) {
    showToast('Tidak ada stream aktif untuk disesuaikan');
    return;
  }

  const doc = globalPipActive && globalPipWindow ? globalPipWindow.document : document;
  const gridContainer = doc.getElementById('streamsGrid');
  const layout = gridContainer ? gridContainer.getAttribute('data-layout') : 'auto';

  // Determine layout orientation inside PiP
  let isColumn = (layout === '1');
  if (layout === 'auto') {
    isColumn = (globalPipWindow.innerHeight > globalPipWindow.innerWidth);
  }

  // Calculate target aspect ratio based on active widescreen (16:9) streams
  let ratio;
  if (isColumn) {
    ratio = (9 * activeCount) / 16; // height / width
  } else {
    ratio = 9 / (16 * activeCount); // height / width
  }

  const currentWidth = globalPipWindow.outerWidth;
  const targetInnerHeight = globalPipWindow.innerWidth * ratio;
  
  // Account for browser chrome/title bar decorators
  const chromeHeight = globalPipWindow.outerHeight - globalPipWindow.innerHeight;
  const targetOuterHeight = Math.round(targetInnerHeight + chromeHeight);

  // Apply resize
  globalPipWindow.resizeTo(currentWidth, targetOuterHeight);
  showToast('Ukuran jendela PiP telah disesuaikan dengan video');
}

// Monitors video playback to detect buffering freezes or source timeout blocks
function monitorVideoHealth(video, slot) {
  let lastTime = -1;
  let freezeCount = 0;
  let isBuffering = false;
  let recoverTimeout = null;

  video.addEventListener('waiting', () => {
    isBuffering = true;
    if (!recoverTimeout) {
      recoverTimeout = setTimeout(() => {
        if (isBuffering && slot.type !== 'none') {
          console.log(`Stream ${slot.title} stalled, attempting reload.`);
          reloadStream(slot.id);
        }
      }, 8000);
    }
  });

  video.addEventListener('playing', () => {
    isBuffering = false;
    freezeCount = 0;
    if (recoverTimeout) {
      clearTimeout(recoverTimeout);
      recoverTimeout = null;
    }
  });

  const healthInterval = setInterval(() => {
    // Stop checking if slot is removed or converted
    if (!slot.playerElement || slot.type === 'none' || slot.type === 'embed') {
      clearInterval(healthInterval);
      return;
    }

    if (video.paused) return; // Ignore checks if user paused the video

    if (video.currentTime === lastTime) {
      freezeCount++;
      if (freezeCount >= 3) { // 3 checks * 3s = 9s frozen state
        console.log(`Stream ${slot.title} freeze detected. Auto-reconnecting...`);
        clearInterval(healthInterval);
        reloadStream(slot.id);
      }
    } else {
      freezeCount = 0;
      lastTime = video.currentTime;
    }
  }, 3000);

  video._healthInterval = healthInterval;
}

// Reload HLS streams dynamically
function reloadStream(id) {
  const slot = slots.find(s => s.id === id);
  if (!slot || slot.type === 'none') return;

  showToast(`Stream "${slot.title}" tersendat. Menyambungkan kembali...`);

  if (slot.type === 'hls') {
    const video = slot.playerElement;
    if (video) {
      if (slot.hlsPlayer) {
        slot.hlsPlayer.destroy();
      }
      
      const hls = new Hls({
        enableWorker: true,
        lowLatencyMode: true
      });
      hls.loadSource(slot.url);
      hls.attachMedia(video);
      slot.hlsPlayer = hls;

      hls.on(Hls.Events.ERROR, function (event, data) {
        if (data.fatal) {
          switch (data.type) {
            case Hls.ErrorTypes.NETWORK_ERROR:
              hls.startLoad();
              break;
            case Hls.ErrorTypes.MEDIA_ERROR:
              hls.recoverMediaError();
              break;
            default:
              setTimeout(() => reloadStream(id), 3000);
              break;
          }
        }
      });

      monitorVideoHealth(video, slot);
    }
  } else if (slot.type === 'screen') {
    showToast(`Screen share "${slot.title}" terhenti. Silakan capture ulang.`);
    resetSlot(id);
  }
}

// Utility Helpers
function escapeHtml(text) {
  if (!text) return '';
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

function showToast(message) {
  const container = document.getElementById('toastContainer');
  const toast = document.createElement('div');
  toast.className = 'toast';
  toast.innerHTML = `<span>🔔</span> <span>${escapeHtml(message)}</span>`;
  container.appendChild(toast);

  // Remove toast after 4 seconds
  setTimeout(() => {
    toast.style.opacity = '0';
    toast.style.transform = 'translateY(10px) scale(0.95)';
    toast.style.transition = 'all 0.3s ease';
    setTimeout(() => toast.remove(), 300);
  }, 4000);
}

// Auto-initialize streams loaded from localStorage on boot
function initializeLoadedStreams() {
  slots.forEach(slot => {
    if (slot.type === 'screen') {
      // Screen share captures require active user gesture permissions, cannot be restored automatically
      slot.type = 'none';
      slot.url = '';
      slot.playerElement = null;
    } else if (slot.type === 'hls' && slot.url) {
      recreateHlsPlayer(slot);
    } else if (slot.type === 'embed' && slot.url) {
      recreateEmbedPlayer(slot);
    }
  });
}

function recreateHlsPlayer(slot) {
  const doc = globalPipActive && globalPipWindow ? globalPipWindow.document : document;
  const video = doc.createElement('video');
  video.className = 'stream-element';
  video.controls = true;
  video.autoplay = true;
  video.playsInline = true;
  video.muted = true;

  if (slot.url.endsWith('.mp4') || !window.Hls) {
    video.src = slot.url;
  } else {
    const hls = new Hls({
      enableWorker: true,
      lowLatencyMode: true
    });
    hls.loadSource(slot.url);
    hls.attachMedia(video);
    slot.hlsPlayer = hls;

    hls.on(Hls.Events.ERROR, function (event, data) {
      if (data.fatal) {
        switch (data.type) {
          case Hls.ErrorTypes.NETWORK_ERROR:
            hls.startLoad();
            break;
          case Hls.ErrorTypes.MEDIA_ERROR:
            hls.recoverMediaError();
            break;
          default:
            setTimeout(() => reloadStream(slot.id), 3000);
            break;
        }
      }
    });

    monitorVideoHealth(video, slot);
  }
  slot.playerElement = video;
}

function recreateEmbedPlayer(slot) {
  const doc = globalPipActive && globalPipWindow ? globalPipWindow.document : document;
  const iframe = doc.createElement('iframe');
  iframe.className = 'stream-element';
  iframe.allow = "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
  iframe.allowFullscreen = true;

  let finalUrl = slot.url;
  if (slot.url.includes('youtube.com/watch?v=') || slot.url.includes('youtu.be/') || slot.url.includes('youtube.com/embed/')) {
    finalUrl = getEmbedUrl(slot.url, slot.invidiousIndex || 0);
  } else if (slot.url.includes('twitch.tv/') && !slot.url.includes('player.twitch.tv')) {
    const channel = slot.url.split('twitch.tv/')[1].split('/')[0].split('?')[0];
    finalUrl = `https://player.twitch.tv/?channel=${channel}&parent=${window.location.hostname}&autoplay=true&muted=true`;
  }

  iframe.src = finalUrl;
  slot.playerElement = iframe;
}

const INVIDIOUS_INSTANCES = [
  'invidious.privacydev.net',
  'invidious.projectsegfau.lt',
  'invidious.lunar.icu',
  'yewtu.be'
];

// Helper to resolve an embed URL (Index 0 = Official with origin parameter, Index > 0 = Invidious)
function getEmbedUrl(url, index = 0) {
  let videoId = '';
  if (url.includes('youtube.com/watch?v=')) {
    videoId = url.split('v=')[1].split('&')[0];
  } else if (url.includes('youtu.be/')) {
    videoId = url.split('youtu.be/')[1].split('?')[0];
  } else if (url.includes('youtube.com/embed/')) {
    videoId = url.split('youtube.com/embed/')[1].split('?')[0];
  }

  if (index === 0) {
    // Official youtube-nocookie embed with strict local origin parameter to pass browser verification
    const parentOrigin = window.location.origin;
    return `https://www.youtube-nocookie.com/embed/${videoId}?autoplay=1&mute=1&enablejsapi=1&origin=${encodeURIComponent(parentOrigin)}`;
  } else {
    // Fallback bypass instances
    const idx = (index - 1) % INVIDIOUS_INSTANCES.length;
    const domain = INVIDIOUS_INSTANCES[idx];
    return `https://${domain}/embed/${videoId}?autoplay=1&muted=1`;
  }
}

// Rotate through official player and bypass instances
function rotateInvidiousInstance(id) {
  const slot = slots.find(s => s.id === id);
  if (!slot || slot.type !== 'embed') return;

  slot.invidiousIndex = (slot.invidiousIndex || 0) + 1;
  saveSlotsState();
  
  // Recreate the player element
  recreateEmbedPlayer(slot);
  renderGrid();
  
  if (slot.invidiousIndex % (INVIDIOUS_INSTANCES.length + 1) === 0) {
    showToast(`Mencoba memuat ulang YouTube via Player Resmi`);
  } else {
    const fallbackIdx = (slot.invidiousIndex - 1) % INVIDIOUS_INSTANCES.length;
    const currentDomain = INVIDIOUS_INSTANCES[fallbackIdx];
    showToast(`Mencoba memuat ulang YouTube via server alternatif: ${currentDomain}`);
  }
}

// Cleanly rebuilds all embed iframes so they load with fresh origin policies inside the new window
function rebuildEmbedPlayers() {
  slots.forEach(slot => {
    if (slot.type === 'embed' && slot.url) {
      recreateEmbedPlayer(slot);
    }
  });
}
