'use strict';

const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronGame', {
    sendMirror: (payload) => ipcRenderer.send('game-mirror', payload),
    sendFullSync: (data) => ipcRenderer.send('admin-full-sync', data),
    notifyDisplayReady: () => ipcRenderer.send('display-ready'),
    onMirror: (cb) => {
        ipcRenderer.on('game-mirror', (_event, payload) => cb(payload));
    },
    onFullSync: (cb) => {
        ipcRenderer.on('admin-full-sync', (_event, data) => cb(data));
    },
    onRequestFullSync: (cb) => {
        ipcRenderer.on('request-full-sync', () => cb());
    }
});
