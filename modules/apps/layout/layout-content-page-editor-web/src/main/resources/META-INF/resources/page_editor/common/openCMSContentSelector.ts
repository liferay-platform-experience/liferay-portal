/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {config} from '../app/config/index';
import getInfoItem from './getInfoItem';

const INFO_ITEM_ITEM_SELECTOR_RETURN_TYPE =
	'com.liferay.item.selector.criteria.InfoItemItemSelectorReturnType';

type CMSContent = {
	embedded: {
		externalReferenceCode: string;
		id: number;
		scopeId?: number;
	};
	entryClassName: string;
	title: string;
};

type InfoItemValue = {
	className: string;
	classNameId: string;
	classPK: string;
	externalReferenceCode: string;
	returnType: string;
	scopeExternalReferenceCode?: string;
	title: string;
};

type SelectedItem = {
	className?: string;
	classPK?: string;
	externalReferenceCode?: string;
	scopeExternalReferenceCode?: string;
	title?: string;
};

export function isCMSContentSelectorEnabled() {
	return Boolean(config.cmsContentItemSelector);
}

export function toInfoItemValue(
	content: CMSContent,
	cmsContentItemSelector: NonNullable<typeof config.cmsContentItemSelector>
): InfoItemValue | null {
	const classNameId =
		cmsContentItemSelector.classNameIds[content.entryClassName];

	if (!classNameId) {
		return null;
	}

	const space = cmsContentItemSelector.spaces.find(
		({groupId}) => groupId === content.embedded.scopeId
	);

	return {
		className: content.entryClassName,
		classNameId,
		classPK: String(content.embedded.id),
		externalReferenceCode: content.embedded.externalReferenceCode,
		returnType: INFO_ITEM_ITEM_SELECTOR_RETURN_TYPE,
		scopeExternalReferenceCode: space?.externalReferenceCode,
		title: content.title,
	};
}

export function openCMSContentSelector<T>({
	callback,
	selectedItem,
	transformValueCallback,
}: {
	callback: (item: T) => void;
	selectedItem?: SelectedItem;
	transformValueCallback: (value: InfoItemValue) => T;
}) {
	const cmsContentItemSelector = config.cmsContentItemSelector;

	if (!cmsContentItemSelector) {
		return;
	}

	const isSelectedCMSContent = Boolean(
		selectedItem?.className &&
			selectedItem.classPK &&
			cmsContentItemSelector.classNameIds[selectedItem.className]
	);

	return import('@liferay/frontend-js-item-selector-web').then(
		({openCMSContentSelectorModal}) =>
			openCMSContentSelectorModal({
				itemSelectedEventName:
					cmsContentItemSelector.itemSelectedEventName,
				itemSelectorViews: cmsContentItemSelector.itemSelectorViews,
				onItemSelectorViewSelect: (selection: Record<string, any>) => {
					callback(
						transformValueCallback(
							getInfoItem(selection) as InfoItemValue
						)
					);
				},
				onSelect: (content: CMSContent) => {
					const value = toInfoItemValue(
						content,
						cmsContentItemSelector
					);

					if (value) {
						callback(transformValueCallback(value));
					}
				},
				selectedContent: isSelectedCMSContent
					? {
							id: Number(selectedItem!.classPK),
							title: selectedItem!.title ?? '',
						}
					: undefined,
				selectedItem: selectedItem && {
					className: selectedItem.className,
					externalReferenceCode: selectedItem.externalReferenceCode,
					id: selectedItem.classPK,
					label: selectedItem.title,
					scopeExternalReferenceCode:
						selectedItem.scopeExternalReferenceCode,
				},
				spaces: cmsContentItemSelector.spaces,
			})
	);
}
