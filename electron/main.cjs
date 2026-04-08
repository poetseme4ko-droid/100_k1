'use strict';

const { app, BrowserWindow, ipcMain } = require('electron');
const path = require('path');

const appRoot = path.join(__dirname, '..');

let adminWin = null;
let displayWin = null;

function createWindows() {
    const webPreferences = {
        preload: path.join(__dirname, 'preload.cjs'),
        contextIsolation: true,
        nodeIntegration: false
    };

    adminWin = new BrowserWindow({
        width: 1200,
        height: 900,
        title: '100 к 1 — панель ведущего',
        webPreferences
    });

    displayWin = new BrowserWindow({
        width: 1280,
        height: 720,
        title: '100 к 1 — экран для зрителей',
        webPreferences
    });

    const htmlPath = path.join(appRoot, 'index-prod.html');

    adminWin.loadFile(htmlPath, { query: { role: 'admin' } });
    displayWin.loadFile(htmlPath, { query: { role: 'display' } });

    adminWin.on('closed', () => {
        adminWin = null;
    });
    displayWin.on('closed', () => {
        displayWin = null;
    });
}

app.whenReady().then(() => {
    ipcMain.on('game-mirror', (_event, payload) => {
        if (displayWin && !displayWin.isDestroyed()) {
            displayWin.webContents.send('game-mirror', payload);
        }
    });

    ipcMain.on('admin-full-sync', (_event, data) => {
        if (displayWin && !displayWin.isDestroyed()) {
            displayWin.webContents.send('admin-full-sync', data);
        }
    });

    ipcMain.on('display-ready', () => {
        if (adminWin && !adminWin.isDestroyed()) {
            adminWin.webContents.send('request-full-sync');
        }
    });

    createWindows();

    app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) {
            createWindows();
        }
    });
});

app.on('window-all-closed', () => {
    if (process.platform !== 'darwin') {
        app.quit();
    }
});
