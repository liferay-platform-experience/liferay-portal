/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {act, render, screen, waitFor} from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import React from 'react';

import '@testing-library/jest-dom';

// eslint-disable-next-line @liferay/portal/no-cross-module-deep-import, @liferay/no-extraneous-dependencies
import {checkAccessibility} from '@liferay/layout-js-components-web/test/__lib__/index';

import UnifiedSidebarPersonalMenu from '../../src/main/resources/META-INF/resources/unified_sidebar/UnifiedSidebarPersonalMenu';

const DEFAULT_PROPS = {
	color: 3,
	isImpersonated: false,
	itemsURL: '/items-url',
	notificationsCount: 0,
	showColorSchemeButton: false,
	userName: 'Test Test',
	visible: true,
};

const ITEMS = JSON.stringify([
	{
		items: [{href: '/my-profile', label: 'My Profile'}],
		label: 'Group Label',
		type: 'group',
	},
]);

const fetchMock = fetch as unknown as {
	mockResponseOnce: (body: string | (() => Promise<string>)) => void;
};

describe('UnifiedSidebarPersonalMenu', () => {
	it('lists the fetched items under the label of the first group', async () => {
		fetchMock.mockResponseOnce(ITEMS);

		render(<UnifiedSidebarPersonalMenu {...DEFAULT_PROPS} />);

		const trigger = screen.getByRole('button', {name: /x-user-profile/});

		expect(trigger).toHaveTextContent('Test Test');

		await userEvent.click(trigger);

		expect(
			await screen.findByText('Group Label', {
				selector: '.dropdown-subheader',
			})
		).toBeInTheDocument();
		expect(
			screen.getByRole('menuitem', {name: 'My Profile'})
		).toHaveAttribute('href', '/my-profile');
		expect(
			screen.queryByRole('button', {name: 'switch-to-dark-mode'})
		).not.toBeInTheDocument();
	});

	it('focuses the first element of its menu once the items load after a keyboard open', async () => {
		let releaseItems: () => void = () => {};

		fetchMock.mockResponseOnce(
			() =>
				new Promise((resolve) => {
					releaseItems = () => resolve(ITEMS);
				})
		);

		render(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				showColorSchemeButton
			/>
		);

		await userEvent.tab();
		await userEvent.keyboard('{Enter}');

		act(() => releaseItems());

		const colorSchemeButton = await screen.findByRole('button', {
			name: 'switch-to-dark-mode',
		});

		await waitFor(() => expect(colorSchemeButton).toHaveFocus());

		expect(
			document.getElementById(
				screen
					.getByRole('button', {name: /x-user-profile/})
					.getAttribute('aria-controls') as string
			)
		).toContainElement(colorSchemeButton);
	});

	it('links the notifications badge to the notifications page only with unread notifications', () => {
		const {rerender} = render(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				notificationsCount={3}
				notificationsURL="/notifications"
			/>
		);

		expect(
			screen.getByRole('link', {name: '3 new-notification'})
		).toHaveAttribute('href', '/notifications');

		rerender(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				notificationsCount={0}
				notificationsURL="/notifications"
			/>
		);

		expect(screen.queryByRole('link')).not.toBeInTheDocument();
	});

	it('has no accessibility violations', async () => {
		const {container} = render(
			<UnifiedSidebarPersonalMenu
				{...DEFAULT_PROPS}
				isImpersonated
				notificationsCount={2}
				notificationsURL="/notifications"
			/>
		);

		await checkAccessibility({bestPractices: true, context: container});
	});
});
