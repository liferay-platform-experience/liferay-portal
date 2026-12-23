/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {isFooterSelection} from '../../src/main/resources/META-INF/resources/item_selector/ItemSelectorViewFrame';

describe('isFooterSelection', () => {
	it('is false until the footer button holds a selected item', () => {
		expect(isFooterSelection({})).toBe(false);
		expect(
			isFooterSelection({
				value: JSON.stringify({
					classPK: 'undefined',
					title: 'undefined',
				}),
			})
		).toBe(false);
		expect(isFooterSelection({value: 'not json'})).toBe(false);
	});

	it('is true when the footer button holds a selected item', () => {
		expect(
			isFooterSelection({
				value: JSON.stringify({classPK: '42', title: 'Products'}),
			})
		).toBe(true);
	});
});
