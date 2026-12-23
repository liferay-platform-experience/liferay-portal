/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	getCMSContentFilters,
	getCMSContentsApiURL,
} from '../../src/main/resources/META-INF/resources/item_selector/openCMSContentSelectorModal';
import {decodeSearchURL} from '../__lib__';

const SPACES = [
	{groupId: 20, name: 'Marketing'},
	{groupId: 21, name: 'Products'},
];

describe('getCMSContentsApiURL', () => {
	it('lists the approved contents of the given spaces', () => {
		const url = decodeSearchURL(getCMSContentsApiURL(SPACES, null));

		expect(url).toContain("(cmsSection eq 'contents')");
		expect(url).toContain('(groupIds/any(g:g in (20, 21)))');
		expect(url).toContain('(status in (0))');
	});

	it('lists the contents of the given folder', () => {
		const url = decodeSearchURL(getCMSContentsApiURL(SPACES, 42));

		expect(url).toContain('(folderId eq 42)');
		expect(url).not.toContain('(cmsRoot eq true)');
	});
});

describe('getCMSContentFilters', () => {
	it('filters by content structure and by space', () => {
		const filters = getCMSContentFilters(SPACES);

		expect(filters.map(({id}) => id)).toEqual([
			'groupIds',
			'objectDefinitionExternalReferenceCode',
		]);
		expect(filters[1]).toMatchObject({
			apiURL: "/o/object-admin/v1.0/object-definitions?filter=objectFolderExternalReferenceCode eq 'L_CMS_CONTENT_STRUCTURES'",
		});
	});

	it('omits the space filter when there is a single space', () => {
		expect(getCMSContentFilters([SPACES[0]]).map(({id}) => id)).toEqual([
			'objectDefinitionExternalReferenceCode',
		]);
	});
});
