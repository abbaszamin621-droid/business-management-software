// Electron Main Process - Business Management Software
const { app, BrowserWindow, Menu, ipcMain, dialog } = require('electron');
const path = require('path');
const isDev = require('electron-is-dev');
const Database = require('./backend/database/Database');
const { setupIPC } = require('./backend/api/ipc-handlers');

let mainWindow;
let db;

// Yeh application ko ek hi instance mein rakhe
const createWindow = () => {
  mainWindow = new BrowserWindow({
    width: 1400,
    height: 900,
    minWidth: 1200,
    minHeight: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      nodeIntegration: false,
      contextIsolation: true,
      enableRemoteModule: false,
      sandbox: true
    },
    icon: path.join(__dirname, '../assets/icon.ico')
  });

  const startUrl = isDev
    ? 'http://localhost:3000'
    : `file://${path.join(__dirname, '../public/index.html')}`;

  mainWindow.loadURL(startUrl);

  if (isDev) {
    mainWindow.webContents.openDevTools();
  }

  mainWindow.on('closed', () => {
    mainWindow = null;
  });
};

// Database initialize karo
const initializeDatabase = async () => {
  try {
    const dataPath = localStorage.getItem('dataPath') || app.getPath('userData');
    db = new Database(dataPath);
    await db.initialize();
    console.log('✓ Database initialized successfully');
    return true;
  } catch (error) {
    console.error('✗ Database initialization failed:', error);
    dialog.showErrorBox('Database Error', 'Database initialize nahi ho saka. Ek nayi installation try karein.');
    return false;
  }
};

// App ready
app.on('ready', async () => {
  const dbReady = await initializeDatabase();
  if (dbReady) {
    createWindow();
    setupIPC(ipcMain, db);
    createApplicationMenu();
  } else {
    app.quit();
  }
});

// App quit
app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') {
    app.quit();
  }
});

app.on('activate', () => {
  if (mainWindow === null) {
    createWindow();
  }
});

// Application Menu
const createApplicationMenu = () => {
  const template = [
    {
      label: 'File',
      submenu: [
        {
          label: 'Settings',
          accelerator: 'Ctrl+,',
          click: () => mainWindow.webContents.send('navigate', '/settings')
        },
        {
          label: 'Backup',
          click: () => mainWindow.webContents.send('navigate', '/backup')
        },
        {
          label: 'Exit',
          accelerator: 'Ctrl+Q',
          click: () => app.quit()
        }
      ]
    },
    {
      label: 'Edit',
      submenu: [
        { role: 'undo' },
        { role: 'redo' },
        { type: 'separator' },
        { role: 'cut' },
        { role: 'copy' },
        { role: 'paste' }
      ]
    },
    {
      label: 'View',
      submenu: [
        { role: 'reload' },
        { role: 'forceReload' },
        { role: 'toggleDevTools' }
      ]
    },
    {
      label: 'Help',
      submenu: [
        {
          label: 'About',
          click: () => dialog.showMessageBox(mainWindow, {
            type: 'info',
            title: 'About Business Management Software',
            message: 'Business Management Software v1.0.0',
            detail: 'Professional business management solution for all industries.'
          })
        }
      ]
    }
  ];

  Menu.setApplicationMenu(Menu.buildFromTemplate(template));
};

// Graceful shutdown
process.on('SIGTERM', () => {
  app.quit();
});
