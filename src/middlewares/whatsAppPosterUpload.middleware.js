import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import multer from "multer";

export const whatsAppPosterDirectory = path.resolve(
  process.cwd(),
  "private-uploads",
  "whatsapp-posters"
);

fs.mkdirSync(whatsAppPosterDirectory, { recursive: true });

const extensionsByMimeType = {
  "image/jpeg": ".jpg",
  "image/png": ".png",
  "image/webp": ".webp",
  "image/gif": ".gif"
};

const whatsAppPosterUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      callback(null, whatsAppPosterDirectory);
    },
    filename: (_req, file, callback) => {
      callback(
        null,
        `${Date.now()}-${crypto.randomBytes(12).toString("hex")}${extensionsByMimeType[file.mimetype]}`
      );
    }
  }),
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, callback) => {
    if (!extensionsByMimeType[file.mimetype]) {
      callback(new Error("Upload a PNG, JPEG, WEBP, or GIF image"));
      return;
    }
    callback(null, true);
  }
});

export default whatsAppPosterUpload;
