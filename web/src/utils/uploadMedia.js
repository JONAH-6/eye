import {
  CLOUDINARY_CLOUD_NAME,
  CLOUDINARY_UPLOAD_PRESET,
} from '../config'

export const isCloudinaryConfigured = () =>
  Boolean(CLOUDINARY_CLOUD_NAME && CLOUDINARY_UPLOAD_PRESET)

/**
 * Upload any file (image, video, or audio blob) to Cloudinary.
 * Uses an unsigned upload preset, so no secret key is exposed.
 * onProgress receives 0-100.
 */
export const uploadToCloudinary = (file, onProgress) => {
  return new Promise((resolve, reject) => {
    if (!isCloudinaryConfigured()) {
      reject(
        new Error(
          'Media uploads are not set up yet. Add CLOUDINARY_CLOUD_NAME and CLOUDINARY_UPLOAD_PRESET in web/src/config.js (free Cloudinary account, no card).'
        )
      )
      return
    }

    const url = `https://api.cloudinary.com/v1_1/${CLOUDINARY_CLOUD_NAME}/auto/upload`
    const formData = new FormData()
    formData.append('file', file)
    formData.append('upload_preset', CLOUDINARY_UPLOAD_PRESET)

    const xhr = new XMLHttpRequest()
    xhr.open('POST', url)

    xhr.upload.onprogress = (event) => {
      if (event.lengthComputable && onProgress) {
        onProgress(Math.round((event.loaded / event.total) * 100))
      }
    }

    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText)
        if (xhr.status >= 200 && xhr.status < 300 && data.secure_url) {
          resolve({ url: data.secure_url, resourceType: data.resource_type })
        } else {
          reject(
            new Error(data?.error?.message || 'Upload failed. Please try again.')
          )
        }
      } catch {
        reject(new Error('Upload failed. Please try again.'))
      }
    }

    xhr.onerror = () =>
      reject(new Error('Network error while uploading. Check your connection.'))

    xhr.send(formData)
  })
}
