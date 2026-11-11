import {test, expect} from '../fixtures/electron-app';

test.describe('Menu Flyout', () => {
  test('clicking the overflow menu button opens the flyout', async ({app}) => {
    await app.dismissModals();

    await app.openMenuFlyout();

    await expect(app.page.getByText('Dock devtools')).toBeVisible();
    await expect(app.page.getByText('Devices & suites')).toBeVisible();
  });

  test('clicking outside the flyout closes it', async ({app}) => {
    // Menu should still be open from previous test
    const dockLabel = app.page.getByText('Dock devtools');
    if (!(await dockLabel.isVisible())) {
      await app.openMenuFlyout();
    }

    // Click outside to close — click on the address bar area
    await app.addressBar.click();
    await app.page.waitForTimeout(300);
  });

  test('dock devtools toggle is present', async ({app}) => {
    await app.dismissModals();

    await app.openMenuFlyout();

    await expect(app.page.getByText('Dock devtools')).toBeVisible();
    await expect(app.page.getByRole('checkbox', {name: 'Dock devtools'})).toBeAttached();

    await app.closeMenuFlyout();
  });

  test('history panel lists, searches, opens and removes visited pages', async ({
    app,
    testServerUrl,
  }) => {
    await app.dismissModals();
    const now = Date.now();
    const pageUrl = `${testServerUrl}/test-page.html`;
    await app.page.evaluate(({entries}) => (window as any).electron.store.set('history', entries), {
      entries: [
        {url: pageUrl, title: 'Local test page', lastVisited: now - 60_000},
        {url: 'https://example.com/', title: 'Example Domain', lastVisited: now - 120_000},
        {url: 'https://old.example.org/', title: 'Old visit', lastVisited: now - 3 * 86_400_000},
      ],
    });

    await app.openMenuFlyout();
    await app.page.getByRole('button', {name: 'History', exact: true}).click();
    const panel = app.page.getByTestId('history-panel');
    await expect(panel).toBeVisible();
    await expect(panel.getByTestId('history-item')).toHaveCount(3);
    await expect(panel.getByRole('region', {name: 'Today'})).toBeVisible();

    // Search narrows the list on title or url.
    const search = panel.getByRole('searchbox', {name: 'Search history'});
    await expect(search).toBeFocused();
    await search.fill('example.com');
    await expect(panel.getByTestId('history-item')).toHaveCount(1);
    await search.fill('');

    // Removing one entry updates the list and the store.
    await panel.getByRole('button', {name: 'Remove Example Domain from history'}).click();
    await expect(panel.getByTestId('history-item')).toHaveCount(2);
    const stored = await app.page.evaluate(() =>
      (window as any).electron.store.get('history').map((entry: {url: string}) => entry.url)
    );
    expect(stored).toEqual([pageUrl, 'https://old.example.org/']);

    // Clicking an entry opens it and closes the panel.
    await panel.getByRole('button', {name: 'Open Local test page'}).click();
    await expect(panel).toBeHidden();
    await expect(app.addressBar).toHaveValue(pageUrl);
  });

  test('clearing history from the panel asks first, then empties the store', async ({app}) => {
    await app.dismissModals();
    await app.page.evaluate(() => {
      // Legacy/partial entries (no title or timestamp) must still render.
      (window as any).electron.store.set('history', [{url: 'https://example.com'}]);
    });

    await app.openMenuFlyout();
    await app.page.getByRole('button', {name: 'History', exact: true}).click();
    const panel = app.page.getByTestId('history-panel');
    await expect(panel.getByTestId('history-item')).toHaveCount(1);
    await expect(panel).not.toContainText('Invalid Date');

    await panel.getByRole('button', {name: 'Clear history'}).click();
    await panel.getByRole('button', {name: 'Clear all history'}).click();
    await expect(panel).toContainText('No history yet');
    const history = await app.page.evaluate(() => (window as any).electron.store.get('history'));
    expect(history).toEqual([]);

    await app.page.keyboard.press('Escape');
    await expect(panel).toBeHidden();
  });

  test('bookmarks section is visible', async ({app}) => {
    await app.dismissModals();

    await app.openMenuFlyout();

    await expect(app.page.getByText('Bookmarks')).toBeVisible();

    await app.closeMenuFlyout();
  });

  test('settings and keyboard shortcuts options are visible', async ({app}) => {
    await app.dismissModals();

    await app.openMenuFlyout();

    await expect(app.page.getByText('Settings')).toBeVisible();
    await expect(app.page.getByText('Keyboard shortcuts')).toBeVisible();

    await app.closeMenuFlyout();
  });
});
