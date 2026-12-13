// p4_cloudSync.js - P4: Cloud JSON Sync, Latensi, Offline Fallback
// + Poin Pengembangan: alarm suara Web Audio API & tombol kirim status DARURAT (PUT).
// Pasang pada Entity "VirtualCube", lalu isi Cloud Endpoint Url di Inspector.
var P4CloudSync = pc.createScript('p4CloudSync');

P4CloudSync.attributes.add('cloudEndpointUrl', {
    type: 'string',
    default: 'https://raw.githubusercontent.com/<username>/<repo>/main/cloud_status.json',
    title: 'Cloud JSON Endpoint',
    description: 'URL GitHub Raw / Pages cloud_status.json atau Firebase RTDB (.json)'
});
P4CloudSync.attributes.add('pollInterval', { type: 'number', default: 3.0, title: 'Interval Sync (detik)' });
P4CloudSync.attributes.add('enablePut', {
    type: 'boolean', default: true, title: 'Aktifkan tombol PUT (khusus Firebase RTDB)'
});

P4CloudSync.prototype.initialize = function () {
    this._timer = 0;
    this._syncCount = 0;
    this._simulateOffline = false;
    this._lastPayload = null;
    this._lastStatus = null;
    this._audioCtx = null;
    this._alarmTimer = null;

    // Material unik agar warna bisa diubah dari cloud
    var comp = this.entity.render || this.entity.model;
    if (comp && comp.meshInstances && comp.meshInstances.length > 0) {
        this._cubeMat = comp.meshInstances[0].material.clone();
        comp.meshInstances[0].material = this._cubeMat;
    }
    this._createCloudHud();
    this.syncNow();
};

P4CloudSync.prototype._createCloudHud = function () {
    var box = document.createElement('div');
    box.id = 'p4-cloud-hud';
    box.style.cssText =
        'position:fixed;bottom:62px;left:10px;z-index:9998;max-width:340px;' +
        'background:rgba(15,23,42,0.88);color:#f8fafc;padding:10px 12px;border-radius:10px;' +
        'border:1px solid rgba(34,197,94,0.45);font-family:system-ui,sans-serif;font-size:12px;line-height:1.45;';
    var btnCss = 'padding:5px 9px;border:0;border-radius:6px;color:#fff;font-size:11px;cursor:pointer;';
    box.innerHTML =
        '<strong style="color:#4ade80">CLOUD-AR SYNC (P4 &bull; PlayCanvas)</strong><br>' +
        'Jaringan: <span id="p4-net">CONNECTING...</span> | Latensi: <b id="p4-ms">- ms</b><br>' +
        'Alarm: <b id="p4-alarm">-</b> | Sync: <span id="p4-cnt">0</span><br>' +
        'Pesan: <span id="p4-msg">Memuat payload cloud...</span><br>' +
        '<div style="margin-top:6px;display:flex;gap:6px;flex-wrap:wrap;">' +
        '<button id="p4-btn-sync" style="' + btnCss + 'background:#0284c7;">Sync</button>' +
        '<button id="p4-btn-off" style="' + btnCss + 'background:#475569;">Simulasi Offline: OFF</button>' +
        '<button id="p4-btn-put" style="' + btnCss + 'background:#dc2626;">Kirim DARURAT (PUT)</button>' +
        '</div>';
    document.body.appendChild(box);

    var self = this;
    document.getElementById('p4-btn-sync').addEventListener('click', function () {
        self._unlockAudio();
        self.syncNow();
    });
    document.getElementById('p4-btn-off').addEventListener('click', function () {
        self._unlockAudio();
        self._simulateOffline = !self._simulateOffline;
        this.textContent = 'Simulasi Offline: ' + (self._simulateOffline ? 'ON' : 'OFF');
        self.syncNow();
    });
    document.getElementById('p4-btn-put').addEventListener('click', function () {
        self._unlockAudio();
        self.sendEmergency();
    });
};

P4CloudSync.prototype.update = function (dt) {
    this._timer += dt;
    if (this._timer >= this.pollInterval) {
        this._timer = 0;
        this.syncNow();
    }
};

P4CloudSync.prototype.syncNow = function () {
    var self = this;
    var start = performance.now();
    if (this._simulateOffline) {
        this._applyFallback('Simulasi jaringan terputus', 0);
        return;
    }
    var sep = this.cloudEndpointUrl.indexOf('?') !== -1 ? '&' : '?';
    fetch(this.cloudEndpointUrl + sep + 't=' + Date.now(), { cache: 'no-store' })
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        })
        .then(function (data) {
            var ms = Math.round(performance.now() - start);
            self._lastPayload = data;
            try { localStorage.setItem('pc_p4_cloud_cache', JSON.stringify(data)); } catch (e) {}
            self._syncCount++;
            var net = document.getElementById('p4-net');
            net.textContent = 'ONLINE';
            net.style.color = '#4ade80';
            document.getElementById('p4-ms').textContent = ms + ' ms';
            document.getElementById('p4-cnt').textContent = String(self._syncCount);
            self._applyVisual(data, false);
        })
        .catch(function (err) {
            var ms = Math.round(performance.now() - start);
            self._applyFallback(err.message, ms);
        });
};

P4CloudSync.prototype._applyFallback = function (errMsg, ms) {
    var net = document.getElementById('p4-net');
    net.textContent = 'OFFLINE FALLBACK';
    net.style.color = '#fbbf24';
    document.getElementById('p4-ms').textContent = ms + ' ms';
    var cached = this._lastPayload;
    if (!cached) {
        try { cached = JSON.parse(localStorage.getItem('pc_p4_cloud_cache') || 'null'); } catch (e) { cached = null; }
    }
    if (cached) {
        this._applyVisual(cached, true);
    } else {
        document.getElementById('p4-msg').textContent = 'Offline & cache kosong (' + errMsg + ')';
    }
};

P4CloudSync.prototype._applyVisual = function (data, isCached) {
    var status = String(data.status_alarm || 'AMAN').toUpperCase();
    var color = new pc.Color(0.09, 0.64, 0.29);   // AMAN: hijau
    var badgeHex = '#4ade80';
    if (status === 'DARURAT') {
        color = new pc.Color(0.86, 0.15, 0.15);
        badgeHex = '#f87171';
    } else if (status === 'SIAGA') {
        color = new pc.Color(0.92, 0.70, 0.03);
        badgeHex = '#facc15';
    }
    if (this._cubeMat) {
        this._cubeMat.diffuse = color;
        this._cubeMat.update();
    }
    var scaleVal = Number(data.model_scale) || 0.2;
    this.entity.setLocalScale(scaleVal, scaleVal, scaleVal);

    var alarmEl = document.getElementById('p4-alarm');
    alarmEl.textContent = status + (isCached ? ' (CACHE)' : '');
    alarmEl.style.color = badgeHex;
    document.getElementById('p4-msg').textContent = (data.pesan || '-') + ' | ' + (data.mahasiswa_nim || '');

    // Alarm suara hanya saat status BERPINDAH ke DARURAT (bukan tiap polling)
    if (status === 'DARURAT' && this._lastStatus !== 'DARURAT') this._startAlarm();
    if (status !== 'DARURAT') this._stopAlarm();
    this._lastStatus = status;
};

// ---------- Poin pengembangan 1: alarm Web Audio API ----------
P4CloudSync.prototype._unlockAudio = function () {
    // Browser mewajibkan gesture pengguna sebelum audio boleh bunyi
    var Ctx = window.AudioContext || window.webkitAudioContext;
    if (!Ctx) return;
    if (!this._audioCtx) this._audioCtx = new Ctx();
    if (this._audioCtx.state === 'suspended') this._audioCtx.resume();
};

P4CloudSync.prototype._beep = function () {
    var ctx = this._audioCtx;
    if (!ctx || ctx.state !== 'running') return;
    var osc = ctx.createOscillator();
    var gain = ctx.createGain();
    osc.type = 'square';
    osc.frequency.value = 880;
    gain.gain.value = 0.15;
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.25);
};

P4CloudSync.prototype._startAlarm = function () {
    var self = this;
    this._stopAlarm();
    this._beep();
    this._alarmTimer = setInterval(function () { self._beep(); }, 700);
};

P4CloudSync.prototype._stopAlarm = function () {
    if (this._alarmTimer) {
        clearInterval(this._alarmTimer);
        this._alarmTimer = null;
    }
};

// ---------- Poin pengembangan 2: kirim status dua arah (PUT) ----------
// Hanya berfungsi di Firebase RTDB (mode Test). GitHub Raw bersifat read-only.
P4CloudSync.prototype.sendEmergency = function () {
    var self = this;
    var msgEl = document.getElementById('p4-msg');
    if (!this.enablePut) { msgEl.textContent = 'PUT dinonaktifkan di Inspector'; return; }
    if (this._simulateOffline) { msgEl.textContent = 'PUT gagal: mode Simulasi Offline aktif'; return; }

    var base = this._lastPayload || {};
    var payload = {
        device_id: base.device_id || 'QUADKEY-NODE-01',
        mahasiswa_nama: base.mahasiswa_nama || '',
        mahasiswa_nim: base.mahasiswa_nim || '',
        status_alarm: 'DARURAT',
        pesan: 'Tombol darurat ditekan dari aplikasi AR',
        model_scale: base.model_scale || 0.18,
        latitude: base.latitude,
        longitude: base.longitude,
        updated_at: new Date().toISOString()
    };
    var start = performance.now();
    fetch(this.cloudEndpointUrl, {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
    })
        .then(function (res) {
            if (!res.ok) throw new Error('HTTP ' + res.status);
            return res.json();
        })
        .then(function () {
            msgEl.textContent = 'PUT sukses (' + Math.round(performance.now() - start) + ' ms)';
            self.syncNow();
        })
        .catch(function (err) {
            msgEl.textContent = 'PUT gagal: ' + err.message + ' (butuh Firebase RTDB mode Test)';
        });
};
