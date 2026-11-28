// Week 13 kit: receives ONE picture in a multipart form field. Rename the field, the folder and the
// URL to fit YOUR game (a cover, an avatar, a card image ...). The three rules stay the same.
// The rules a validator cannot check, because the file is not JSON:
//   only PNG or JPEG, at most 1 MB, and a file name WE choose (never the client's).
const path = require('path');
const crypto = require('crypto');
const fs = require('fs');
const multer = require('multer');
const { badRequest, AppError } = require('../errors/app-error');

const UPLOAD_DIR = path.join(__dirname, '..', '..', 'uploads', 'covers');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const storage = multer.diskStorage({
  destination: UPLOAD_DIR,
  filename: (req, file, cb) => cb(null, `set-${req.params.id}-${crypto.randomUUID()}.upload`),
});

const upload = multer({
  storage,
  limits: { fileSize: 1024 * 1024, files: 1 },
}).single('cover');

// multer reports problems through a callback; we turn them into our own errors.
function uploadCover(req, res, next) {
  upload(req, res, (error) => {
    if (error instanceof multer.MulterError) {
      if (error.code === 'LIMIT_FILE_SIZE') return next(new AppError(413, 'FILE_TOO_LARGE', 'cover must be at most 1 MB'));
      return next(badRequest('INVALID_UPLOAD', 'send one picture in the form field "cover"'));
    }
    if (error) return next(error);
    if (!req.file) return next(badRequest('COVER_REQUIRED', 'send one picture in the form field "cover"'));
    fs.promises.readFile(req.file.path).then(async (contents) => {
      const isPng = contents.subarray(0, 8).equals(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]));
      const isJpeg = contents.length >= 3 && contents[0] === 255 && contents[1] === 216 && contents[2] === 255;
      const extension = isPng ? '.png' : isJpeg ? '.jpg' : null;
      if (extension) {
        const filename = `${path.basename(req.file.filename, '.upload')}${extension}`;
        const filepath = path.join(UPLOAD_DIR, filename);
        await fs.promises.rename(req.file.path, filepath);
        req.file.filename = filename;
        req.file.path = filepath;
        return next();
      }
      await fs.promises.unlink(req.file.path);
      return next(badRequest('INVALID_FILE_TYPE', 'cover must be a valid PNG or JPEG picture'));
    }).catch(next);
  });
}

module.exports = uploadCover;
