/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom';
import {act, screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {fetch} from 'frontend-js-web';

import openCMSContentSelectorModal, {
	getCMSContentFilters,
	getCMSContentSources,
	getCMSContentsApiURL,
	getInitialSourceKey,
	getItemSelectorViewSelectionTitle,
	getItemSelectorViewSources,
} from '../../src/main/resources/META-INF/resources/item_selector/openCMSContentSelectorModal';
import {decodeSearchURL} from '../__lib__';

jest.mock('frontend-js-web', () => ({
	...(jest.requireActual('frontend-js-web') as any),
	fetch: jest.fn(),
}));

const EVENT_NAME = '_pageEditor_selectInfoItem';

const ITEM_SELECTOR_VIEWS = [
	{
		key: 'com.liferay.journal.model.JournalArticle',
		label: 'Web Content',
		url: 'http://localhost/group/guest/~/control_panel/manage/-/select/infoitem/_pageEditor_selectInfoItem?p_p_id=com_liferay_item_selector_web_portlet_ItemSelectorPortlet&itemType=journal',
	},
	{
		key: 'com.liferay.asset.kernel.model.AssetCategory',
		label: 'Categories',
		url: 'http://localhost/group/guest/~/control_panel/manage/-/select/infoitem/_pageEditor_selectInfoItem?p_p_id=com_liferay_item_selector_web_portlet_ItemSelectorPortlet&itemType=category',
	},
];

const SPACES = [
	{externalReferenceCode: 'MARKETING', groupId: 20, name: 'Marketing'},
	{externalReferenceCode: 'PRODUCTS', groupId: 21, name: 'Products'},
];

const mockedFetch = fetch as jest.Mock;

function getDecodedSearchURLs() {
	return mockedFetch.mock.calls
		.map(([url]) => decodeSearchURL(url?.toString?.() ?? ''))
		.filter((url) => url.includes('/o/search/v1.0/search'));
}

function getLastSearchURL() {
	return getDecodedSearchURLs().at(-1) ?? '';
}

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
	it('filters by content structure only', () => {
		const filters = getCMSContentFilters();

		expect(filters.map(({id}) => id)).toEqual([
			'objectDefinitionExternalReferenceCode',
		]);
		expect(filters[0]).toMatchObject({
			apiURL: "/o/object-admin/v1.0/object-definitions?filter=objectFolderExternalReferenceCode eq 'L_CMS_CONTENT_STRUCTURES'",
		});
	});
});

describe('getCMSContentSources', () => {
	it('returns one source per space', () => {
		expect(getCMSContentSources(SPACES)).toEqual([
			{icon: 'box-container', key: 'space-20', label: 'Marketing'},
			{icon: 'box-container', key: 'space-21', label: 'Products'},
		]);
	});
});

describe('getItemSelectorViewSources', () => {
	it('returns one source per item selector view', () => {
		expect(getItemSelectorViewSources(ITEM_SELECTOR_VIEWS)).toEqual([
			{icon: 'catalog', key: 'view-0', label: 'Web Content'},
			{icon: 'catalog', key: 'view-1', label: 'Categories'},
		]);
	});
});

describe('getInitialSourceKey', () => {
	it('opens on the view of the mapped item type', () => {
		expect(
			getInitialSourceKey(SPACES, ITEM_SELECTOR_VIEWS, {
				className: 'com.liferay.asset.kernel.model.AssetCategory',
			})
		).toBe('view-1');
	});

	it('opens on the space that holds the mapped content', () => {
		expect(
			getInitialSourceKey(SPACES, ITEM_SELECTOR_VIEWS, {
				className: 'com.liferay.object.model.ObjectDefinition#L_BLOG',
				scopeExternalReferenceCode: 'PRODUCTS',
			})
		).toBe('space-21');
	});

	it('opens on the first source otherwise', () => {
		expect(getInitialSourceKey(SPACES, ITEM_SELECTOR_VIEWS)).toBe(
			'space-20'
		);
		expect(getInitialSourceKey([], ITEM_SELECTOR_VIEWS)).toBe('view-0');
	});
});

describe('getItemSelectorViewSelectionTitle', () => {
	it('reads the title from the JSON value or the selection', () => {
		expect(
			getItemSelectorViewSelectionTitle({
				value: JSON.stringify({classPK: '7', title: 'Welcome'}),
			})
		).toBe('Welcome');
		expect(
			getItemSelectorViewSelectionTitle({value: {title: 'Pricing'}})
		).toBe('Pricing');
		expect(getItemSelectorViewSelectionTitle({value: 'not json'})).toBe('');
	});

	it('reads the title of the first item of a keyed selection', () => {
		expect(
			getItemSelectorViewSelectionTitle({
				42: {classPK: '42', title: 'Campaign Topic'},
			})
		).toBe('Campaign Topic');
	});
});

describe('openCMSContentSelectorModal', () => {
	let root: {unmount?: () => void} | undefined;

	function openModal(
		props: Partial<Parameters<typeof openCMSContentSelectorModal>[0]> = {}
	) {
		root = openCMSContentSelectorModal({
			itemSelectedEventName: EVENT_NAME,
			itemSelectorViews: ITEM_SELECTOR_VIEWS,
			onItemSelectorViewSelect: jest.fn(),
			onSelect: jest.fn(),
			spaces: SPACES,
			...props,
		}) as {unmount?: () => void};
	}

	const listeners = new Map<string, Set<(event: any) => void>>();

	const originalFire = Liferay.fire;
	const originalOn = Liferay.on;

	beforeAll(() => {
		Object.assign(Liferay.ThemeDisplay, {
			isImpersonated: () => false,
		});

		Object.assign(Liferay, {
			fire: (eventName: string, event: any) => {
				listeners
					.get(eventName)
					?.forEach((listener) => listener(event));
			},
			on: (eventName: string, listener: (event: any) => void) => {
				if (!listeners.has(eventName)) {
					listeners.set(eventName, new Set());
				}

				listeners.get(eventName)!.add(listener);

				return {
					detach: () => listeners.get(eventName)!.delete(listener),
				};
			},
		});
	});

	beforeEach(() => {
		mockedFetch.mockImplementation((url: string | URL) => {
			const decodedURL = decodeSearchURL(url.toString());

			const items = decodedURL.includes('(folderId eq 555)')
				? [
						{
							embedded: {externalReferenceCode: 'C', id: 2},
							entryClassName:
								'com.liferay.object.model.ObjectEntry',
							title: 'Nested Content',
						},
					]
				: [
						{
							embedded: {externalReferenceCode: 'F', id: 555},
							entryClassName:
								'com.liferay.object.model.ObjectEntryFolder',
							title: 'Campaigns',
						},
					];

			return Promise.resolve({
				json: () =>
					Promise.resolve({
						items,
						lastPage: 1,
						page: 1,
						totalCount: items.length,
					}),
				ok: true,
			});
		});
	});

	afterEach(() => {
		root?.unmount?.();
		root = undefined;

		document.body.innerHTML = '';

		jest.clearAllMocks();
	});

	afterAll(() => {
		Object.assign(Liferay, {fire: originalFire, on: originalOn});

		Object.assign(Liferay.ThemeDisplay, {
			isImpersonated: undefined,
		});
	});

	it('lists the spaces and the item types in their own sections', async () => {
		openModal();

		const dialog = await screen.findByRole('dialog');

		const spaces = await within(dialog).findByRole('navigation', {
			name: 'spaces',
		});
		const contentTypes = within(dialog).getByRole('navigation', {
			name: 'content-types',
		});

		expect(within(spaces).getByText('Marketing')).toBeInTheDocument();
		expect(within(spaces).getByText('Products')).toBeInTheDocument();
		expect(
			within(contentTypes).getByText('Web Content')
		).toBeInTheDocument();
		expect(
			within(contentTypes).getByText('Categories')
		).toBeInTheDocument();

		await waitFor(() => {
			expect(getLastSearchURL()).toContain('(groupIds/any(g:g in (20)))');
		});
	});

	it('scopes the list and resets the breadcrumb when another space is picked', async () => {
		const user = userEvent.setup();

		openModal();

		const dialog = await screen.findByRole('dialog');

		await user.click(await within(dialog).findByText('Campaigns'));

		await waitFor(() => {
			expect(getLastSearchURL()).toContain('(folderId eq 555)');
		});

		const spaces = within(dialog).getByRole('navigation', {
			name: 'spaces',
		});

		await user.click(within(spaces).getByText('Products'));

		await waitFor(() => {
			expect(getLastSearchURL()).toContain('(groupIds/any(g:g in (21)))');
		});

		expect(getLastSearchURL()).not.toContain('(folderId eq 555)');

		const breadcrumb = within(dialog).getByRole('navigation', {
			name: 'Breadcrumb',
		});

		expect(breadcrumb).toHaveTextContent('Products');
		expect(breadcrumb).not.toHaveTextContent('Campaigns');
	});

	it('renders the item selector view of the picked type with the mapped item', async () => {
		const user = userEvent.setup();

		openModal({
			selectedItem: {
				externalReferenceCode: 'ARTICLE_ERC',
				id: '77',
				label: 'Welcome',
			},
		});

		const dialog = await screen.findByRole('dialog');

		const contentTypes = await within(dialog).findByRole('navigation', {
			name: 'content-types',
		});

		await user.click(within(contentTypes).getByText('Web Content'));

		const iframe = within(dialog).getByTitle('Web Content');

		const src = new URL(iframe.getAttribute('src')!);

		expect(src.searchParams.get('itemType')).toBe('journal');
		expect(
			src.searchParams.get(
				'_com_liferay_item_selector_web_portlet_ItemSelectorPortlet_bodyCssClass'
			)
		).toBe('cadmin dialog-iframe-popup');
		expect(iframe).toHaveAttribute('data-selecteditemsercs', 'ARTICLE_ERC');
		expect(iframe).toHaveAttribute('data-selecteditemsids', '77');
		expect(iframe).toHaveAttribute('data-selecteditemslabels', 'Welcome');

		expect(
			within(dialog).queryByRole('navigation', {name: 'Breadcrumb'})
		).not.toBeInTheDocument();
		expect(
			within(dialog).getByRole('button', {name: 'select'})
		).toBeDisabled();
	});

	it('returns the selection of the item selector view once confirmed', async () => {
		const onItemSelectorViewSelect = jest.fn();
		const user = userEvent.setup();

		openModal({
			onItemSelectorViewSelect,
			selectedItem: {
				className: 'com.liferay.asset.kernel.model.AssetCategory',
			},
		});

		const dialog = await screen.findByRole('dialog');

		expect(await within(dialog).findByTitle('Categories')).toBeVisible();

		const value = JSON.stringify({
			className: 'com.liferay.asset.kernel.model.AssetCategory',
			classPK: '31',
			title: 'Pricing',
		});

		act(() => {
			Liferay.fire(EVENT_NAME, {data: {value}});
		});

		expect(await within(dialog).findByText('x-selected')).toBeVisible();

		await user.click(within(dialog).getByRole('button', {name: 'select'}));

		expect(onItemSelectorViewSelect).toHaveBeenCalledWith({value});
	});
});
