// Shared room builder: writes Tiled-compatible JSON maps.
import { writeFileSync, mkdirSync } from 'node:fs';
export const E = 0, S = 1, P = 2, T = 3, W = 4;
export class Room {
  constructor(id, w, h, fill, props) {
    Object.assign(this, { id, w, h, props, objs: [] });
    this.c = new Array(w * h).fill(fill);
    this.dir = props.dir ?? 'chapter1'; delete props.dir;
  }
  rect(v, x, y, w, h) {
    for (let j = y; j < y + h; j++) for (let i = x; i < x + w; i++)
      if (i >= 0 && j >= 0 && i < this.w && j < this.h) this.c[j * this.w + i] = v;
    return this;
  }
  solid(...a) { return this.rect(S, ...a); }
  carve(...a) { return this.rect(E, ...a); }
  plat(x, y, w) { return this.rect(P, x, y, w, 1); }
  thorns(x, y, w) { return this.rect(T, x, y, w, 1); }
  water(...a) { return this.rect(W, ...a); }
  /** Place an object standing on the tile row y (feet at the top of row y). */
  put(type, x, y, props = {}) { this.objs.push({ type, x: x + 0.5, y, w: 0, h: 0, props }); return this; }
  /** A house you can stand on: art behind, one-way roof ridge on top. */
  house(x, ground, w, h, look = 0) { this.objs.push({ type: 'house', x, y: ground - h, w, h, props: { look } }); return this.plat(x, ground - h, w); }
  zone(type, x, y, w, h, props = {}) { this.objs.push({ type, x, y, w, h, props }); return this; }
  write() {
    const prop = (o) => Object.entries(o).map(([name, value]) => ({
      name, value, type: typeof value === 'number' ? 'float' : typeof value === 'boolean' ? 'bool' : 'string' }));
    const T48 = 48;
    const map = {
      type: 'map', version: '1.10', tiledversion: '1.10.2', orientation: 'orthogonal', renderorder: 'right-down',
      infinite: false, width: this.w, height: this.h, tilewidth: T48, tileheight: T48,
      nextlayerid: 3, nextobjectid: this.objs.length + 1, properties: prop({ id: this.id, ...this.props }),
      tilesets: [{ firstgid: 1, name: 'collision', image: 'collision-tiles.png', imagewidth: 192, imageheight: 48,
        tilewidth: T48, tileheight: T48, tilecount: 4, columns: 4, margin: 0, spacing: 0 }],
      layers: [
        { id: 1, name: 'terrain', type: 'tilelayer', x: 0, y: 0, width: this.w, height: this.h, visible: true, opacity: 1, data: this.c },
        { id: 2, name: 'objects', type: 'objectgroup', x: 0, y: 0, visible: true, opacity: 1, draworder: 'topdown',
          objects: this.objs.map((o, i) => ({ id: i + 1, name: o.props.id ?? '', type: o.type, x: o.x * T48, y: o.y * T48,
            width: o.w * T48, height: o.h * T48, point: !o.w, rotation: 0, visible: true, properties: prop(o.props) })) },
      ],
    };
    mkdirSync(new URL(`../src/worlds/${this.dir}/`, import.meta.url), { recursive: true });
    writeFileSync(new URL(`../src/worlds/${this.dir}/${this.id}.json`, import.meta.url), JSON.stringify(map));
  }
}

