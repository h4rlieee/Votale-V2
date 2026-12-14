// Reads QR codes from the camera or a photo.
const canvas = document.createElement('canvas');
const ctx = canvas.getContext('2d', { willReadFrequently: true });

function read(source, w, h) {
  const scale = Math.min(1, 1000 / Math.max(w, h));
  canvas.width = Math.round(w * scale);
  canvas.height = Math.round(h * scale);
  ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  const img = ctx.getImageData(0, 0, canvas.width, canvas.height);
  return window.jsQR(img.data, img.width, img.height)?.data;
}

export async function readPhoto(file) {
  const img = await createImageBitmap(file);
  return read(img, img.width, img.height);
}

// Calls onCode once per ticket, however long it's held up to the camera.
export async function watchCamera(video, onCode) {
  video.srcObject = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
  await video.play();
  const last = { code: '', seen: 0 };
  const loop = () => {
    if (video.readyState === video.HAVE_ENOUGH_DATA) {
      const code = read(video, video.videoWidth, video.videoHeight);
      if (code) {
        const same = code === last.code && Date.now() - last.seen < 4000;
        Object.assign(last, { code, seen: Date.now() });
        if (!same) onCode(code);
      }
    }
    setTimeout(() => requestAnimationFrame(loop), 120);
  };
  loop();
}
