// Every width we have of each front page photo, for the browser to choose from.
const FILES = import.meta.glob<string>("../pictures/home/*.avif", {
  eager: true,
  query: "?url",
  import: "default",
});

function widthsOf(name: string) {
  const start = `../pictures/home/${name}-`;
  return Object.entries(FILES)
    .filter(([file]) => file.startsWith(start) && /^\d+\./.test(file.slice(start.length)))
    .map(([file, url]) => ({ url, width: parseInt(file.slice(start.length)) }))
    .sort((a, b) => a.width - b.width);
}
export const allWidths = (name: string) =>
  widthsOf(name)
    .map(({ url, width }) => `${url} ${width}w`)
    .join(", ");
export const smallest = (name: string) => widthsOf(name)[0].url;
