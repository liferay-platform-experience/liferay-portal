/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {useLayoutEffect, useState} from 'react';

import type {CollectionState} from '../collection/types';

type Item = Record<string, any> | string;

function getActivePath<T extends Item>(
	items: Array<T>,
	isActive: (item: T) => boolean
): Array<T> | null {
	for (const item of items) {
		if (isActive(item)) {
			return [item];
		}

		if (typeof item !== 'string' && Array.isArray(item['items'])) {
			const path = getActivePath(item['items'] as Array<T>, isActive);

			if (path) {
				return [item, ...path];
			}
		}
	}

	return null;
}

function getActiveTabStopKey<T extends Item>({
	active,
	expandedKeys,
	hasDepthActive,
	items,
}: {
	active?: React.Key;
	expandedKeys: Set<React.Key>;
	hasDepthActive: boolean;
	items?: Array<T>;
}) {
	if (!items) {
		return active;
	}

	let isActive = null;

	if (active !== undefined) {
		isActive = (item: T) => isSameKey(getItemKey(item), active);
	}
	else if (hasDepthActive) {
		isActive = (item: T) => typeof item !== 'string' && !!item['active'];
	}

	const activePath = isActive ? getActivePath(items, isActive) : null;

	if (!activePath) {
		return undefined;
	}

	const collapsedAncestor = activePath
		.slice(0, -1)
		.find((item) => !isExpanded(item, expandedKeys));

	return getItemKey(collapsedAncestor ?? activePath[activePath.length - 1]!);
}

function getFirstRegisteredKey<T extends Item>(
	items: Array<T>,
	hasItem: (key: React.Key) => boolean
) {
	for (const item of items) {
		const key = resolveKey(hasItem, getItemKey(item));

		if (key !== undefined) {
			return key;
		}
	}

	return undefined;
}

function getItemKey<T extends Item>(item: T) {
	if (typeof item === 'string') {
		return item;
	}

	return (item['_key'] ?? item['id']) as React.Key | undefined;
}

function isExpanded<T extends Item>(item: T, expandedKeys: Set<React.Key>) {
	if (
		typeof item !== 'string' &&
		typeof item['initialExpanded'] === 'boolean'
	) {
		return item['initialExpanded'];
	}

	return (
		resolveKey((key) => expandedKeys.has(key), getItemKey(item)) !==
		undefined
	);
}

function isSameKey(key: React.Key | undefined, otherKey: React.Key) {
	return key !== undefined && String(key) === String(otherKey);
}

/**
 * Returns the key as it is stored, which may be its string form, or undefined
 * when it is not stored at all.
 */
function resolveKey(has: (key: React.Key) => boolean, key?: React.Key) {
	if (key === undefined) {
		return undefined;
	}

	if (has(key)) {
		return key;
	}

	return has(String(key)) ? String(key) : undefined;
}

export function useTabStopKey<T extends Item>({
	active,
	collection,
	expandedKeys,
	hasDepthActive,
	items,
}: {
	active?: React.Key;
	collection: CollectionState;
	expandedKeys: Set<React.Key>;
	hasDepthActive: boolean;
	items?: Array<T>;
}) {
	const activeTabStopKey = getActiveTabStopKey({
		active,
		expandedKeys,
		hasDepthActive,
		items,
	});

	const firstKey =
		(items && getFirstRegisteredKey(items, collection.hasItem)) ??
		collection.getFirstItem().key;

	const [tabStopKey, setTabStopKey] = useState<React.Key | undefined>(
		activeTabStopKey ?? firstKey
	);

	// A nested item is registered only when its collection renders, after this
	// hook runs, so the active key is checked again after every render.

	useLayoutEffect(() => {
		setTabStopKey(
			resolveKey(collection.hasItem, activeTabStopKey) ?? firstKey
		);
	});

	return tabStopKey;
}
