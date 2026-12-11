/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {Locator, Page, expect, mergeTests} from '@playwright/test';

import {apiHelpersTest} from '../../../fixtures/apiHelpersTest';
import {featureFlagsTest} from '../../../fixtures/featureFlagsTest';
import {isolatedSiteTest} from '../../../fixtures/isolatedSiteTest';
import {loginTest} from '../../../fixtures/loginTest';
import {pageEditorPagesTest} from '../../../fixtures/pageEditorPagesTest';
import {productMenuPageTest} from '../../../fixtures/productMenuPageTest';
import {styleBookPageTest} from '../../../fixtures/styleBookPageTest';
import {versionHistoryPagesTest} from '../../../fixtures/versionHistoryPagesTest';
import {liferayConfig} from '../../../liferay.config';
import {clickAndExpectToBeVisible} from '../../../utils/clickAndExpectToBeVisible';
import getRandomString from '../../../utils/getRandomString';
import {PORTLET_URLS} from '../../../utils/portletUrls';
import {
	closeProductMenu,
	expectProductMenuToBePinned,
	expectTogglerToKeepItsBox,
	getSidebarToggler,
	openProductMenu,
} from '../../../utils/productMenu';
import getBasicWebContentStructureId from '../../../utils/structured-content/getBasicWebContentStructureId';
import {journalPagesTest} from '../../journal-web/main/fixtures/journalPagesTest';
import {pagesPagesTest} from '../../layout-admin-web/main/fixtures/pagesPagesTest';
import getPageDefinition from '../../layout-content-page-editor-web/main/utils/getPageDefinition';
import getWidgetDefinition from '../../layout-content-page-editor-web/main/utils/getWidgetDefinition';
import {navigationMenusPagesTest} from '../../site-navigation-admin-web/main/fixtures/navigationMenusPagesTest';
import {templatesPageTest} from '../../template-web/main/fixtures/templatesPageTest';

const test = mergeTests(loginTest(), productMenuPageTest);

const scopeTest = mergeTests(
	test,
	apiHelpersTest,
	featureFlagsTest({
		'LPD-11131': {enabled: true},
		'LPS-178052': {enabled: true},
	}),
	isolatedSiteTest,
	pageEditorPagesTest
);

const siteMenuTest = mergeTests(
	featureFlagsTest({'LPD-88120': {enabled: true}}),
	isolatedSiteTest,
	loginTest()
);

const editorTest = mergeTests(
	apiHelpersTest,
	featureFlagsTest({
		'LPD-10622': {enabled: true},
		'LPD-88120': {enabled: true},
	}),
	isolatedSiteTest,
	journalPagesTest,
	loginTest(),
	navigationMenusPagesTest,
	pageEditorPagesTest,
	pagesPagesTest,
	styleBookPageTest,
	templatesPageTest,
	versionHistoryPagesTest
);

test('The Product Menu panel should be focused when Product menu is opened', async ({
	page,
	productMenuPage,
}) => {
	await page.goto('/');

	if (await productMenuPage.contentAndDataButton.isVisible()) {
		productMenuPage.closeProductMenuButton.press('Enter');
	}

	productMenuPage.openProductMenuButton.press('Enter');

	await expect(page.getByLabel('Product Menu', {exact: true})).toBeFocused();
});

function expectPropertyToBeGreaterThan(property: string, threshold: number) {
	expect(parseFloat(property.replace('px', ''))).toBeGreaterThan(threshold);
}

async function expectSiteMenuToBeHidden(page: Page) {
	await expect(getSidebarToggler(page)).toBeHidden();
	await expect(page.getByTestId('sideNavigation')).toBeHidden();
	await expect(page.locator('.unified-sidebar-toggler')).toHaveCount(0);
}

async function getComputedStyle(locator: Locator) {
	return await locator.evaluate((element) => {
		return window.getComputedStyle(element);
	});
}

function getExitLink(page: Page) {
	return page
		.getByTestId('controlMenu')
		.getByRole('link', {name: /^(Back|Go to )/});
}

test(
	'The Product Menu displays correct spacing for categories and portlets and the company logo in the sticker',
	{tag: '@LPD-66981'},
	async ({page, productMenuPage}) => {
		await test.step('Open Product Menu', async () => {
			await page.goto('/');

			await productMenuPage.openProductMenuIfClosed();
		});

		await test.step('View the company logo is displayed in sticker', async () => {
			await expect(
				page
					.getByRole('navigation', {name: 'Product Menu'})
					.locator('div.sticker')
			).toHaveCSS('background-image', /company_logo|layout_set_logo/);
		});

		const category = page.getByRole('menuitem', {
			exact: true,
			expanded: false,
			name: 'Design',
		});

		await test.step('Assert the padding settings of a category', async () => {
			const {paddingBottom, paddingLeft, paddingRight, paddingTop} =
				await getComputedStyle(category);

			const horizontalThreshold = 20;

			expectPropertyToBeGreaterThan(paddingLeft, horizontalThreshold);
			expectPropertyToBeGreaterThan(paddingRight, horizontalThreshold);

			const verticalThreshold = 10;

			expectPropertyToBeGreaterThan(paddingTop, verticalThreshold);
			expectPropertyToBeGreaterThan(paddingBottom, verticalThreshold);
		});

		const portlet = page.getByRole('menuitem', {
			exact: true,
			name: 'Style Books',
		});

		await test.step('Expand the test category', async () => {
			await clickAndExpectToBeVisible({
				target: portlet,
				trigger: category,
			});
		});

		await test.step('Assert the padding settings of a portlet', async () => {
			const {paddingBottom, paddingLeft, paddingRight, paddingTop} =
				await getComputedStyle(portlet);

			const horizontalThreshold = 14;

			expectPropertyToBeGreaterThan(paddingLeft, horizontalThreshold);
			expectPropertyToBeGreaterThan(paddingRight, horizontalThreshold);

			const verticalThreshold = 8;

			expectPropertyToBeGreaterThan(paddingTop, verticalThreshold);
			expectPropertyToBeGreaterThan(paddingBottom, verticalThreshold);
		});
	}
);

test('Control menu on home page is styled correctly after refreshing page.', async ({
	page,
}) => {
	const expectControlMenuStyles = async () => {
		const controlMenu = page.locator('#controlMenu');
		await expect(controlMenu).toHaveCSS('display', 'flex');
		await expect(controlMenu).toHaveCSS('list-style', 'outside none none');
	};

	await test.step('Navigate to home page and close product menu', async () => {
		await page.goto(liferayConfig.environment.baseUrl);
		await closeProductMenu(page);
	});

	await test.step('Verify styles after refresh with menu closed', async () => {
		await page.reload();
		await expectControlMenuStyles();
	});

	await test.step('Open product menu and verify styles after refresh', async () => {
		await openProductMenu(page);
		await page.reload();
		await expectControlMenuStyles();
	});
});

scopeTest(
	'The Content & Data panel shows the page scope name as text',
	{tag: '@LPD-118251'},
	async ({apiHelpers, page, pageEditorPage, productMenuPage, site}) => {
		const name = getRandomString();
		const widgetId = getRandomString();

		const layoutTitle = `<b>${name}</b>`;

		const layout =
			await test.step('Create a content page with a Web Content Display widget', async () => {
				return await apiHelpers.headlessDelivery.createSitePage({
					pageDefinition: getPageDefinition([
						getWidgetDefinition({
							id: widgetId,
							widgetName:
								'com_liferay_journal_content_web_portlet_JournalContentPortlet',
						}),
					]),
					siteId: site.id,
					title: layoutTitle,
				});
			});

		await test.step('Set the widget scope to the page and publish', async () => {
			await pageEditorPage.goto(layout, site.friendlyUrlPath);

			await pageEditorPage.goToWidgetConfiguration(widgetId);

			const configurationIFrame = page.frameLocator(
				'iframe[title="Configuration"]'
			);

			await configurationIFrame
				.getByRole('link', {name: 'Scope'})
				.click();

			const scopeSelect = configurationIFrame.getByLabel('Scope', {
				exact: true,
			});

			await scopeSelect.selectOption(
				(await scopeSelect
					.locator('option', {hasText: name})
					.getAttribute('value')) as string
			);

			await configurationIFrame
				.getByRole('button', {name: 'Save'})
				.click();

			await page
				.locator('.modal-header')
				.getByLabel('Close', {exact: true})
				.click();

			await pageEditorPage.publishPage();
		});

		await test.step('Select the page scope in the Content & Data panel', async () => {
			await page.goto(
				`/group${site.friendlyUrlPath}/~/control_panel/manage?p_p_id=com_liferay_journal_web_portlet_JournalPortlet`
			);

			await productMenuPage.openProductMenuIfClosed();

			const dropdownButton = page.getByLabel('Choose Scope');

			await clickAndExpectToBeVisible({
				target: dropdownButton,
				trigger: productMenuPage.contentAndDataButton,
			});

			await expect(productMenuPage.productMenuWrapper).not.toHaveClass(
				/sidenav-transition/
			);

			await dropdownButton.click();

			await page
				.locator('.dropdown-menu')
				.getByRole('menuitem', {name})
				.click();
		});

		await test.step('Check the scope name shows as text', async () => {
			const scopeName = page.locator('.scope-name');

			await expect(scopeName).toBeVisible();

			await expect
				.soft(scopeName)
				.toContainText(`${layoutTitle} (Scope)`);

			await expect
				.soft(scopeName.locator('b', {hasText: name}))
				.toHaveCount(0);
		});
	}
);

siteMenuTest(
	'The toggle stays in the same place when the Site Menu is closed, peeking and pinned',
	{tag: '@LPD-118568'},
	async ({page, site}) => {
		await page.goto(
			`/group${site.friendlyUrlPath}${PORTLET_URLS.fragments}`
		);

		try {
			await expectTogglerToKeepItsBox(page);
		}
		finally {
			await openProductMenu(page);
		}
	}
);

siteMenuTest(
	'The Page Tree header places Back between the toggle and the title',
	{tag: '@LPD-118567'},
	async ({page, site}) => {
		await page.goto(
			`/group${site.friendlyUrlPath}${PORTLET_URLS.fragments}`
		);

		await openProductMenu(page);

		const toggler = getSidebarToggler(page);

		const togglerBox = (await toggler.boundingBox())!;

		const panel = page.getByTestId('sideNavigation');

		await panel.getByText('Page Tree', {exact: true}).click();

		const label = panel.locator('[data-qa-id="unifiedSidebarLabel"]');

		await expect(label).toHaveText('Page Tree');

		const back = page.getByRole('button', {exact: true, name: 'Go Back'});

		await expect
			.poll(async () => (await back.boundingBox())?.x)
			.toBeGreaterThanOrEqual(togglerBox.x + togglerBox.width);

		const backBox = (await back.boundingBox())!;

		expect((await label.boundingBox())!.x).toBeGreaterThanOrEqual(
			backBox.x + backBox.width
		);
		expect(await toggler.boundingBox()).toEqual(togglerBox);
	}
);

editorTest(
	'The Site Menu is hidden in the page history and the Page Editor and comes back pinned in the published page',
	{tag: '@LPD-118570'},
	async ({apiHelpers, page, pageEditorPage, site, versionHistoryPage}) => {
		const layout = await apiHelpers.jsonWebServicesLayout.addLayout({
			groupId: String(site.id),
			options: {type: 'content'},
			title: getRandomString(),
		});

		await page.goto(
			`/group${site.friendlyUrlPath}${PORTLET_URLS.fragments}`
		);

		await openProductMenu(page);

		// Check the page history while the page is still a draft

		await versionHistoryPage.goto(layout, site.friendlyUrlPath);

		await expect(versionHistoryPage.versionList).toBeVisible();

		await expectSiteMenuToBeHidden(page);

		// Check the Page Editor and publish the page

		await pageEditorPage.goto(layout, site.friendlyUrlPath);

		await expect(pageEditorPage.publishButton).toBeVisible();

		await expectSiteMenuToBeHidden(page);

		await pageEditorPage.publishPage();

		// Check the published page, which renders through the same layout type

		await page.goto(`/web${site.friendlyUrlPath}${layout.friendlyURL}`);

		await expectProductMenuToBePinned(page);
	}
);

editorTest(
	'The Site Menu is hidden in the navigation menu builder, the template editor and the style book editor but stays in the lists',
	{tag: '@LPD-118570'},
	async ({
		navigationMenusPage,
		page,
		site,
		styleBooksPage,
		templatesPage,
	}) => {
		await editorTest.step('Navigation menu builder', async () => {
			await navigationMenusPage.goto(site.friendlyUrlPath);

			await expect(getSidebarToggler(page)).toBeVisible();

			await navigationMenusPage.createNavigationMenu(getRandomString());

			await expect(navigationMenusPage.addMenuItemButton).toBeVisible();

			await expectSiteMenuToBeHidden(page);
		});

		await editorTest.step('Template editor', async () => {
			await templatesPage.gotoWidgetTemplates(site.friendlyUrlPath);

			await expect(getSidebarToggler(page)).toBeVisible();

			await templatesPage.gotoNewWidgetTemplate(
				'Asset Publisher Template'
			);

			await expect(
				page.getByPlaceholder('Untitled Template')
			).toBeVisible();

			await expectSiteMenuToBeHidden(page);
		});

		await editorTest.step('Style book editor', async () => {
			await styleBooksPage.goto(site.friendlyUrlPath);

			await expect(getSidebarToggler(page)).toBeVisible();

			await styleBooksPage.create(getRandomString());

			await expectSiteMenuToBeHidden(page);
		});
	}
);

editorTest(
	'The Site Menu is hidden in the utility page, display page template and web content editors but stays in the lists and a viewed display page',
	{tag: '@LPD-118570'},
	async ({
		apiHelpers,
		displayPageTemplatesPage,
		journalEditArticlePage,
		journalPage,
		page,
		site,
		utilityPagesPage,
	}) => {
		await editorTest.step('Utility page editor', async () => {
			await utilityPagesPage.goto(site.friendlyUrlPath);

			await expect(getSidebarToggler(page)).toBeVisible();

			await utilityPagesPage.createPage({
				draft: true,
				name: getRandomString(),
				type: '404 Error',
			});

			await expect(utilityPagesPage.publishButton).toBeVisible();

			await expectSiteMenuToBeHidden(page);

			await expect(getExitLink(page)).toBeVisible();

			await utilityPagesPage.goToViewMode();

			await expect(getSidebarToggler(page)).toBeVisible();
		});

		await editorTest.step('Display page template editor', async () => {
			await displayPageTemplatesPage.goto(site.friendlyUrlPath);

			const name = getRandomString();

			await displayPageTemplatesPage.createTemplate({
				contentSubtype: 'Basic Web Content',
				contentType: 'Web Content Article',
				name,
			});

			await displayPageTemplatesPage.goto(site.friendlyUrlPath);

			await expect(getSidebarToggler(page)).toBeVisible();

			await displayPageTemplatesPage.editTemplate(name);

			await expectSiteMenuToBeHidden(page);

			await expect(getExitLink(page)).toBeVisible();

			await displayPageTemplatesPage.goto(site.friendlyUrlPath);

			await displayPageTemplatesPage.markAsDefault(name);

			const title = getRandomString();

			await apiHelpers.headlessDelivery.postStructuredContent({
				contentStructureId:
					await getBasicWebContentStructureId(apiHelpers),
				datePublished: null,
				siteId: site.id,
				title,
				viewableBy: 'Anyone',
			});

			await page.goto(`/web${site.friendlyUrlPath}/w/${title}`);

			await expect(getSidebarToggler(page)).toBeVisible();
			await expect(page).toHaveTitle(new RegExp(title));
		});

		await editorTest.step('Web content editor', async () => {
			await journalPage.goto(site.friendlyUrlPath);

			await expect(getSidebarToggler(page)).toBeVisible();

			await journalEditArticlePage.goto({siteUrl: site.friendlyUrlPath});

			await expectSiteMenuToBeHidden(page);

			await expect(getExitLink(page)).toBeVisible();
		});
	}
);
