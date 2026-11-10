import {faviconUrl} from './SuggestionList';

describe('faviconUrl', () => {
  it("uses the site's own favicon instead of a third-party service", () => {
    expect(faviconUrl('https://example.com/some/page?q=1')).toBe('https://example.com/favicon.ico');
    expect(faviconUrl('http://localhost:3000/app')).toBe('http://localhost:3000/favicon.ico');
  });

  it('returns null for non-web or unparsable URLs', () => {
    expect(faviconUrl('file:///tmp/index.html')).toBeNull();
    expect(faviconUrl('not a url')).toBeNull();
  });
});
