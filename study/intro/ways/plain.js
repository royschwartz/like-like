// The game today, to compare the others with: the four lines there at once, as plain words in
// the game's own type, where the game puts them. It is also the smallest example of a way.
//
// A way is `export default { id, name, says, start(kit) }`. start builds what it needs inside
// kit.stage and returns { length, frame(t), press?(t), leave?, stop?() }: see play.js.

export default {
  id: 'plain',
  name: 'as now',
  says: 'the game today: the four lines there at once, and gone at a press',
  start(kit) {
    const block = document.createElement('div');
    block.style.cssText = `position:absolute;left:50%;top:${20.7 * kit.u + kit.textSize * 1.5}px;transform:translateX(-50%);white-space:nowrap;line-height:1.42`;
    for (const line of kit.song) {
      const el = document.createElement('div');
      el.textContent = line.typed;
      el.style.cssText = `white-space:pre;word-spacing:-.225em;margin-bottom:${2.5 * kit.u}px`;
      block.append(el);
    }
    kit.stage.append(block);
    return {
      length: 0, // seconds until it is all there
      frame() {}, // nothing moves
    };
  },
};
