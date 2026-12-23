/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

/**
 * Returns the info item an item selector view returns for a selection, whether
 * it comes as a JSON value or as the selection itself.
 */
export default function getInfoItem(selection: Record<string, any>) {
	let infoItem: Record<string, any> = {
		...selection,
	};

	let value;

	if (selection.value) {
		if (typeof selection.value === 'string') {
			try {
				value = JSON.parse(selection.value);
			}
			catch (error) {}
		}
		else if (selection.value && typeof selection.value === 'object') {
			value = selection.value;
		}

		if (value) {
			delete infoItem.value;
			infoItem = {...infoItem, ...value};
		}
	}
	else if (typeof selection === 'object') {
		infoItem = Object.values(selection)[0];
	}

	return infoItem;
}
