self.onmessage = async (e) => {
  const { id, bitmap } = e.data || {};
  try {
    const c = new OffscreenCanvas(bitmap.width, bitmap.height);
    c.getContext("2d").drawImage(bitmap, 0, 0);
    bitmap.close();
    const blob = await c.convertToBlob({ type: "image/webp", quality: 0.82 });
    self.postMessage({ id, blob });
  } catch (err) {
    self.postMessage({ id, error: String(err?.message || err) });
  }
};
