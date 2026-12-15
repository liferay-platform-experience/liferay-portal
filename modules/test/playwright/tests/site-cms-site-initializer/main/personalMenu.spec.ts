/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {expect, mergeTests} from '@playwright/test';

import {featureFlagsTest} from '../../../fixtures/featureFlagsTest';
import {loginTest} from '../../../fixtures/loginTest';
import {usersAndOrganizationsPagesTest} from '../../../fixtures/usersAndOrganizationsPagesTest';
import {PORTLET_URLS} from '../../../utils/portletUrls';
import {closeProductMenu, openProductMenu} from '../../../utils/productMenu';

const test = mergeTests(
	featureFlagsTest({
		'LPD-88120': {enabled: true},
	}),
	loginTest(),
	usersAndOrganizationsPagesTest
);

test(
	'Personal menu is shown only in the sidebar',
	{tag: '@LPD-120933'},
	async ({page, personalMenuPage}) => {
		await page.goto(PORTLET_URLS.cms);

		try {
			await openProductMenu(page);

			await expect(personalMenuPage.sidebarAvatar).toBeVisible();
			await expect(personalMenuPage.personalBarAvatar).toBeHidden();
		}
		finally {
			await closeProductMenu(page);
		}
	}
);
