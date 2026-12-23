/**
 * SPDX-FileCopyrightText: (c) 2000 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {openSelectionModal} from 'frontend-js-components-web';

import getInfoItem from './getInfoItem';

export function openItemSelector({
	callback,
	eventName,
	itemSelectorURL,
	destroyedCallback = null,
	modalProps = {},
	selectedItem,
	transformValueCallback,
}) {
	openSelectionModal({
		onClose: destroyedCallback,
		onSelect: (selection) => {
			callback(transformValueCallback(getInfoItem(selection)));
		},
		selectEventName: eventName,
		selectedData: selectedItem && [
			{
				externalReferenceCode: selectedItem.externalReferenceCode,
				id: selectedItem.classPK,
				label: selectedItem.title,
			},
		],
		title: Liferay.Language.get('select'),
		url: itemSelectorURL,
		...modalProps,
	});
}
