// The rendered text of a project or a post, prepared for its page.

/** Cuts the HTML before every h2. Each piece knows the heading it starts with; the first may have none. */
export function sections(html: string): { heading: string | null; html: string }[] {
  return html.split(/(?=<h2[\s>])/).filter((s) => s.trim()).map((s) => {
    const h = s.match(/^<h2[^>]*>([\s\S]*?)<\/h2>/);
    return { heading: h ? h[1].replace(/<[^>]+>/g, '').trim() : null, html: s };
  });
}

/** Gives the site's own images their size, so the text doesn't jump as they load, and loads them late. */
export function sizeImages(html: string, sizeOf: (src: string) => { width: number; height: number } | null): string {
  return html.replace(/<img\b((?:"[^"]*"|[^">])*?)\s*\/?>/g, (_, attrs: string) => {
    const src = attrs.match(/\ssrc="(\/[^"]+)"/)?.[1];
    const size = src && !/\swidth=/.test(attrs) ? sizeOf(src) : null;
    return `<img${attrs}${size ? ` width="${size.width}" height="${size.height}"` : ''}${/\sloading=/.test(attrs) ? '' : ' loading="lazy"'}>`;
  });
}
