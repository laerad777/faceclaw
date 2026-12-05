const test = require('node:test');
const assert = require('node:assert/strict');
const preview = require('../scripts/render-fork-preview.cjs');

for (const language of ['ko', 'en']) {
  test(`the music library keeps a provider title named Play while translating its commands (${language})`, async () => {
    const providerItem = { mediaId: 'play', title: 'Play', subtitle: 'Pause', browsable: true, playable: true };
    const env = preview.createEnv(preview.REPO_ROOT, { language, overrides: {
      'native/media-browser': { mediaBrowserBridge: {
        connect: async () => 'root',
        browse: async () => [providerItem],
      } },
    } });
    const { GrayImage } = env.load('app/graphics/image.ts');
    const { MediaBrowseLayer } = env.load('app/apps/music/media-browse.ts');
    const { MenuLayer } = env.load('app/ui/menu.ts');
    const view = { width: 576, height: 259, padding: { left: 8, right: 8, top: 8, bottom: 8 } };
    const pushed = [];
    const ctx = {
      stack: { getBaseSize: () => view, isFocused: () => true, push: (layer) => pushed.push(layer) },
      actions: { requestRender() {} },
    };
    const image = () => new GrayImage(view.width, view.height);
    const texts = [];
    const drawText = GrayImage.prototype.drawText;
    GrayImage.prototype.drawText = function (font, x, y, text, ...rest) {
      texts.push(text);
      return drawText.call(this, font, x, y, text, ...rest);
    };
    const browse = new MediaBrowseLayer({ app: { appName: 'Player' }, onPlayed() {}, onLeave() {} });
    browse.paint(ctx);
    await new Promise(setImmediate);
    texts.length = 0;
    browse.paint(ctx);
    assert.ok(texts.includes('Play'));
    assert.ok(texts.includes('Pause'));
    await browse.handleInput({ type: 'click', source: 'ring' }, ctx);
    assert.equal(pushed.length, 1);
    texts.length = 0;
    pushed[0].paint(ctx, image);
    assert.deepEqual(texts, language === 'ko' ? ['Play', '재생', '열기'] : ['Play', 'Play', 'Open']);
    texts.length = 0;
    new MenuLayer('Play', []).paint(ctx, image);
    assert.deepEqual(texts, language === 'ko' ? ['재생'] : ['Play']);
  });
}
