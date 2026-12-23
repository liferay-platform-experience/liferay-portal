/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {openCMSContentSelectorModal} from '@liferay/frontend-js-item-selector-web';
import {fetch} from 'frontend-js-web';

import {openCMSContentSelector} from '../../../src/main/resources/META-INF/resources/page_editor/common/openCMSContentSelector';

const CLASS_NAME = 'com.liferay.object.model.ObjectDefinition#L_BLOG_POST';

jest.mock('frontend-js-web', () => ({
	...(jest.requireActual('frontend-js-web') as any),
	fetch: jest.fn(),
}));

jest.mock('@liferay/frontend-js-item-selector-web', () => ({
	openCMSContentSelectorModal: jest.fn(),
}));

jest.mock(
	'../../../src/main/resources/META-INF/resources/page_editor/app/config/index',
	() => ({
		config: {
			cmsContentItemSelector: {
				assetTypes: [
					{
						assetClassNameId: '2001',
						className: 'com.liferay.journal.model.JournalArticle',
						classNameId: '2001',
						label: 'Web Content Article',
					},
					{
						assetClassNameId: '2002',
						className:
							'com.liferay.portal.kernel.repository.model.FileEntry',
						classNameId: '2003',
						label: 'Document',
					},
				],
				classNameIds: {
					'com.liferay.object.model.ObjectDefinition#L_BLOG_POST':
						'1001',
				},
				sites: [
					{
						current: true,
						externalReferenceCode: 'SITE_ERC',
						groupId: 30,
						kind: 'site',
						name: 'Guest',
					},
					{
						current: false,
						externalReferenceCode: 'LIBRARY_ERC',
						groupId: 31,
						kind: 'assetLibrary',
						name: 'Library',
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
		(fetch as jest.Mock).mockReset();
		(openCMSContentSelectorModal as jest.Mock).mockReset();
	});

	it('passes the site sources and the asset types to the modal', async () => {
		const props = await openSelector();

		expect(props.assetTypes).toEqual([
			{classNameId: '2001', label: 'Web Content Article'},
			{classNameId: '2002', label: 'Document'},
		]);
		expect(
			props.sites.map(({groupId}: {groupId: number}) => groupId)
		).toEqual([30, 31]);
	});

	it('maps a web content of the current site to the legacy info item', async () => {
		const callback = jest.fn();

		(fetch as jest.Mock).mockResolvedValue({
			json: () => Promise.resolve({externalReferenceCode: 'ARTICLE_ERC'}),
			ok: true,
		});

		const {onSelect} = await openSelector({callback});

		await onSelect({
			assetEntryId: 900,
			className: 'com.liferay.journal.model.JournalArticle',
			classNameId: 2001,
			classPK: 77,
			groupId: 30,
			title: 'Welcome',
		});

		expect(fetch).toHaveBeenCalledWith(
			'/o/headless-delivery/v1.0/structured-contents/77?fields=externalReferenceCode'
		);
		expect(callback).toHaveBeenCalledWith({
			className: 'com.liferay.journal.model.JournalArticle',
			classNameId: '2001',
			classPK: '77',
			externalReferenceCode: 'ARTICLE_ERC',
			returnType:
				'com.liferay.item.selector.criteria.InfoItemItemSelectorReturnType',
			scopeExternalReferenceCode: undefined,
			title: 'Welcome',
		});
	});

	it('maps a document of an asset library to the FileEntry info item', async () => {
		const callback = jest.fn();

		(fetch as jest.Mock).mockResolvedValue({ok: false});

		const {onSelect} = await openSelector({callback});

		await onSelect({
			assetEntryId: 901,
			className: 'com.liferay.document.library.kernel.model.DLFileEntry',
			classNameId: 2002,
			classPK: 88,
			groupId: 31,
			title: 'Brochure.pdf',
		});

		expect(callback).toHaveBeenCalledWith(
			expect.objectContaining({
				className:
					'com.liferay.portal.kernel.repository.model.FileEntry',
				classNameId: '2003',
				classPK: '88',
				externalReferenceCode: '',
				scopeExternalReferenceCode: 'LIBRARY_ERC',
			})
		);
	});

	it('ignores site content whose type cannot be mapped', async () => {
		const callback = jest.fn();

		const {onSelect} = await openSelector({callback});

		await onSelect({
			assetEntryId: 902,
			className: 'com.liferay.wiki.model.WikiPage',
			classNameId: 9999,
			classPK: 1,
			groupId: 30,
			title: 'Wiki',
		});

		expect(callback).not.toHaveBeenCalled();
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
