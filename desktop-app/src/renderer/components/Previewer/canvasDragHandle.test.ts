import {describe, expect, it} from 'vitest';
import {isDeviceDragHandle} from './canvasDragHandle';

const mount = (html: string) => {
  document.body.innerHTML = html;
  return (selector: string) => document.querySelector(selector) as Element;
};

describe('isDeviceDragHandle', () => {
  it('drags by the label row and its text', () => {
    const $ = mount('<div data-device-label="iPhone"><span id="name">iPhone</span></div>');
    expect(isDeviceDragHandle($('[data-device-label]'))).toBe(true);
    expect(isDeviceDragHandle($('#name'))).toBe(true);
  });

  it('never drags from a control inside the label', () => {
    const $ = mount('<div data-device-label="x"><button><span id="icon"></span></button></div>');
    expect(isDeviceDragHandle($('#icon'))).toBe(false);
  });

  it('drags by the bezel and the device artwork around the screen', () => {
    const $ = mount(`
      <div data-bezel="true" id="bezel"><div data-scaled-frame><webview id="page"></webview></div></div>
      <div data-device-frame="iphone" id="art"><div id="wrapper"></div></div>`);
    expect(isDeviceDragHandle($('#bezel'))).toBe(true);
    expect(isDeviceDragHandle($('#art'))).toBe(true);
    expect(isDeviceDragHandle($('#wrapper'))).toBe(true);
  });

  it('leaves the screen, its page and rulers to the device', () => {
    const $ = mount(
      '<div data-bezel="true"><div data-scaled-frame id="screen"><div id="ruler"></div></div></div>'
    );
    expect(isDeviceDragHandle($('#screen'))).toBe(false);
    expect(isDeviceDragHandle($('#ruler'))).toBe(false);
  });

  it('ignores anything outside a device chrome', () => {
    const $ = mount('<div data-testid="device-pill"><span id="tool"></span></div>');
    expect(isDeviceDragHandle($('#tool'))).toBe(false);
  });
});
