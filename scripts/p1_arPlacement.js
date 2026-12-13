// p1_arPlacement.js - P1: WebXR Hit-Test + Fallback Kamera Non-ARCore
// Pasang pada Entity "Camera". Tarik VirtualCube ke atribut Target Cube.
var P1ArPlacement = pc.createScript('p1ArPlacement');

P1ArPlacement.attributes.add('targetCube', {
    type: 'entity',
    title: 'Target Cube',
    description: 'Tarik Entity VirtualCube dari Hierarchy ke kolom ini'
});

P1ArPlacement.prototype.initialize = function () {
    if (this.entity.camera) {
        this.entity.camera.clearColor = new pc.Color(0, 0, 0, 0); // latar transparan
    }
    this._mode = 'READY';
    this._arStatusMsg = 'Tekan tombol Mulai AR untuk menempatkan kubus 3D';
    this._ray = new pc.Ray();
    this._floorPlane = new pc.Plane(new pc.Vec3(0, 1, 0), 0); // lantai y = 0
    this._hitPoint = new pc.Vec3();
    this._createArButton();
    this._bindFallbackTap();
};

P1ArPlacement.prototype._createArButton = function () {
    var btn = document.createElement('button');
    btn.id = 'p1-start-ar-btn';
    btn.textContent = 'Mulai AR (Tap untuk Taruh Kubus)';
    btn.style.cssText =
        'position:fixed;bottom:16px;left:50%;transform:translateX(-50%);z-index:9999;' +
        'padding:10px 18px;border:0;border-radius:999px;background:#0284c7;color:#fff;' +
        'font-family:system-ui,sans-serif;font-weight:700;font-size:13px;cursor:pointer;' +
        'box-shadow:0 4px 12px rgba(0,0,0,0.35);';
    var self = this;
    btn.addEventListener('click', function () { self.startArOrFallback(); });
    document.body.appendChild(btn);
};

P1ArPlacement.prototype.startArOrFallback = function () {
    var app = this.app;
    var self = this;
    // 1. HP ber-ARCore (Chrome Android) -> WebXR AR asli
    if (app.xr && app.xr.isAvailable(pc.XRTYPE_IMMERSIVE_AR)) {
        app.xr.start(this.entity.camera, pc.XRTYPE_IMMERSIVE_AR, pc.XRSPACE_LOCAL_FLOOR, {
            callback: function (err) {
                if (err) {
                    console.warn('WebXR gagal, beralih ke Camera Fallback:', err);
                    self._startCameraFallback();
                } else {
                    self._mode = 'WEBXR_AR';
                    self._arStatusMsg = 'WebXR AR Aktif: Tap layar ke lantai nyata';
                    self._setupWebXrHitTest();
                }
            }
        });
    } else {
        // 2. Laptop / HP non-ARCore -> kamera WebRTC
        this._startCameraFallback();
    }
};

P1ArPlacement.prototype._setupWebXrHitTest = function () {
    var app = this.app;
    var self = this;
    app.xr.input.on('add', function (inputSource) {
        inputSource.hitTestStart({
            space: app.xr.space,
            callback: function (err, hitTestSource) {
                if (err) return;
                hitTestSource.on('result', function (position, rotation) {
                    if (self.targetCube) {
                        self.targetCube.enabled = true;
                        self.targetCube.setPosition(position);
                        self.targetCube.setRotation(rotation);
                        self._arStatusMsg = 'Kubus terpasang di permukaan AR nyata';
                    }
                });
            }
        });
    });
};

P1ArPlacement.prototype._startCameraFallback = function () {
    var self = this;
    this._mode = 'CAMERA_FALLBACK';
    this._arStatusMsg = 'Mode Non-ARCore Aktif: Tap/Klik layar untuk memindah Kubus';
    if (document.getElementById('p1-cam-video')) return;

    var video = document.createElement('video');
    video.id = 'p1-cam-video';
    video.setAttribute('autoplay', '');
    video.setAttribute('playsinline', '');
    video.muted = true;
    video.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;object-fit:cover;z-index:-1;';
    document.body.prepend(video);

    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' }, audio: false })
            .then(function (stream) { video.srcObject = stream; })
            .catch(function () {
                self._arStatusMsg = 'Kamera tidak tersedia (Mode Simulasi 3D Viewport)';
            });
    }
};

P1ArPlacement.prototype._bindFallbackTap = function () {
    var self = this;
    var onPointerDown = function (clientX, clientY) {
        if (self._mode === 'WEBXR_AR' || !self.entity.camera || !self.targetCube) return;
        var cam = self.entity.camera;
        cam.screenToWorld(clientX, clientY, cam.nearClip, self._ray.origin);
        cam.screenToWorld(clientX, clientY, cam.farClip, self._hitPoint);
        self._ray.direction.sub2(self._hitPoint, self._ray.origin).normalize();
        if (self._floorPlane.intersectsRay(self._ray, self._hitPoint)) {
            var halfH = self.targetCube.getLocalScale().y * 0.5;
            self.targetCube.setPosition(self._hitPoint.x, halfH, self._hitPoint.z);
            self._arStatusMsg = 'Kubus dipindah ke (' + self._hitPoint.x.toFixed(2) + ', ' +
                self._hitPoint.z.toFixed(2) + ')';
        }
    };
    window.addEventListener('pointerdown', function (e) {
        if (e.target && e.target.tagName === 'BUTTON') return;
        onPointerDown(e.clientX, e.clientY);
    });
};
