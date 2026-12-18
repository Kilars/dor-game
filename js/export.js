// Turning the result into something the team can keep.

const SIDES = [
  ['biz', 'Business side (what and why)'],
  ['tech', 'Technical side (how)'],
];
const ZONES = [
  ['must', 'Must be in every issue'],
  ['can', 'Can be in an issue'],
  ['not', 'Leave out (too detailed)'],
];
const ZONE_WORD = { must: 'MUST', can: 'CAN', not: 'too detailed' };

// Names come from players, so they must not be able to break the page they are pasted into.
const esc = (str) => String(str).replace(/[\\`*_[\]<>#|]/g, '\\$&');

/** The result as Markdown, ready to paste into a wiki. Pure function. */
export function toMarkdown(sum, names, date) {
  const out = ['# Definition of Ready: our range', '', `Made by ${names.map(esc).join(', ')} on ${date} with the DoR game.`, ''];
  out.push('An issue is ready when it has everything under "Must". It may have things under "Can".', 'Things under "Leave out" are for the person doing the work to decide.', '');
  for (const [axis, title] of SIDES) {
    out.push(`## ${title}`, '');
    for (const [zone, label] of ZONES) {
      out.push(`### ${label}`);
      const list = sum[axis][zone];
      out.push(...(list.length ? list.map((c) => `- ${esc(c.name)}`) : ['- (nothing)']), '');
    }
  }
  if (sum.ideal) {
    out.push('## Our ideal issue', '');
    out.push(`Business detail ${Math.round(sum.ideal.y)} of 100 (${ZONE_WORD[sum.ideal.biz]} zone).`);
    out.push(`Technical detail ${Math.round(sum.ideal.x)} of 100 (${ZONE_WORD[sum.ideal.tech]} zone).`, '');
  }
  if (sum.unplaced.length) out.push('## Not talked about', '', ...sum.unplaced.map((c) => `- ${esc(c.name)}`), '');
  return out.join('\n');
}

export function download(name, blob) {
  const a = document.createElement('a');
  a.href = URL.createObjectURL(blob);
  a.download = name;
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

/** Save the board as a PNG picture. The board SVG carries its own colours, so it can be drawn as is. */
export async function downloadPng(svg, name, background) {
  const w = Number(svg.getAttribute('width'));
  const h = Number(svg.getAttribute('height'));
  const copy = svg.cloneNode(true);
  copy.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const url = URL.createObjectURL(new Blob([new XMLSerializer().serializeToString(copy)], { type: 'image/svg+xml' }));
  try {
    const img = new Image();
    await new Promise((ok, fail) => {
      img.onload = ok;
      img.onerror = fail;
      img.src = url;
    });
    const scale = 2;
    const canvas = Object.assign(document.createElement('canvas'), { width: w * scale, height: h * scale });
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = background;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise((ok) => canvas.toBlob(ok, 'image/png'));
    download(name, blob);
  } finally {
    URL.revokeObjectURL(url);
  }
}
