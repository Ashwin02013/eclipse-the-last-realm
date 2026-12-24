// Desktop window for Windows and Mac. The game itself is the same file the web version uses.
const { app, BrowserWindow, Menu, shell } = require('electron');
const path = require('node:path');
if (!app.requestSingleInstanceLock()) app.quit();
let win = null;
function open() {
  win = new BrowserWindow({ width: 1280, height: 720, minWidth: 800, minHeight: 450, useContentSize: true, backgroundColor: '#04060b', title: 'Eclipse: The Last Realm', icon: path.join(__dirname, 'icon.png'), show: false, autoHideMenuBar: true, webPreferences: { contextIsolation: true, sandbox: true, nodeIntegration: false, autoplayPolicy: 'no-user-gesture-required' } });
  win.once('ready-to-show', () => { win.maximize(); win.show(); }); win.on('closed', () => (win = null));
  win.webContents.on('before-input-event', (e, k) => { if (k.type === 'keyDown' && (k.key === 'F11' || (k.key === 'Enter' && k.alt))) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); } });
  win.webContents.setWindowOpenHandler(({ url }) => { if (url.startsWith('https://')) shell.openExternal(url); return { action: 'deny' }; }); win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.loadFile(path.join(__dirname, 'www', 'index.html'));
}
app.on('second-instance', () => { if (win) { if (win.isMinimized()) win.restore(); win.focus(); } });
app.whenReady().then(() => { if (process.platform !== 'darwin') Menu.setApplicationMenu(null); open(); app.on('activate', () => { if (!win) open(); }); });
app.on('window-all-closed', () => { if (process.platform !== 'darwin') app.quit(); });
