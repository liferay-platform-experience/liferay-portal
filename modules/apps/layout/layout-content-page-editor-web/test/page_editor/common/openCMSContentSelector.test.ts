/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {openCMSContentSelectorModal} from '@liferay/frontend-js-item-selector-web';

import {openCMSContentSelector} from '../../../src/main/resources/META-INF/resources/page_editor/common/openCMSContentSelector';

const CLASS_NAME = 'com.liferay.object.model.ObjectDefinition#L_BLOG_POST';

jest.mock('@liferay/frontend-js-item-selector-web', () => ({
	openCMSContentSelectorModal: jest.fn(),
}));

jest.mock(
	'../../../src/main/resources/META-INF/resources/page_editor/app/config/index',
	() => ({
		config: {
			cmsContentItemSelector: {
				classNameIds: {
					'com.liferay.object.model.ObjectDefinition#L_BLOG_POST':
						'1001',
				},
				itemSelectedEventName: '_pageEditor_selectInfoItem',
				itemSelectorViews: [
					{
						key: 'com.liferay.journal.model.JournalArticle',
						label: 'Web Content',
						url: 'http://localhost/select/infoitem/_pageEditor_selectInfoItem',
					},
				],
				spaces: [
					{
						externalReferenceCode: 'SPACE_ERC',
						groupId: 20,
						name: 'Space',
					},
				],
			},
		},
	})
);

async function openSelector({
	callback = jest.fn(),
	selectedItem,
}: {
	callback?: jest.Mock;
	selectedItem?: {className?: string; classPK?: string; title?: string};
} = {}) {
	await openCMSContentSelector({
		callback,
		selectedItem,
		transformValueCallback: (value) => value,
	});

	return (openCMSContentSelectorModal as jest.Mock).mock.calls[0][0];
}

describe('openCMSContentSelector', () => {
	afterEach(() => {
		(openCMSContentSelectorModal as jest.Mock).mockReset();
	});

	it('passes the item selector views and the mapped item to the modal', async () => {
		const props = await openSelector({
			selectedItem: {
				className: 'com.liferay.journal.model.JournalArticle',
				classPK: '77',
				title: 'Welcome',
			},
		});

		expect(props.itemSelectedEventName).toBe('_pageEditor_selectInfoItem');
		expect(props.itemSelectorViews).toEqual([
			expect.objectContaining({label: 'Web Content'}),
		]);
		expect(props.selectedItem).toEqual({
			className: 'com.liferay.journal.model.JournalArticle',
			externalReferenceCode: undefined,
			id: '77',
			label: 'Welcome',
			scopeExternalReferenceCode: undefined,
		});
	});

	it('returns the value of an item selector view as the legacy selector does', async () => {
		const callback = jest.fn();

		const {onItemSelectorViewSelect} = await openSelector({callback});

		const value = {
			className: 'com.liferay.journal.model.JournalArticle',
			classNameId: '2001',
			classPK: '77',
			classTypeId: '32833',
			externalReferenceCode: 'ARTICLE_ERC',
			subtype: 'Basic Web Content',
			title: 'Welcome',
			titleMap: {en_US: 'Welcome'},
			type: 'Web Content Article',
		};

		onItemSelectorViewSelect({
			returnType:
				'com.liferay.item.selector.criteria.InfoItemItemSelectorReturnType',
			value: JSON.stringify(value),
		});

		expect(callback).toHaveBeenCalledWith({
			...value,
			returnType:
				'com.liferay.item.selector.criteria.InfoItemItemSelectorReturnType',
		});
	});

	it('maps the selected content to an info item', async () => {
		const callback = jest.fn();

		const {onSelect} = await openSelector({callback});

		onSelect({
			embedded: {
				externalReferenceCode: 'CONTENT_ERC',
				id: 42,
				scopeId: 20,
			},
			entryClassName: CLASS_NAME,
			title: 'Summer Campaign',
		});

		expect(callback).toHaveBeenCalledWith({
			className: CLASS_NAME,
			classNameId: '1001',
			classPK: '42',
			externalReferenceCode: 'CONTENT_ERC',
			returnType:
				'com.liferay.item.selector.criteria.InfoItemItemSelectorReturnType',
			scopeExternalReferenceCode: 'SPACE_ERC',
			title: 'Summer Campaign',
		});
	});

	it('ignores content whose type cannot be mapped', async () => {
		const callback = jest.fn();

		const {onSelect} = await openSelector({callback});

		onSelect({
			embedded: {
				externalReferenceCode: 'CONTENT_ERC',
				id: 42,
				scopeId: 20,
			},
			entryClassName: 'com.liferay.object.model.ObjectDefinition#OTHER',
			title: 'Summer Campaign',
		});

		expect(callback).not.toHaveBeenCalled();
	});

	it('preselects the mapped content only when it is CMS content', async () => {
		const cmsSelection = await openSelector({
			selectedItem: {
				className: CLASS_NAME,
				classPK: '42',
				title: 'Summer Campaign',
			},
		});

		expect(cmsSelection.selectedContent).toEqual({
			id: 42,
			title: 'Summer Campaign',
		});

		(openCMSContentSelectorModal as jest.Mock).mockReset();

		const legacySelection = await openSelector({
			selectedItem: {
				className: 'com.liferay.journal.model.JournalArticle',
				classPK: '7',
				title: 'Web Content',
			},
		});

		expect(legacySelection.selectedContent).toBeUndefined();
	});
});
