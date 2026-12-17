// 원본 파일은 바꾸지 않습니다. 미리보기(썸네일)를 따로 만들고, 촬영 시각만 읽습니다.
export async function exifDate(file) {
  try {
    const v = new DataView(await file.slice(0, 256 * 1024).arrayBuffer());
    if (v.getUint16(0) !== 0xffd8) return null;
    let p = 2;
    while (p + 10 < v.byteLength) {
      const marker = v.getUint16(p), len = v.getUint16(p + 2);
      if (marker === 0xffe1 && v.getUint32(p + 4) === 0x45786966) {
        const base = p + 10, le = v.getUint16(base) === 0x4949;
        const u16 = o => v.getUint16(base + o, le), u32 = o => v.getUint32(base + o, le);
        const find = (ifd, tag) => {
          for (let i = 0; i < u16(ifd); i++) if (u16(ifd + 2 + i * 12) === tag) return ifd + 2 + i * 12;
          return null;
        };
        const sub = find(u32(4), 0x8769);
        if (sub === null) return null;
        const e = find(u32(sub + 8), 0x9003);
        if (e === null) return null;
        let s = '';
        for (let i = 0; i < 19; i++) s += String.fromCharCode(v.getUint8(base + u32(e + 8) + i));
        const m = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/);
        return m ? new Date(+m[1], m[2] - 1, +m[3], +m[4], +m[5], +m[6]) : null;
      }
      if ((marker & 0xff00) !== 0xff00 || marker === 0xffda) return null;
      p += 2 + len;
    }
  } catch { /* 촬영 정보가 없으면 비워 둡니다 */ }
  return null;
}

export async function makeThumb(file) {
  const bmp = await createImageBitmap(file, { imageOrientation: 'from-image' });
  const k = Math.min(1, 900 / Math.max(bmp.width, bmp.height));
  const c = document.createElement('canvas');
  c.width = Math.round(bmp.width * k); c.height = Math.round(bmp.height * k);
  c.getContext('2d').drawImage(bmp, 0, 0, c.width, c.height);
  const blob = await new Promise(r => c.toBlob(r, 'image/jpeg', 0.85));
  const size = { width: bmp.width, height: bmp.height };
  bmp.close();
  if (!blob) throw new Error('미리보기를 만들지 못했어요');
  return { blob, ...size };
}

export async function sha256(file) {
  const d = await crypto.subtle.digest('SHA-256', await file.arrayBuffer());
  return [...new Uint8Array(d)].map(b => b.toString(16).padStart(2, '0')).join('');
}
