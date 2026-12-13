// p2_pipelineMonitor.js - P2: HUD FPS, status XR & koordinat 6-DoF
// Pasang pada Entity "Camera", lalu isi Nama & NIM di Inspector.
var P2PipelineMonitor = pc.createScript('p2PipelineMonitor');

P2PipelineMonitor.attributes.add('namaMahasiswa', { type: 'string', default: 'Ahmad Denis Fayumi' });
P2PipelineMonitor.attributes.add('nimMahasiswa', { type: 'string', default: '42240168' });

P2PipelineMonitor.prototype.initialize = function () {
    this._deltaAvg = 0.016;
    this._hudEl = document.createElement('div');
    this._hudEl.id = 'p2-pipeline-hud';
    this._hudEl.style.cssText =
        'position:fixed;top:10px;left:10px;z-index:9998;max-width:360px;' +
        'background:rgba(15,23,42,0.84);color:#e2e8f0;padding:10px 12px;' +
        'border-radius:10px;border:1px solid rgba(56,189,248,0.4);' +
        'font-family:Consolas,monospace;font-size:11.5px;line-height:1.45;pointer-events:none;';
    document.body.appendChild(this._hudEl);
};

P2PipelineMonitor.prototype.update = function (dt) {
    this._deltaAvg += (dt - this._deltaAvg) * 0.1;
    var fps = this._deltaAvg > 0 ? 1.0 / this._deltaAvg : 0;
    var xrActive = this.app.xr && this.app.xr.active;
    var camPos = this.entity.getPosition();
    var camRot = this.entity.getEulerAngles();

    var p1 = this.entity.script ? this.entity.script.p1ArPlacement : null;
    var arMode = p1 ? p1._mode : (xrActive ? 'WEBXR_AR' : 'VIEWPORT');
    var trackState = xrActive ? 'SessionTracking (WebXR)' : arMode;
    var warning = fps < 30.0
        ? '<br><span style="color:#f87171">[PERINGATAN] FPS Rendah! Optimasi beban GPU.</span>' : '';

    this._hudEl.innerHTML =
        '<strong style="color:#38bdf8">=== AR PIPELINE MONITOR (P2) ===</strong><br>' +
        'Nama / NIM : ' + this.namaMahasiswa + ' (' + this.nimMahasiswa + ')<br>' +
        'Frame Rate : ' + fps.toFixed(1) + ' FPS<br>' +
        'Mode / State: ' + trackState + '<br>' +
        'Posisi 6DoF: (' + camPos.x.toFixed(2) + ', ' + camPos.y.toFixed(2) + ', ' +
        camPos.z.toFixed(2) + ') m<br>' +
        'Rotasi Yaw : ' + camRot.y.toFixed(1) + '&deg;' + warning;
};
