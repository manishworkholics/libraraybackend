import fs from "node:fs/promises";
import path from "node:path";
import Library from "../commonmodel/Library.model.js";
import { whatsAppPosterDirectory } from "../../middlewares/whatsAppPosterUpload.middleware.js";

const defaultPosterUrl = () =>
  process.env.WHATSAPP_DEFAULT_POSTER_URL ||
  process.env.REACT_APP_WHATSAPP_PROMOTIONAL_POSTER ||
  "";

const getLibraryForRequest = async (req) => {
  return Library.findById(req.user.parentLibraryId);
};

const removeStoredPoster = async (filename) => {
  if (!filename) return;
  await fs.unlink(path.join(whatsAppPosterDirectory, path.basename(filename)));
};

const getPosterStatus = async (req) => {
  const library = await getLibraryForRequest(req);
  if (!library) return null;

  const hasLibraryPoster = Boolean(library.whatsAppPoster?.filename);
  return {
    hasLibraryPoster,
    source: hasLibraryPoster ? "library" : "superadmin",
    defaultPosterUrl: defaultPosterUrl()
  };
};

export const getWhatsAppPosterSettings = async (req, res) => {
  try {
    const settings = await getPosterStatus(req);
    if (!settings) return res.status(404).json({ message: "Library not found" });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message || "Could not load poster settings" });
  }
};

export const getActiveWhatsAppPosterSettings = async (req, res) => {
  try {
    const settings = await getPosterStatus(req);
    if (!settings) return res.status(404).json({ message: "Library not found" });
    res.json(settings);
  } catch (error) {
    res.status(500).json({ message: error.message || "Could not load the active poster" });
  }
};

export const getWhatsAppPosterImage = async (req, res) => {
  try {
    const library = await getLibraryForRequest(req);
    const poster = library?.whatsAppPoster;
    if (!poster?.filename) {
      return res.status(404).json({ message: "This library has no custom poster" });
    }

    const filePath = path.join(whatsAppPosterDirectory, path.basename(poster.filename));
    res.set("Cache-Control", "private, no-store");
    res.type(poster.contentType || "application/octet-stream");
    return res.sendFile(filePath, (error) => {
      if (error && !res.headersSent) {
        res.status(error.statusCode || 500).json({ message: "Could not load the poster image" });
      }
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Could not load the poster image" });
  }
};

export const uploadWhatsAppPoster = async (req, res) => {
  let posterSaved = false;
  try {
    if (!req.file) {
      return res.status(400).json({ message: "Select a poster image to upload" });
    }

    const library = await getLibraryForRequest(req);
    if (!library) {
      await removeStoredPoster(req.file.filename);
      return res.status(404).json({ message: "Library not found" });
    }

    const previousFilename = library.whatsAppPoster?.filename;
    library.whatsAppPoster = {
      filename: req.file.filename,
      contentType: req.file.mimetype,
      originalName: path.basename(req.file.originalname),
      uploadedAt: new Date()
    };
    await library.save();
    posterSaved = true;

    if (previousFilename && previousFilename !== req.file.filename) {
      try {
        await removeStoredPoster(previousFilename);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Could not remove the replaced WhatsApp poster:", error);
        }
      }
    }

    res.status(200).json({
      message: "Promotional poster uploaded successfully",
      hasLibraryPoster: true,
      source: "library"
    });
  } catch (error) {
    if (req.file && !posterSaved) {
      try {
        await removeStoredPoster(req.file.filename);
      } catch (cleanupError) {
        if (cleanupError.code !== "ENOENT") {
          console.error("Could not clean up the failed WhatsApp poster upload:", cleanupError);
        }
      }
    }
    res.status(500).json({ message: error.message || "Could not upload the poster" });
  }
};

export const removeWhatsAppPoster = async (req, res) => {
  try {
    const library = await getLibraryForRequest(req);
    if (!library) return res.status(404).json({ message: "Library not found" });

    const filename = library.whatsAppPoster?.filename;
    library.set("whatsAppPoster", undefined);
    await library.save();

    if (filename) {
      try {
        await removeStoredPoster(filename);
      } catch (error) {
        if (error.code !== "ENOENT") {
          console.error("Could not remove the deleted WhatsApp poster file:", error);
        }
      }
    }

    res.json({
      message: "Library poster removed. The Superadmin default poster is now active",
      hasLibraryPoster: false,
      source: "superadmin"
    });
  } catch (error) {
    res.status(500).json({ message: error.message || "Could not remove the poster" });
  }
};
