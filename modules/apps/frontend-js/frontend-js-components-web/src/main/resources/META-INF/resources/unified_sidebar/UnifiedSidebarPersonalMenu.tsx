/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayBadge from '@clayui/badge';
import ClayButton from '@clayui/button';
import {Align, ClayDropDownWithItems} from '@clayui/drop-down';
import ClayIcon from '@clayui/icon';
import ClayLoadingIndicator from '@clayui/loading-indicator';
import ClaySticker from '@clayui/sticker';
import {fetch, loadModule, sub} from 'frontend-js-web';
import React, {useEffect, useRef, useState} from 'react';

import ColorSchemeButton from '../color_scheme_button/ColorSchemeButton';

import './UnifiedSidebarPersonalMenu.scss';

export interface UnifiedSidebarPersonalMenuProps {
	color: number;
	isImpersonated: boolean;
	itemsURL: string;
	notificationsCount: number;
	notificationsURL?: string;
	showColorSchemeButton: boolean;
	userName: string;
	userPortraitURL?: string;
}

type DropDownItems = React.ComponentProps<
	typeof ClayDropDownWithItems
>['items'];

interface PersonalMenuItem {
	items?: Array<PersonalMenuItem>;
	jsOnClickConfig?: unknown;
	label?: React.ReactNode;
	onClick?: () => void;
	onClickESModule?: string;
	type?: string;
}

const LOADING_ITEMS: Array<PersonalMenuItem> = [
	{
		label: (
			<div
				aria-label={Liferay.Language.get('loading')}
				className="d-flex justify-content-center"
				role="progressbar"
			>
				<ClayLoadingIndicator />
			</div>
		),
	},
];

function toMenuItems(items: Array<PersonalMenuItem>): Array<PersonalMenuItem> {
	return items.map(
		({items: childItems, jsOnClickConfig, onClickESModule, ...item}) => {
			const menuItem: PersonalMenuItem = {...item};

			if (childItems) {
				menuItem.items = toMenuItems(childItems);
			}

			if (onClickESModule) {
				menuItem.onClick = async () => {
					const onClick = await loadModule(onClickESModule);

					onClick(jsOnClickConfig);
				};
			}

			return menuItem;
		}
	);
}

function getHeaderAndMenuItems(items: Array<PersonalMenuItem>) {
	const [firstItem, ...otherItems] = items;

	if (firstItem?.type !== 'group') {
		return {menuItems: items};
	}

	const {label: headerLabel, ...firstGroup} = firstItem;

	return {headerLabel, menuItems: [firstGroup, ...otherItems]};
}

function UserAvatar({
	color,
	isImpersonated,
	portraitURL,
}: {
	color: number;
	isImpersonated: boolean;
	portraitURL?: string;
}) {
	return (
		<span className="unified-sidebar-personal-menu-avatar">
			<ClaySticker
				className={`sticker-user-icon user-icon-color-${color}`}
				shape="circle"
				size="sm"
			>
				{portraitURL ? (
					<ClaySticker.Image alt="" src={portraitURL} />
				) : (
					<ClayIcon symbol="user" />
				)}
			</ClaySticker>

			{isImpersonated && (
				<ClaySticker
					className="unified-sidebar-personal-menu-impersonation"
					outside
					position="bottom-right"
					shape="circle"
					size="sm"
				>
					<ClayIcon symbol="user" />
				</ClaySticker>
			)}
		</span>
	);
}

function NotificationsLink({count, url}: {count: number; url?: string}) {
	const label = `${count} ${Liferay.Language.get('new-notification')}`;

	return (
		<a aria-label={label} href={url} title={label}>
			<ClayBadge displayType="danger" label={count} />
		</a>
	);
}

export default function UnifiedSidebarPersonalMenu({
	color,
	isImpersonated,
	itemsURL,
	notificationsCount,
	notificationsURL,
	showColorSchemeButton,
	userName,
	userPortraitURL,
	visible,
}: UnifiedSidebarPersonalMenuProps & {visible: boolean}) {
	const [active, setActive] = useState(false);
	const [items, setItems] = useState(LOADING_ITEMS);
	const itemsRequestRef = useRef<Promise<void>>();
	const openedByKeyboardRef = useRef(false);
	const openedByPointerRef = useRef(false);
	const triggerRef = useRef<HTMLButtonElement | null>(null);

	const loadItems = () => {
		itemsRequestRef.current ??= fetch(itemsURL)
			.then((response: Response) => response.json())
			.then((responseItems: Array<PersonalMenuItem>) =>
				setItems(toMenuItems(responseItems))
			);
	};

	useEffect(
		function closeMenuWhenHidden() {
			setActive((wasActive) => wasActive && visible);
		},
		[visible]
	);

	useEffect(
		function focusFirstItemAfterKeyboardOpen() {
			const menuId = triggerRef.current?.getAttribute('aria-controls');

			if (menuId && openedByKeyboardRef.current) {
				document
					.getElementById(menuId)
					?.querySelector<HTMLElement>('button, [role=menuitem]')
					?.focus();
			}
		},
		[items]
	);

	const {headerLabel, menuItems} = getHeaderAndMenuItems(items);

	return (
		<div className="unified-sidebar-personal-menu">
			<ClayDropDownWithItems
				active={active}
				alignmentPosition={Align.TopLeft}
				className="unified-sidebar-personal-menu-dropdown"
				headerContent={
					headerLabel ? (
						<div
							className="align-items-center d-flex dropdown-subheader justify-content-between p-0"
							onFocus={() => {
								if (openedByPointerRef.current) {
									openedByPointerRef.current = false;

									triggerRef.current?.focus();
								}
							}}
						>
							{headerLabel}

							{showColorSchemeButton && (
								<ColorSchemeButton className="c-ml-2 c-mr-n1" />
							)}
						</div>
					) : undefined
				}
				items={menuItems as DropDownItems}
				menuElementAttrs={{
					className: 'unified-sidebar-personal-menu-dropdown-menu',
				}}
				onActiveChange={(nextActive: boolean) => {
					openedByPointerRef.current =
						nextActive && !openedByKeyboardRef.current;

					setActive(nextActive);
				}}
				trigger={
					<ClayButton
						aria-label={sub(
							Liferay.Language.get('x-user-profile'),
							userName
						)}
						borderless
						className="unified-sidebar-personal-menu-trigger"
						displayType="secondary"
						onFocus={loadItems}
						onKeyDown={() => {
							openedByKeyboardRef.current = true;
						}}
						onMouseOver={loadItems}
						onPointerDown={() => {
							openedByKeyboardRef.current = false;
						}}
						ref={(node: HTMLButtonElement | null) => {
							triggerRef.current = node;
						}}
						title={Liferay.Language.get('user-profile-menu')}
					>
						<UserAvatar
							color={color}
							isImpersonated={isImpersonated}
							portraitURL={userPortraitURL}
						/>

						<span className="text-truncate">{userName}</span>

						<ClayIcon symbol="caret-bottom" />
					</ClayButton>
				}
			/>

			{notificationsCount > 0 && (
				<NotificationsLink
					count={notificationsCount}
					url={notificationsURL}
				/>
			)}
		</div>
	);
}
