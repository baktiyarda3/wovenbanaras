const blobToBase64 = (blob: Blob | File): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result as string);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const storageService = {
  async compressImage(file: File, maxWidth: number = 1200, quality: number = 0.8): Promise<Blob> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.src = URL.createObjectURL(file);
      img.onload = () => {
        const canvas = document.createElement("canvas");
        let width = img.width;
        let height = img.height;

        if (width > maxWidth) {
          height = (maxWidth / width) * height;
          width = maxWidth;
        }

        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Failed to get canvas context"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);
        canvas.toBlob((blob) => {
          if (blob) {
            resolve(blob);
          } else {
            reject(new Error("Failed to compress image"));
          }
        }, "image/webp", quality);
      };
      img.onerror = reject;
    });
  },

  async uploadFile(file: File | Blob, path: string = "woven_banaras", shouldCompress: boolean = true): Promise<string> {
    let dataToUpload: File | Blob = file;
    if (shouldCompress && file instanceof File && file.type.startsWith("image/")) {
      try {
        dataToUpload = await this.compressImage(file);
      } catch (e) {
        console.warn("Compression failed, uploading original", e);
      }
    }

    const base64Str = await blobToBase64(dataToUpload);
    const folder = path.split('/')[0] || 'woven_banaras';

    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: base64Str, folder })
    });

    const resJson = await response.json();
    if (!response.ok || !resJson.success) {
      throw new Error(resJson.error || 'Failed to upload image to Cloudinary');
    }

    return resJson.data.url;
  },

  async uploadFileResumable(
    file: File | Blob, 
    path: string = "woven_banaras", 
    onProgress?: (progress: number) => void
  ): Promise<string> {
    if (onProgress) onProgress(30);
    const base64Str = await blobToBase64(file);
    if (onProgress) onProgress(60);

    const folder = path.split('/')[0] || 'woven_banaras';
    const response = await fetch('/api/upload', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ file: base64Str, folder })
    });

    if (onProgress) onProgress(90);

    const resJson = await response.json();
    if (!response.ok || !resJson.success) {
      throw new Error(resJson.error || 'Failed to upload image to Cloudinary');
    }

    if (onProgress) onProgress(100);
    return resJson.data.url;
  },
  
  async deleteFile(urlOrPublicId: string): Promise<void> {
    try {
      await fetch('/api/upload/delete', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ public_id: urlOrPublicId, url: urlOrPublicId })
      });
    } catch (error) {
      console.warn("Could not delete Cloudinary file", urlOrPublicId, error);
    }
  }
};
