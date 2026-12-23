/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import '@testing-library/jest-dom';
import {screen, waitFor, within} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import {fetch} from 'frontend-js-web';

import openCMSContentSelectorModal, {
	getCMSContentFilters,
	getCMSContentSources,
	getCMSContentsApiURL,
} from '../../src/main/resources/META-INF/resources/item_selector/openCMSContentSelectorModal';
import {decodeSearchURL} from '../__lib__';

jest.mock('frontend-js-web', () => ({
	...(jest.requireActual('frontend-js-web') as any),
	fetch: jest.fn(),
}));

const SPACES = [
	{groupId: 20, name: 'Marketing'},
	{groupId: 21, name: 'Products'},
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

describe('openCMSContentSelectorModal', () => {
	let root: {unmount?: () => void} | undefined;

	beforeAll(() => {
		Object.assign(Liferay.ThemeDisplay, {
			isImpersonated: () => false,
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
		Object.assign(Liferay.ThemeDisplay, {
			isImpersonated: undefined,
		});
	});

	it('shows one sidebar source per space and scopes the list to the first one', async () => {
		root = openCMSContentSelectorModal({
			onSelect: jest.fn(),
			spaces: SPACES,
		}) as {unmount?: () => void};

		const dialog = await screen.findByRole('dialog');

		const nav = await within(dialog).findByRole('navigation', {
			name: 'source',
		});

		expect(within(nav).getByText('Marketing')).toBeInTheDocument();
		expect(within(nav).getByText('Products')).toBeInTheDocument();

		await waitFor(() => {
			expect(getLastSearchURL()).toContain('(groupIds/any(g:g in (20)))');
		});

		expect(
			within(dialog).queryByRole('button', {name: /space/})
		).not.toBeInTheDocument();
	});

	it('scopes the list and resets the breadcrumb when another space is picked', async () => {
		const user = userEvent.setup();

		root = openCMSContentSelectorModal({
			onSelect: jest.fn(),
			spaces: SPACES,
		}) as {unmount?: () => void};

		const dialog = await screen.findByRole('dialog');

		await user.click(await within(dialog).findByText('Campaigns'));

		await waitFor(() => {
			expect(getLastSearchURL()).toContain('(folderId eq 555)');
		});

		const nav = within(dialog).getByRole('navigation', {name: 'source'});

		await user.click(within(nav).getByText('Products'));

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
});
