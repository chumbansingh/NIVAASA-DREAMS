export const MAX_PHOTO_BYTES = 45000;
export function validProfilePhoto(value) {
  const prefix = 'data:image/jpeg;base64,';
  if (typeof value !== 'string' || !value.startsWith(prefix) || value.length > prefix.length + 60000) return false;
  const encoded = value.slice(prefix.length);
  const data = Buffer.from(encoded, 'base64');
  if (data.toString('base64') !== encoded || data.length < 16 || data.length > MAX_PHOTO_BYTES || data.readUInt16BE(0) !== 0xffd8 || data.readUInt16BE(data.length - 2) !== 0xffd9) return false;
  let pos = 2, frame = false;
  while (pos < data.length - 2) {
    if (data[pos++] !== 0xff) return false;
    while (data[pos] === 0xff) pos++;
    const marker = data[pos++];
    if (pos + 2 > data.length) return false;
    const size = data.readUInt16BE(pos);
    if (size < 2 || pos + size > data.length - 2) return false;
    if (marker === 0xc0 || marker === 0xc2) {
      if (frame || size < 8 || data[pos+2] !== 8) return false;
      const h = data.readUInt16BE(pos+3), w = data.readUInt16BE(pos+5);
      if (!h || !w || h > 256 || w > 256) return false;
      frame = true;
    } else if (marker === 0xda) return frame && pos + size < data.length - 2;
    else if (![0xc4,0xdb,0xdd,0xfe].includes(marker) && !(marker >= 0xe0 && marker <= 0xef)) return false;
    pos += size;
  }
  return false;
}
