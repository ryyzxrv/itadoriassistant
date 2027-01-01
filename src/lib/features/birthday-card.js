import axios from "axios"
import { uploadTo0x0 } from "../core/tmpfiles.js"

const API_URL = "https://apiii-xrina.my.id/canvas/ulangtahun"
const MAX_PHOTO_BYTES = 15 * 1024 * 1024

export function validateBirthdayCardText(name, message) {
  const cleanName = String(name || "").trim()
  const cleanMessage = String(message || "").trim()
  if (!cleanName) throw new Error("Nama yang berulang tahun wajib diisi.")
  if (Array.from(cleanName).length > 28) throw new Error("Nama maksimal 28 karakter.")
  if (Array.from(cleanMessage).length > 140) throw new Error("Pesan maksimal 140 karakter.")
  return { cleanName, cleanMessage }
}

function getApiError(response) {
  try {
    const body = JSON.parse(Buffer.from(response.data).toString("utf8"))
    return body.message || body.error || body.msg || ""
  } catch {
    return ""
  }
}

export async function createBirthdayCard({
  name,
  message,
  photoUrl,
  photoBuffer,
  photoMime = "image/jpeg",
}) {
  const { cleanName, cleanMessage } = validateBirthdayCardText(name, message)
  const params = { nama: cleanName }
  if (cleanMessage) params.pesan = cleanMessage

  if (photoBuffer) {
    if (!Buffer.isBuffer(photoBuffer) || !photoBuffer.length) {
      throw new Error("Foto profil tidak valid.")
    }
    if (photoBuffer.length > MAX_PHOTO_BYTES) {
      throw new Error("Ukuran foto maksimal 15 MB.")
    }

    const uploaded = await uploadTo0x0(photoBuffer, {
      filename: "birthday-photo",
      contentType: String(photoMime).startsWith("image/") ? photoMime : "image/jpeg",
    })
    if (!uploaded?.directUrl) throw new Error("Upload foto tidak menghasilkan URL langsung.")
    params.pp = uploaded.directUrl
  } else if (photoUrl) {
    params.pp = photoUrl
  }

  const response = await axios.get(API_URL, {
    params,
    responseType: "arraybuffer",
    timeout: 45_000,
    maxContentLength: 20 * 1024 * 1024,
  })
  const contentType = String(response.headers["content-type"] || "").toLowerCase()
  if (!contentType.startsWith("image/")) {
    const detail = getApiError(response)
    throw new Error(detail || `API tidak mengembalikan gambar${contentType ? ` (${contentType})` : ""}.`)
  }

  return Buffer.from(response.data)
}

export { MAX_PHOTO_BYTES }
