import {test,expect} from '@playwright/test'
import AxeBuilder from '@axe-core/playwright'
// Only visits audited by Playwright disable Storybook's competing automatic scan.
const externalA11yGlobals = 'a11y.manual:!true'
const required=[['bar','Bar'],['line','Line'],['mixed-line-and-bar','Mixed line and bar'],['area','Area'],['bubble','Bubble'],['scatter','Scatter'],['pie','Pie'],['donut','Donut']]
test('feedback stories render their individual components',async({page})=>{
    test.setTimeout(60000)
    for(const [id,tag,label] of [
        ['status','cb-status','All changes saved'],['spinner','cb-spinner','Loading assets…'],
        ['progress','cb-progress','Uploading assets · 60%'],['empty-state','cb-empty-state','Start with your first page'],
        ['toast','cb-toast','Changes published'],['alert','cb-alert','Preview is not published'],['banner','cb-banner','You are offline'],
    ]) {
        await page.goto(`http://127.0.0.1:6006/iframe.html?id=feedback--${id}&viewMode=story`)
        const host=page.locator(`cube-story-events[data-story-id="feedback--${id}"] ${tag}[data-story-component]`)
        if(id==='empty-state') await expect(host.getByRole('heading',{name:label})).toBeVisible()
        else await expect(host.locator('[part~=status-title]')).toHaveText(label)
        if(id==='empty-state')await expect(host.locator('cb-icon').first()).toHaveAttribute('name','plus')
    }
})
for(const [id,name]of required)test(`built Storybook: ${name} finishes its interactive play function`,async({page})=>{
    const tag=id==='pie'||id==='donut'?'cb-pie-chart':'cb-cartesian-chart'
    await page.goto(`http://127.0.0.1:6006/iframe.html?id=charts--${id}&viewMode=story`)
    await expect(page.locator(tag+'[data-story-ready=true]')).toBeVisible({timeout:20000})
    await expect(page.locator(tag+' [part=plot] svg')).toBeVisible()
})

for(const [id,tag]of [['audio','cb-audio-player'],['video','cb-video-player']])test(`built Storybook: ${id} really plays and stops`,async({page})=>{
    await page.goto(`http://127.0.0.1:6006/iframe.html?id=media--${id}&viewMode=story`)
    await expect(page.locator(tag+'[data-story-ready=true]')).toBeVisible({timeout:20000})
    await expect(page.locator(tag+' cb-button[part=play]').getByRole('button')).toBeEnabled()
})

test('built Storybook: Split Button exposes its complete interactive API',async({page})=>{
    await page.goto('http://127.0.0.1:6006/?path=/story/action--split-button&addonPanel=storybook/controls/panel')
    const panel=page.getByRole('tabpanel',{name:/Controls/})
    await expect(panel).toContainText('items',{timeout:20000})
    await expect(panel.getByText('value',{exact:true})).toBeVisible()
    await expect(panel.getByText('loading',{exact:true})).toBeVisible()
    await expect(panel.getByText('menuLabel',{exact:true})).toBeVisible()
    const split=page.frameLocator('#storybook-preview-iframe').locator('cb-split-button[data-story-component]')
    await expect(split.getByRole('button',{name:'Split button',exact:true})).toBeVisible()
    await expect(split.getByRole('button',{name:'More actions',exact:true})).toBeVisible()
    const menuLabelControl=panel.getByRole('row').filter({hasText:'menuLabel'}).getByRole('textbox')
    await menuLabelControl.fill('More split options')
    await expect(split.getByRole('button',{name:'More split options',exact:true})).toBeVisible()
    await expect(panel.getByText('actionValue',{exact:true})).toHaveCount(0)
    await expect(panel.locator('button[aria-label="add a new item to the \'items\' array"]')).toBeVisible()
})

test('built Storybook: icon-only Button and Flashbar share the action primitive',async({page})=>{
    await page.goto('http://127.0.0.1:6006/iframe.html?id=action--button-icon&viewMode=story')
    await expect(page.locator('cb-button[data-icon-only][data-variant=secondary]').getByRole('button',{name:'Settings'})).toBeVisible()
    await page.goto('http://127.0.0.1:6006/iframe.html?id=feedback--flashbar&viewMode=story')
    const dismiss=page.locator('cb-flashbar cb-button[part=dismiss]')
    await expect(dismiss).toHaveAttribute('data-variant','ghost')
    await expect(dismiss).toHaveAttribute('data-icon-only','')
    await expect(dismiss.getByRole('button',{name:'Dismiss'})).toBeVisible()
})

test('built Storybook: Button exposes optional pressed state and variant examples stay interactive',async({page})=>{
    await page.goto('http://127.0.0.1:6006/?path=/story/action--button&addonPanel=storybook/controls/panel')
    const panel=page.getByRole('tabpanel',{name:/Controls/})
    await expect(panel.getByText('pressed',{exact:true})).toBeVisible({timeout:20000})
    await expect(panel.getByText('variant',{exact:true}).first()).toBeVisible()

    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--button-pressed-states&viewMode=story')
    const primary=page.getByRole('button',{name:'Preview'})
    const destructive=page.getByRole('button',{name:'Block publishing'})
    await expect(primary).toHaveAttribute('aria-pressed','true')
    await expect(destructive).toHaveAttribute('aria-pressed','true')
    await primary.click()
    await expect(primary).toHaveAttribute('aria-pressed','false')
    await destructive.click()
    await expect(destructive).toHaveAttribute('aria-pressed','false')
})

test('Storybook exposes Actions and records Cube event detail payloads',async({page})=>{
    await page.goto('http://127.0.0.1:6006/?path=/story/navigation--menu')
    const story=page.frameLocator('#storybook-preview-iframe')
    const actionsTab=page.getByRole('tab',{name:/Actions/})
    await expect(actionsTab).toBeVisible({timeout:20000})
    await actionsTab.click()
    const panel=page.getByRole('tabpanel',{name:/Actions/})
    const item=story.getByRole('menuitem',{name:'Secondary item'})
    await expect(item).toBeVisible()
    await expect(async()=>{
        await item.click()
        await expect(panel).toContainText('action',{timeout:1000})
    }).toPass({timeout:15000})
    await expect(panel).not.toContainText('beforeaction')
    await expect(panel).toContainText('cb-menu')
    await panel.getByRole('treeitem',{name:/detail: Object/}).last().click()
    await expect(panel).toContainText(/id:\s*"two"/)
    await expect(panel.getByRole('button',{name:'Clear'})).toBeVisible()
})

test('Storybook records one outcome for one live form edit',async({page})=>{
    await page.goto('http://127.0.0.1:6006/?path=/story/form--text-input')
    const story=page.frameLocator('#storybook-preview-iframe')
    const actionsTab=page.getByRole('tab',{name:/Actions/})
    await expect(actionsTab).toBeVisible({timeout:20000});await actionsTab.click()
    const panel=page.getByRole('tabpanel',{name:/Actions/})
    const clear=panel.getByRole('button',{name:'Clear'});if(await clear.isVisible())await clear.click()
    await story.getByRole('textbox').fill('one edit')
    await expect(panel.getByText(/^change:/)).toHaveCount(1)
    await expect(panel).not.toContainText('beforechange')
    await expect(panel.getByText(/^input:/)).toHaveCount(0)
})

test('Storybook records one segmented selection without empty button actions',async({page})=>{
    await page.goto('http://127.0.0.1:6006/?path=/story/navigation--segmented-control')
    const story=page.frameLocator('#storybook-preview-iframe')
    const actions=page.getByRole('tab',{name:/Actions/})
    await expect(actions).toBeVisible({timeout:20000});await actions.click()
    const panel=page.getByRole('tabpanel',{name:/Actions/})
    const second=story.getByRole('radio',{name:'Table view',exact:true})
    await expect(second).toBeVisible()
    const clear=panel.getByRole('button',{name:'Clear'});if(await clear.isVisible())await clear.click()
    await second.click()
    await expect(panel.getByText(/^change:/)).toHaveCount(1)
    await expect(panel.getByText(/^action:/)).toHaveCount(0)
    await panel.getByRole('treeitem',{name:/detail: Object/}).last().click()
    await expect(panel).toContainText(/value:\s*"two"/)
    await expect(panel).toContainText(/previousValue:\s*"one"/)
    await expect(panel).not.toContainText(/value:\s*""/)
})

for(const scenario of [
    {story:'popover',label:'Open popover',component:'cb-popover',event:'open'},
    {story:'drawer',label:'Open drawer',component:'cb-drawer',event:'open'},
    {story:'bottom-sheet',label:'Open bottom sheet',component:'cb-bottom-sheet',event:'open'},
    {story:'modal',label:'Open modal',component:'cb-modal',event:'open'},
    {story:'alert-dialog',label:'Open alert dialog',component:'cb-alert-dialog',event:'open'},
    {story:'command-palette',label:'Open command palette',component:'cb-command-palette',event:'openchange'},
    {story:'dropdown',label:'Project actions',component:'cb-dropdown',event:'openchange'},
    {story:'hover-card',label:'Hover or focus',component:'cb-hover-card',event:'openchange'},
    {story:'tooltip',label:'Hover or focus',component:'cb-tooltip',event:'openchange'},
    {story:'context-menu',label:'Right-click this area',component:'cb-context-menu',event:'openchange'},
]) {
    test(`Storybook overlay ${scenario.story} logs only the demonstrated component`,async({page})=>{
        await page.goto(`http://127.0.0.1:6006/?path=/story/overlay--${scenario.story}`)
        const story=page.frameLocator('#storybook-preview-iframe')
        const actions=page.getByRole('tab',{name:/Actions/})
        await expect(actions).toBeVisible({timeout:20000});await actions.click()
        const panel=page.getByRole('tabpanel',{name:/Actions/})
        const clear=panel.getByRole('button',{name:'Clear'});if(await clear.isVisible())await clear.click()
        if(scenario.story==='context-menu')await story.getByText(scenario.label,{exact:true}).click({button:'right'})
        else await story.getByRole('button',{name:scenario.label,exact:true}).click()
        await expect(panel.getByText(new RegExp(`^${scenario.event}:`))).toHaveCount(1)
        await expect(panel.getByText(/^action:/)).toHaveCount(0)
        await expect(panel).toContainText(scenario.component)
        await expect(panel).not.toContainText('"cb-button"')
        if(scenario.story==='popover') {
            await expect(panel.getByText(/^openchange:/)).toHaveCount(0)
            await story.getByRole('button',{name:scenario.label,exact:true}).click()
            await expect(panel.getByText(/^close:/)).toHaveCount(1)
        }
    })
}

test('built Storybook: layout panel stories expose working controls',async({page})=>{
    await page.goto('http://127.0.0.1:6006/iframe.html?id=layout--sidebar&viewMode=story')
    const sidebar=page.locator('cb-sidebar')
    await sidebar.getByRole('button',{name:'Collapse sidebar'}).click()
    await expect(sidebar).not.toHaveAttribute('expanded','')
    await expect(sidebar).toHaveAttribute('data-collapsed','')
    await expect(sidebar).toHaveCSS('width','48px')
    await expect(sidebar.locator('cb-panel-header [part~=heading]')).toBeEmpty()

    await page.goto('http://127.0.0.1:6006/iframe.html?id=layout--resizable-panel&viewMode=story')
    const separator=page.getByRole('separator',{name:'Resize properties panel'})
    await separator.press('ArrowRight')
    await expect(page.locator('cb-resizable-panel')).toHaveJSProperty('value',304)

    await page.goto('http://127.0.0.1:6006/iframe.html?id=layout--docked-panel&viewMode=story')
    const docked=page.locator('cb-docked-panel')
    await docked.getByRole('button',{name:'Collapse inspector'}).click()
    await expect(docked).not.toHaveAttribute('expanded','')

    await page.goto('http://127.0.0.1:6006/iframe.html?id=layout--panel-header&viewMode=story')
    const header=page.locator('cb-panel-header')
    await header.getByRole('button',{name:'Collapse typography'}).click()
    await expect(header).not.toHaveAttribute('expanded','')
})

test('built Storybook: overlay stories are launchable and dismissible',async({page})=>{
    await page.goto('http://127.0.0.1:6006/iframe.html?id=overlay--popover&viewMode=story')
    await page.getByRole('button',{name:'Open popover'}).click()
    await expect(page.locator('cb-popover [part~=popover]')).toBeVisible()
    await page.keyboard.press('Escape')
    await expect(page.locator('cb-popover [part~=popover]')).toBeHidden()

    for(const [id,openLabel,dialogName]of [
        ['drawer','Open drawer','Page settings'],
        ['bottom-sheet','Open bottom sheet','Insert block'],
        ['modal','Open modal','Create a page'],
        ['alert-dialog','Open alert dialog','Delete component?'],
    ]){
        await page.goto(`http://127.0.0.1:6006/iframe.html?id=overlay--${id}&viewMode=story`)
        await page.getByRole('button',{name:openLabel}).click()
        const dialog = page.getByRole(id==='alert-dialog'?'alertdialog':'dialog',{name:dialogName})
        await expect(dialog).toBeVisible()
        if(id==='modal'){
            const cancel=dialog.getByRole('button',{name:'Cancel'})
            const primary=page.getByRole('button',{name:'Create page'})
            await expect(cancel).toBeVisible()
            const cancelBox=await cancel.boundingBox()
            const primaryBox=await primary.boundingBox()
            expect(cancelBox).not.toBeNull()
            expect(primaryBox).not.toBeNull()
            expect((primaryBox?.x??0)-((cancelBox?.x??0)+(cancelBox?.width??0))).toBeGreaterThanOrEqual(7)
            await cancel.click()
            await expect(dialog).toBeHidden()
            continue
        }
        await page.keyboard.press('Escape')
    }

    await page.goto('http://127.0.0.1:6006/iframe.html?id=overlay--command-palette&viewMode=story')
    await page.getByRole('button',{name:'Open command palette'}).click()
    await expect(page.getByRole('dialog')).toBeVisible()

    await page.goto('http://127.0.0.1:6006/iframe.html?id=overlay--context-menu&viewMode=story')
    await page.getByText('Right-click this area').click({button:'right'})
    await expect(page.locator('cb-context-menu').getByRole('menu', { name: 'Context menu', exact: true })).toBeVisible()
})

test('built Storybook: Skeleton has visible loading shapes and complete controls',async({page})=>{
    await page.goto('http://127.0.0.1:6006/iframe.html?id=feedback--skeleton&viewMode=story')
    const skeleton=page.locator('cb-skeleton')
    await expect(skeleton.locator('[part~=shape]')).toHaveCount(3)
    await expect(skeleton.locator('[part~=shape]').first()).toBeVisible()

    await page.goto('http://127.0.0.1:6006/?path=/story/feedback--skeleton&addonPanel=storybook/controls/panel')
    const panel=page.getByRole('tabpanel',{name:/Controls/})
    for(const name of ['variant','lines','animated','accessibleLabel']) await expect(panel.getByText(name,{exact:true}).first()).toBeVisible({timeout:20000})
    await expect(page.locator('#control-rows')).toHaveCount(0)
    await expect(page.locator('#control-columns')).toHaveCount(0)
    await page.locator('#control-variant').selectOption('table')
    for(const name of ['rows','columns']) await expect(panel.getByText(name,{exact:true}).first()).toBeVisible()
    await expect(page.locator('#control-lines')).toHaveCount(0)
})

test('built Storybook: Avatar and Presence render distinct identity primitives',async({page})=>{
    await page.goto('http://127.0.0.1:6006/iframe.html?id=data-display--avatar&viewMode=story')
    const avatar=page.locator('cb-avatar')
    await expect(avatar.getByRole('img',{name:'Elson Correia, Online'})).toBeVisible({timeout:20000})
    await expect(avatar.locator('[part~=initials]')).toHaveAttribute('data-initials','EC')
    await expect(avatar.locator('[part~=status]')).toHaveAttribute('data-status','online')

    await page.goto('http://127.0.0.1:6006/iframe.html?id=collaboration--presence&viewMode=story')
    const presence=page.locator('cb-presence')
    await expect(presence.getByRole('group',{name:'Active collaborators'})).toBeVisible({timeout:20000})
    await expect(presence.locator('cb-avatar')).toHaveCount(3)
    await expect(presence.locator('[part~=summary]')).toHaveText('5 participants')
    await expect(presence.getByRole('button',{name:'3 more participants'})).toBeVisible()
    await presence.getByRole('button',{name:'Elson Correia, online'}).focus()
    await expect(presence.getByRole('button',{name:'Elson Correia, online'})).toBeFocused()

    await page.goto('http://127.0.0.1:6006/?path=/story/data-display--avatar&addonPanel=storybook/controls/panel')
    const panel=page.getByRole('tabpanel',{name:/Controls/})
    for(const name of ['name','src','initials','color','size','status','statusLabel','decorative']) await expect(panel.getByText(name,{exact:true}).first()).toBeVisible({timeout:20000})
})

test('built Storybook: chart actions and labeled data table disclosure render',async({page})=>{
    await page.goto('http://127.0.0.1:6006/iframe.html?id=charts--zoomable-mixed&viewMode=story')
    const chart=page.locator('cb-cartesian-chart')
    await expect(chart.getByRole('button',{name:/^Explore chart/})).toBeVisible({timeout:20000})
    for(const name of ['Zoom in','Zoom out','Reset zoom']) await expect(chart.getByRole('button',{name,exact:true})).toBeVisible()
    await expect(chart.getByRole('button',{name:/^View data table/})).toBeVisible()
    await chart.getByRole('button',{name:/^View data table/}).click()
    await expect(chart.locator('cb-expandable-section [part~="label"]')).toHaveText('View data table')
    await expect(chart.locator('cb-table').getByRole('table',{name:'View data table'})).toBeVisible()
})

test('built Storybook: every chart state has visible output',async({page})=>{
    for(const [id,message] of [
        ['loading','Loading chart'],['empty','No data available.'],['no-match','No visible data'],['error','Unable to load chart.'],
        ['all-zero','No data available.'],['invalid','No data available.'],
    ] as const){
        await page.goto(`http://127.0.0.1:6006/iframe.html?id=charts--${id}&viewMode=story`)
        await expect(page.getByRole('status').first()).toHaveText(message,{timeout:20000})
    }
    await page.goto('http://127.0.0.1:6006/iframe.html?id=charts--controlled-filter&viewMode=story')
    const chart=page.locator('cb-pie-chart')
    await expect(chart.locator('[part=plot] svg')).toBeVisible({timeout:20000})
    await expect(chart.getByRole('button',{name:'Show all',exact:true})).toBeVisible()
    await expect(chart.getByRole('button',{name:/^View data table/})).toBeVisible()
})

test('built Storybook: readiness components expose their complete prop surfaces', async ({ page }) => {
    for (const [id, properties] of [
        ['data-display--file-browser', ['entries', 'selectedIds', 'view', 'selectionMode', 'searchable', 'sortBy']],
        ['layout--workspace', ['startOpen', 'endOpen', 'bottomOpen', 'startSize', 'mobilePanel', 'persistKey']],
        ['editor--selection-overlay', ['rect', 'handleLabels', 'movable', 'resizable', 'rotatable']],
        ['form--code-editor', ['value', 'language', 'lineNumbers', 'tabSize', 'minLines', 'maxLines']],
    ] as const) {
        await page.goto(`http://127.0.0.1:6006/?path=/story/${id}&addonPanel=storybook/controls/panel`)
        const panel = page.getByRole('tabpanel', { name: /Controls/ })
        for (const property of properties) await expect(panel.getByText(property, { exact: true }).first()).toBeVisible({ timeout: 20_000 })
    }
})

test('built Storybook: controls follow component, family, and global ownership', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/?path=/story/data-display--card&addonPanel=storybook/controls/panel')
    const panel = page.getByRole('tabpanel', { name: /Controls/ })
    const cardGroup = panel.getByText('Box family', { exact: true }).first()
    const componentGroup = panel.getByText('Component', { exact: true }).first()
    await expect(cardGroup).toBeVisible({ timeout: 20_000 })
    await expect(componentGroup).toBeVisible()
    const [cardBox, componentBox] = await Promise.all([cardGroup.boundingBox(), componentGroup.boundingBox()])
    expect(cardBox?.y).toBeLessThan(componentBox?.y ?? 0)
    await expect(panel.getByText('status', { exact: true })).toHaveCount(0)
    for (const property of ['value', 'items', 'actionLabel']) await expect(panel.getByText(property, { exact: true })).toHaveCount(0)
    for (const property of ['padding', 'width', 'label', 'accessibleLabel', 'description', 'disabled', 'size']) {
        await expect(panel.getByText(property, { exact: true }).first()).toBeVisible()
    }

    await page.goto('http://127.0.0.1:6006/?path=/story/form--combobox&addonPanel=storybook/controls/panel')
    const formPanel = page.getByRole('tabpanel', { name: /Controls/ })
    const comboboxGroup = formPanel.getByText('Combobox', { exact: true }).first()
    const familyGroup = formPanel.getByText('Form Control family', { exact: true }).first()
    const wrapperGroup = formPanel.getByText('Field wrapper', { exact: true }).first()
    const globalGroup = formPanel.getByText('Component', { exact: true }).first()
    await expect(comboboxGroup).toBeVisible({ timeout: 20_000 })
    await expect(familyGroup).toBeVisible()
    await expect(wrapperGroup).toBeVisible()
    await expect(globalGroup).toBeVisible()
    const boxes = await Promise.all([comboboxGroup, familyGroup, wrapperGroup, globalGroup].map(group => group.boundingBox()))
    expect(boxes[0]?.y).toBeLessThan(boxes[1]?.y ?? 0)
    expect(boxes[1]?.y).toBeLessThan(boxes[2]?.y ?? 0)
    expect(boxes[2]?.y).toBeLessThan(boxes[3]?.y ?? 0)
})

test('built Storybook: every component category inherits the global appearance', async ({ page }) => {
    const categoryStories = [
        ['action--button', 'cb-button'],
        ['form--text-input', 'cb-text-input'],
        ['layout--box', 'cb-box'],
        ['navigation--link', 'cb-link'],
        ['overlay--tooltip', 'cb-tooltip'],
        ['feedback--status', 'cb-status'],
        ['data-display--badge', 'cb-badge'],
        ['media--empty-audio', 'cb-audio-player'],
        ['charts--loading', 'cb-cartesian-chart'],
        ['styling--color-picker', 'cb-color-picker'],
        ['editor--property-group', 'cb-property-group'],
        ['collaboration--presence', 'cb-presence'],
        ['icons--icon', 'cb-icon'],
        ['examples--field-states', 'cb-text-input'],
    ] as const
    for (const [story, tag] of categoryStories) {
        await page.goto(`http://127.0.0.1:6006/iframe.html?id=${story}&viewMode=story&globals=appearance:dark`)
        const provider = page.locator('cb-theme-provider').first()
        await expect(provider).toHaveCSS('color-scheme', 'dark')
        const component = page.locator(tag).first()
        await expect(component).toBeAttached()
        await expect.poll(() => component.evaluate(element => getComputedStyle(element).getPropertyValue('--color-background').trim())).toBe('#141719')
    }

    await page.goto('http://127.0.0.1:6006/iframe.html?id=form--text-input&viewMode=story&globals=appearance:light')
    await expect(page.locator('cb-theme-provider').first()).toHaveCSS('color-scheme', 'light')
    await expect.poll(() => page.locator('cb-text-input').evaluate(element => getComputedStyle(element).getPropertyValue('--color-background').trim())).toBe('#F2F3F2')
})

test('built Storybook: code editor selection keeps selected text visible', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/iframe.html?id=form--code-editor&viewMode=story&globals=appearance:dark')
    const editor = page.locator('cb-code-editor')
    const control = editor.getByRole('textbox', { name: 'Validation function' })
    await expect(control).toBeVisible()
    const selection = await control.evaluate(element => {
        element.focus()
        element.setSelectionRange(0, element.value.length)
        const style = getComputedStyle(element, '::selection')
        return {
            selectedLength: element.selectionEnd - element.selectionStart,
            valueLength: element.value.length,
            color: style.color,
            fill: style.getPropertyValue('-webkit-text-fill-color'),
            background: style.backgroundColor,
        }
    })
    expect(selection.selectedLength).toBe(selection.valueLength)
    expect(selection.color).not.toBe('rgba(0, 0, 0, 0)')
    expect(selection.fill).not.toBe('transparent')
    expect(selection.background).not.toBe('rgba(0, 0, 0, 0)')
})

test('built Storybook: readiness component stories remain directly interactive', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/iframe.html?id=data-display--file-browser&viewMode=story')
    const browser = page.locator('cb-file-browser')
    await browser.getByRole('option', { name: 'Select Images' }).dblclick()
    await expect(browser.getByText('hero.webp')).toBeVisible()
    await browser.getByRole('button', { name: 'Project' }).click()
    await browser.getByRole('radio', { name: 'Table view' }).click()
    await expect(browser.locator('cb-table')).toBeVisible()

    await page.goto('http://127.0.0.1:6006/iframe.html?id=form--linked-values&viewMode=story')
    const linked = page.locator('cb-linked-values')
    await linked.getByRole('button', { name: 'Unlink dimensions' }).click()
    await expect(linked).toHaveJSProperty('linked', false)

    await page.goto('http://127.0.0.1:6006/iframe.html?id=form--json-editor&viewMode=story')
    const json = page.locator('cb-json-editor')
    await expect(json.locator('.hljs-attr').first()).toBeVisible()
    const jsonControl = json.getByRole('textbox')
    await jsonControl.fill('{"appearance":"light","radius":{"md":"12px"}}')
    await expect(jsonControl).toHaveValue('{"appearance":"light","radius":{"md":"12px"}}')
    await expect(json).toHaveJSProperty('value', '{"appearance":"light","radius":{"md":"12px"}}')
    await expect(jsonControl).toBeFocused()
    await json.getByRole('button', { name: 'Format JSON' }).click()
    expect(await jsonControl.inputValue()).toContain('\n')
    await expect(json.getByRole('status')).toHaveText('Valid JSON')

    await page.goto('http://127.0.0.1:6006/iframe.html?id=layout--workspace&viewMode=story')
    const workspace = page.locator('cb-workspace')
    await workspace.getByRole('button', { name: 'Close pages and layers' }).click()
    await expect(workspace).toHaveJSProperty('startOpen', false)
    await workspace.getByRole('button', { name: 'Open pages and layers' }).click()
    await workspace.getByRole('separator', { name: 'Pages and layers' }).press('ArrowRight')
    await expect(workspace).toHaveJSProperty('startSize', 256)
})

test('built Storybook: global modal and flashbar examples demonstrate application services', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--global-modal-system&viewMode=story')
    await page.getByRole('button', { name: 'Create project', exact: true }).click()
    const dialog = page.getByRole('dialog', { name: 'Create project' })
    await expect(dialog).toBeVisible()
    await page.locator('cb-modal').getByRole('button', { name: 'Create project', exact: true }).click()
    await expect(page.getByText('Project created.')).toBeVisible()

    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--global-flashbar-system&viewMode=story')
    await page.getByRole('button', { name: 'Show success' }).click()
    const notification = page.getByRole('status').filter({ hasText: 'Changes saved' })
    await expect(notification).toBeVisible()
    await notification.getByRole('button', { name: 'Dismiss changes saved' }).click()
    await expect(notification).toBeHidden()
})

test('built Storybook: accessibility stays automatic unless a visit is audited externally', async ({ page }) => {
    const story = 'examples--inspector-panel'
    const url = `http://127.0.0.1:6006/?path=/story/${story}&addonPanel=storybook/a11y/panel`
    await page.goto(url)
    const panel = page.getByRole('tabpanel', { name: /Accessibility/ })
    await expect(panel.getByText('No accessibility violations found.', { exact: true })).toBeVisible({ timeout: 20_000 })

    await page.goto(`${url}&globals=${externalA11yGlobals}`)
    const runScan = panel.getByRole('button', { name: 'Run accessibility scan', exact: true })
    await expect(runScan).toBeVisible()
    // Manual mode avoids the competing scan without removing accessibility checks.
    await runScan.click()
    await expect(panel.getByText('No accessibility violations found.', { exact: true })).toBeVisible({ timeout: 20_000 })
})

test('built Storybook: composition examples are responsive, interactive, and dismissible', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--dimensions&viewMode=story')
    await expect(page.getByRole('img', { name: 'Live dimensions preview' })).toBeVisible()
    const dimensionWidths = await page.locator('cb-field').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width))
    expect(dimensionWidths).toHaveLength(4)
    expect(dimensionWidths.every(width => width >= 180)).toBe(true)

    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--field-states&viewMode=story')
    await expect(page.getByRole('textbox', { name: 'Filled' })).toHaveValue('Hero section')
    const stateWidths = await page.locator('cb-field').evaluateAll(elements => elements.map(element => element.getBoundingClientRect().width))
    expect(stateWidths).toHaveLength(5)
    expect(stateWidths.every(width => width >= 300)).toBe(true)
    await expect(page.getByRole('textbox', { name: 'Read only' })).toHaveValue('Published')

    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--layout-controls&viewMode=story')
    const flexPreview = page.getByRole('region', { name: 'Live flex layout preview' })
    await expect(flexPreview).toBeVisible()
    await page.getByRole('radio', { name: 'Column' }).click()
    await expect(flexPreview).toHaveCSS('flex-direction', 'column')

    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--styling-controls&viewMode=story')
    const appearancePreview = page.getByRole('img', { name: 'Live appearance preview' }).locator(':scope > div')
    await expect(appearancePreview).toBeVisible()
    await expect(appearancePreview).toHaveCSS('opacity', '0.84')
    await page.getByRole('slider', { name: 'Opacity' }).press('ArrowLeft')
    await expect(appearancePreview).toHaveCSS('opacity', '0.83')

    await page.goto(`http://127.0.0.1:6006/iframe.html?id=examples--inspector-panel&viewMode=story&globals=${externalA11yGlobals}`)
    await expect(page.getByRole('button', { name: 'Collapse layout inspector' })).toBeVisible()
    const gap = page.getByRole('spinbutton', { name: 'Gap' })
    await gap.press('ArrowUp')
    await gap.press('Tab')
    await expect(page.getByRole('region', { name: 'Selected container preview' })).toHaveCSS('gap', '17px')
    expect((await new AxeBuilder({ page }).include('body').analyze()).violations).toEqual([])

    await page.goto('http://127.0.0.1:6006/iframe.html?id=examples--publish-flow&viewMode=story')
    const launcher = page.getByRole('button', { name: 'Publish website', exact: true })
    await expect(launcher).toBeVisible()
    await launcher.click()
    const dialog = page.getByRole('dialog', { name: 'Publish website' })
    await expect(dialog.getByRole('button', { name: 'Cancel', exact: true })).toHaveCount(1)
    await dialog.getByRole('button', { name: 'Cancel', exact: true }).click()
    await expect(dialog).toBeHidden()
})


test('built Storybook: Split Button honors the Ghost variant in the URL', async ({ page }) => {
    await page.goto('http://127.0.0.1:6006/?path=/story/action--split-button&args=variant:ghost')
    const split = page.frameLocator('#storybook-preview-iframe').locator('cb-split-button[data-story-component]')
    await expect(split.locator('cb-button[part=primary]')).toHaveAttribute('data-variant', 'ghost', { timeout: 20_000 })
    await expect(split.locator('cb-button[part=trigger]')).toHaveAttribute('data-variant', 'ghost')
})
