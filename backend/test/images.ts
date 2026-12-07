// FR-08 | AT-13 | UML: Item.image. Decodable fictional 1×1 images with exact byte lengths.
import { deflateSync } from 'node:zlib';

function crc32(data: Buffer): number {
  let checksum = 0xffffffff;
  for (const byte of data) {
    checksum ^= byte;
    for (let bit = 0; bit < 8; bit += 1) checksum = (checksum >>> 1) ^ ((checksum & 1) ? 0xedb88320 : 0);
  }
  return (checksum ^ 0xffffffff) >>> 0;
}

function chunk(type: string, data: Buffer): Buffer {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const payload = Buffer.concat([Buffer.from(type), data]);
  const checksum = Buffer.alloc(4);
  checksum.writeUInt32BE(crc32(payload));
  return Buffer.concat([length, payload, checksum]);
}

function png(): Buffer {
  const header = Buffer.alloc(13);
  header.writeUInt32BE(1, 0); header.writeUInt32BE(1, 4);
  header[8] = 8; header[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk('IHDR', header), chunk('IDAT', deflateSync(Buffer.from([0, 128, 128, 128]))), chunk('IEND', Buffer.alloc(0)),
  ]);
}

function jpeg(): Buffer {
  // Baseline grayscale JPEG. A single zero DC coefficient and EOB encode one gray block.
  const quantization = Buffer.concat([Buffer.from([0xff, 0xdb, 0, 67, 0]), Buffer.alloc(64, 1)]);
  const frame = Buffer.from([0xff, 0xc0, 0, 11, 8, 0, 1, 0, 1, 1, 1, 0x11, 0]);
  const huffman = (table: number) => Buffer.from([0xff, 0xc4, 0, 20, table, 1, ...Array(15).fill(0), 0]);
  const scan = Buffer.from([0xff, 0xda, 0, 8, 1, 1, 0, 0, 63, 0, 0x3f, 0xff, 0xd9]);
  return Buffer.concat([Buffer.from([0xff, 0xd8]), quantization, frame, huffman(0), huffman(0x10), scan]);
}

export function imageUpload(mediaType: 'image/jpeg' | 'image/png', size = 1024) {
  const encoded = mediaType === 'image/png' ? png() : jpeg();
  if (size < encoded.length) throw new Error('Requested fixture size is smaller than its image encoding.');
  const bytes = Buffer.alloc(size);
  encoded.copy(bytes);
  return { mediaType, base64Data: bytes.toString('base64') };
}
