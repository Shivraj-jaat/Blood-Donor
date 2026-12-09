const MAX_FIRESTORE_DATA_URL_CHARS = 780 * 1024; // Keep well below Firestore's 1 MiB document cap
const MAX_RAW_PDF_BYTES = 580 * 1024; // ~780 KB once base64-encoded

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Failed to read the selected file.'));
    reader.readAsDataURL(file);
  });
}

function loadImage(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Could not decode the selected image.'));
    img.src = src;
  });
}

async function compressImageToDataUrl(file, { maxDimension = 1400, onProgress } = {}) {
  if (onProgress) onProgress(20);
  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await loadImage(rawDataUrl);
  if (onProgress) onProgress(50);

  let { width, height } = img;
  if (width > maxDimension || height > maxDimension) {
    if (width >= height) {
      height = Math.round((height * maxDimension) / width);
      width = maxDimension;
    } else {
      width = Math.round((width * maxDimension) / height);
      height = maxDimension;
    }
  }

  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser canvas is unavailable for image processing.');
  }

  const qualities = [0.82, 0.68, 0.54, 0.42];
  let scale = 1;
  let resultDataUrl = '';

  for (let pass = 0; pass < 3; pass += 1) {
    canvas.width = Math.max(200, Math.round(width * scale));
    canvas.height = Math.max(200, Math.round(height * scale));
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    for (const q of qualities) {
      const candidate = canvas.toDataURL('image/jpeg', q);
      resultDataUrl = candidate;
      if (candidate.length <= MAX_FIRESTORE_DATA_URL_CHARS) {
        if (onProgress) onProgress(100);
        return candidate;
      }
    }
    scale *= 0.75;
  }

  if (resultDataUrl.length > MAX_FIRESTORE_DATA_URL_CHARS) {
    throw new Error(
      'Image is still too large after compression. Please select a smaller or cropped image.'
    );
  }

  if (onProgress) onProgress(100);
  return resultDataUrl;
}

/**
 * Prepares an image or PDF for free Spark-plan storage inside Firestore (no Firebase Storage billing required).
 */
export async function prepareFileForFirestore(file, { maxDimension = 1400, onProgress } = {}) {
  const isPdf =
    file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
  const isImage = file.type.startsWith('image/');

  if (isImage) {
    const dataUrl = await compressImageToDataUrl(file, { maxDimension, onProgress });
    return {
      url: dataUrl,
      fileName: file.name,
      fileType: 'image/jpeg',
    };
  }

  if (isPdf) {
    if (file.size > MAX_RAW_PDF_BYTES) {
      throw new Error(
        'Free mode PDF limit is 580 KB. Please compress the PDF or upload a clear photo/screenshot of the demand letter (images are compressed automatically).'
      );
    }
    if (onProgress) onProgress(40);
    const dataUrl = await readFileAsDataUrl(file);
    if (dataUrl.length > MAX_FIRESTORE_DATA_URL_CHARS) {
      throw new Error(
        'PDF is too large for free Firestore storage. Please upload an image/photo of the demand letter instead.'
      );
    }
    if (onProgress) onProgress(100);
    return {
      url: dataUrl,
      fileName: file.name,
      fileType: 'application/pdf',
    };
  }

  throw new Error('Unsupported file type. Please upload an image (PNG/JPG/WEBP) or PDF.');
}

/**
 * Converts a data: URL to a Blob so browsers can preview/open it cleanly without top-frame navigation blocks.
 */
export function dataUrlToBlob(dataUrl) {
  const [header, base64Data] = dataUrl.split(',');
  const mimeMatch = header.match(/data:([^;]+);/);
  const mimeType = mimeMatch ? mimeMatch[1] : 'application/octet-stream';
  const binaryString = atob(base64Data);
  const bytes = new Uint8Array(binaryString.length);
  for (let i = 0; i < binaryString.length; i += 1) {
    bytes[i] = binaryString.charCodeAt(i);
  }
  return new Blob([bytes], { type: mimeType });
}

/**
 * Opens either an HTTP(S) URL or a Data URL safely in a new browser tab.
 */
export function openFileInNewTab(url) {
  if (!url) return;
  if (url.startsWith('data:')) {
    const blob = dataUrlToBlob(url);
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60000);
    return;
  }
  window.open(url, '_blank', 'noopener,noreferrer');
}
