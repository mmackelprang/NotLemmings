const SVG = 'http://www.w3.org/2000/svg';
const STAR = 'M12 2l3 6.6 7 .8-5.2 4.8 1.4 7-6.2-3.5-6.2 3.5 1.4-7L2 9.4l7-.8z';

/** Three stars, some of them earned. Earned ones are filled and the rest are outlines, so colour is not needed. */
export function starRow(earned: number): HTMLElement {
  const row = document.createElement('span');
  row.className = 'stars';
  row.setAttribute('role', 'img');
  row.setAttribute('aria-label', `${earned} of 3 stars`);
  for (let i = 0; i < 3; i++) {
    const svg = document.createElementNS(SVG, 'svg');
    const path = document.createElementNS(SVG, 'path');
    svg.setAttribute('viewBox', '0 0 24 24');
    svg.classList.toggle('on', i < earned);
    path.setAttribute('d', STAR);
    svg.append(path);
    row.append(svg);
  }
  return row;
}
