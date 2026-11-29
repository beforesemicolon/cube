import { expect, test } from '@playwright/test'
import type { ActivityFeed } from '../../components/collaboration/activity-feed/index.js'
import type { KeyValuePairs } from '../../components/data-display/key-value-pairs/index.js'
import type { Dropdown } from '../../components/overlay/dropdown/index.js'
import type { Menu } from '../../components/navigation/menu/index.js'

test.beforeEach(async ({ page }) => { await page.goto('/tests/browser/fixture.html') })

test('KeyValuePairs shows semantic groups, custom values and stacks on narrow containers', async ({ page }) => {
    await page.locator('#fixture').evaluate((fixture) => {
        const entries = document.createElement('cb-key-value-pairs')
        Object.assign(entries, {
            columns: 2,
            direction: 'aligned',
            groups: [{
                id: 'hosting',
                label: 'Hosting',
                items: [
                    { id: 'region', label: 'Region', value: 'US' },
                    { id: 'site', label: 'Website', renderValue: () => {
                        const link = document.createElement('a')
                        link.href = 'https://example.com'
                        link.textContent = 'Visit website'
                        return link
                    } },
                ],
            }],
        } satisfies Partial<KeyValuePairs>)
        fixture.append(entries)
    })
    const host = page.locator('cb-key-value-pairs')
    const group = host.getByRole('group', { name: 'Hosting' })
    await expect(group.locator('dt')).toHaveText(['Region', 'Website'])
    await expect(group.getByRole('link', { name: 'Visit website' })).toHaveAttribute('href', 'https://example.com')
    expect((await group.locator('dl').evaluate((node) => getComputedStyle(node).gridTemplateColumns)).split(' ')).toHaveLength(2)
    await host.evaluate((node) => { node.style.width = '300px' })
    expect((await group.locator('dl').evaluate((node) => getComputedStyle(node).gridTemplateColumns)).split(' ')).toHaveLength(1)
})

test('Activity Feed renders order, semantic dates and updates an existing entry', async ({ page }) => {
    await page.locator('#fixture').evaluate((fixture) => {
        const feed = document.createElement('cb-activity-feed')
        Object.assign(feed, {
            accessibleLabel: 'Project history',
            emptyLabel: 'No activity yet',
            items: [
                { id: 'first', actor: 'Maya Chen', initials: 'MC', description: 'Opened a project', timestamp: '2026-11-29T12:00:00Z', timestampLabel: 'Today at noon' },
                { id: 'second', actor: 'Noah Williams', description: '<b>Not HTML</b>' },
            ],
        } satisfies Partial<ActivityFeed>)
        fixture.append(feed)
    })
    const host = page.locator('cb-activity-feed')
    const list = host.getByRole('list', { name: 'Project history' })
    await expect(list.getByRole('listitem')).toHaveCount(2)
    await expect(list.locator('time')).toHaveAttribute('datetime', '2026-11-29T12:00:00Z')
    await expect(list.getByText('<b>Not HTML</b>', { exact: true })).toBeVisible()
    await host.evaluate((node) => {
        Object.assign(node, { items: [{ id: 'second', description: 'Updated details' }] } satisfies Partial<ActivityFeed>)
    })
    await expect(list.getByRole('listitem')).toHaveCount(1)
    await expect(list.getByText('Updated details')).toBeVisible()
    await host.evaluate((node) => { Object.assign(node, { items: [] } satisfies Partial<ActivityFeed>) })
    await expect(host.getByText('No activity yet')).toBeVisible()
    await expect(list).toHaveCount(0)
})

test('Menu and Dropdown render shared keycaps without binding application commands', async ({ page }) => {
    await page.locator('#fixture').evaluate(fixture => {
        const items = [{ id: 'copy', label: 'Copy', shortcut: 'Ctrl+Shift+C' }]
        const menu = document.createElement('cb-menu')
        Object.assign(menu, { items } satisfies Partial<Menu>)
        menu.addEventListener('action', () => { menu.dataset.actions = String(Number(menu.dataset.actions ?? 0) + 1) })
        const dropdown = document.createElement('cb-dropdown')
        Object.assign(dropdown, { label: 'Commands', items } satisfies Partial<Dropdown>)
        fixture.append(menu, dropdown)
    })
    await expect(page.locator('#fixture > cb-menu cb-shortcut kbd')).toHaveText(['Ctrl', 'Shift', 'C'])
    await page.keyboard.press('Control+Shift+C')
    await expect(page.locator('#fixture > cb-menu')).not.toHaveAttribute('data-actions', '1')
    await page.getByRole('button', { name: 'Commands' }).click()
    await expect(page.locator('cb-dropdown cb-shortcut kbd')).toHaveText(['Ctrl', 'Shift', 'C'])
})
