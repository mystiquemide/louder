// Turns a photo into two JPEGs the right way up: one for big screens and one for phones.
// Drawing it fresh also drops the hidden location a phone saves in its photos.

export type Shrunk = { big: Blob; small: Blob; url: string };
export type Problem = "tooBig" | "wrongKind" | "wontOpen";

const MOST_BYTES = 15 * 1024 * 1024;
const BIG = { width: 1920, bytes: 400_000 };
const SMALL = { width: 800, bytes: 120_000 };

export async function shrink(file: Blob): Promise<Shrunk | Problem> {
  if (file.size > MOST_BYTES) return "tooBig";
  const start = new Uint8Array(await file.slice(0, 12).arrayBuffer());
  if (!isPhoto(start)) return "wrongKind";
  const from = URL.createObjectURL(file);
  try {
    const photo = new Image();
    photo.src = from;
    // An iPhone photo opens in some browsers, so every one gets a try.
    await photo.decode();
    const big = await draw(photo, BIG);
    const small = await draw(photo, SMALL);
    return { big, small, url: URL.createObjectURL(big) };
  } catch {
    return "wontOpen";
  } finally {
    URL.revokeObjectURL(from);
  }
}

/** The first few bytes say what a file is, whatever its name ends in. */
function isPhoto(start: Uint8Array) {
  const text = String.fromCharCode(...start);
  return (
    text.startsWith("\xff\xd8\xff") ||
    text.startsWith("\x89PNG") ||
    (text.startsWith("RIFF") && text.endsWith("WEBP")) ||
    /^....ftyp(hei|hev|mif1|msf1)/s.test(text)
  );
}

async function draw(photo: HTMLImageElement, { width, bytes }: typeof BIG) {
  const { naturalWidth, naturalHeight } = photo;
  // Never bigger than it was, and a very tall one stays small enough to draw.
  let scale = Math.min(
    1,
    width / naturalWidth,
    Math.sqrt((width * width * 2) / (naturalWidth * naturalHeight)),
  );
  for (;;) {
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(naturalHeight * scale));
    const pen = canvas.getContext("2d")!;
    pen.imageSmoothingQuality = "high";
    // See-through parts would come out black.
    pen.fillStyle = "#fff";
    pen.fillRect(0, 0, canvas.width, canvas.height);
    pen.drawImage(photo, 0, 0, canvas.width, canvas.height);
    for (const quality of [0.82, 0.7, 0.55, 0.4]) {
      const jpeg = await new Promise<Blob | null>((done) =>
        canvas.toBlob(done, "image/jpeg", quality),
      );
      if (!jpeg) throw new Error("This browser can't draw the picture");
      if (jpeg.size <= bytes) return jpeg;
    }
    scale *= 0.8;
  }
}

/** A little one the browser can keep as text, cut around the part the host chose. */
export async function smallCopy(src: string, x: number, y: number) {
  const photo = new Image();
  photo.crossOrigin = "anonymous";
  photo.src = src;
  await photo.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 248;
  canvas.height = 186;
  const { naturalWidth, naturalHeight } = photo;
  const scale = Math.max(canvas.width / naturalWidth, canvas.height / naturalHeight);
  const [width, height] = [naturalWidth * scale, naturalHeight * scale];
  const left = ((canvas.width - width) * x) / 100;
  const top = ((canvas.height - height) * y) / 100;
  canvas.getContext("2d")!.drawImage(photo, left, top, width, height);
  return canvas.toDataURL("image/jpeg", 0.8);
}
