// Turns  ![alt text](./photo.webp "Caption text")  into a captioned figure.
// Several images in one paragraph become one row of figures.
export default function rehypeFigure() {
  return (tree) => walk(tree);
}
function walk(node) {
  if (!node.children) return;
  node.children = node.children.map((child) => {
    if (child.type === 'element' && child.tagName === 'p') {
      const kids = child.children.filter((k) => !(k.type === 'text' && !k.value.trim()) && k.tagName !== 'br');
      if (kids.length && kids.every((k) => k.tagName === 'img')) {
        const figures = kids.map((img) => {
          const caption = img.properties.title;
          delete img.properties.title;
          return el('figure', {}, caption ? [img, el('figcaption', {}, [{ type: 'text', value: caption }])] : [img]);
        });
        return figures.length === 1 ? figures[0] : el('div', { className: ['figure-row'] }, figures);
      }
    }
    if (child.type === 'element' && child.tagName === 'table') return el('div', { className: ['scroll'] }, [child]);
    walk(child);
    return child;
  });
}
const el = (tagName, properties, children) => ({ type: 'element', tagName, properties, children });
