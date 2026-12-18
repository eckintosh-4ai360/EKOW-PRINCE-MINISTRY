const maxPhotoBytes = 4 * 1024 * 1024;
const signatures = {
  'image/jpeg': (bytes) => bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff,
  'image/png': (bytes) => bytes.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex')),
  'image/webp': (bytes) =>
    bytes.subarray(0, 4).toString() === 'RIFF' && bytes.subarray(8, 12).toString() === 'WEBP',
};

export async function readProfilePhoto(file) {
  if (
    !file ||
    typeof file === 'string' ||
    !signatures[file.type] ||
    !file.size ||
    file.size > maxPhotoBytes
  ) {
    return { error: 'Choose a JPG, PNG or WebP profile photo up to 4 MB.' };
  }
  const data = Buffer.from(await file.arrayBuffer());
  if (!signatures[file.type](data))
    return { error: 'The profile photo does not match its file type.' };
  return { data, contentType: file.type };
}
