const express = require('express');
const fs = require('fs/promises');
const path = require('path');
const request = require('supertest');
const uploadCover = require('../../src/middlewares/upload-cover');
const errorHandler = require('../../src/middlewares/error-handler');

const fixtures = path.join(__dirname, '..', '..', 'postman', 'fixtures');
const uploadedFiles = [];

afterEach(async () => {
  await Promise.all(uploadedFiles.splice(0).map((file) => fs.rm(file, { force: true })));
});

function createApp() {
  const app = express();
  app.put('/:id/cover', uploadCover, (req, res) => {
    res.status(200).json({ filename: req.file.filename });
  });
  app.use(errorHandler);
  return app;
}

test('accepts a PNG even when the multipart MIME type is generic', async () => {
  const response = await request(createApp())
    .put('/1/cover')
    .attach('cover', path.join(fixtures, 'cover.png'), { contentType: 'application/octet-stream' });

  expect(response.status).toBe(200);
  expect(response.body.filename).toMatch(/\.png$/);
  uploadedFiles.push(path.join(__dirname, '..', '..', 'uploads', 'covers', response.body.filename));
});

test('reports uploads over 1 MB as 413 even when the multipart MIME type is generic', async () => {
  const response = await request(createApp())
    .put('/1/cover')
    .attach('cover', path.join(fixtures, 'too-large.png'), { contentType: 'application/octet-stream' });

  expect(response.status).toBe(413);
  expect(response.body.error.code).toBe('FILE_TOO_LARGE');
});

test('rejects content that is not a PNG or JPEG', async () => {
  const response = await request(createApp())
    .put('/1/cover')
    .attach('cover', path.join(fixtures, 'not-a-picture.txt'));

  expect(response.status).toBe(400);
  expect(response.body.error.code).toBe('INVALID_FILE_TYPE');
});
