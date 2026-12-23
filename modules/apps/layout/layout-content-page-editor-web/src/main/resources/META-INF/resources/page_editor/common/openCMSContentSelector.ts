/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {fetch} from 'frontend-js-web';

import {config} from '../app/config/index';

const INFO_ITEM_ITEM_SELECTOR_RETURN_TYPE =
	'com.liferay.item.selector.criteria.InfoItemItemSelectorReturnType';

/**
 * Headless endpoints that return the external reference code of a legacy asset
 * from the same primary key the legacy item selector returns as classPK
 * (JournalArticle resourcePrimKey, BlogsEntry entryId, FileEntry fileEntryId).
 */
const EXTERNAL_REFERENCE_CODE_API_URLS: Record<string, string> = {
	'com.liferay.blogs.model.BlogsEntry':
		'/o/headless-delivery/v1.0/blog-postings/',
	'com.liferay.journal.model.JournalArticle':
		'/o/headless-delivery/v1.0/structured-contents/',
	'com.liferay.portal.kernel.repository.model.FileEntry':
		'/o/headless-delivery/v1.0/documents/',
};

type AssetEntry = {
	assetEntryId: number;
	classNameId: number;
	classPK: number;
	groupId: number;
	title: string;
};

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

async function fetchExternalReferenceCode(
	className: string,
	classPK: number
): Promise<string> {
	const apiURL = EXTERNAL_REFERENCE_CODE_API_URLS[className];

	if (!apiURL) {
		return '';
	}

	try {
		const response = await fetch(
			`${apiURL}${classPK}?fields=externalReferenceCode`
		);

		if (!response.ok) {
			return '';
		}

		const {externalReferenceCode} = await response.json();

		return externalReferenceCode ?? '';
	}
	catch (error) {
		return '';
	}
}

/**
 * Builds the value the legacy info item selector returns for a site asset, so
 * mapping, preview and rendering work the same whichever selector was used.
 * The asset entry class (DLFileEntry) can differ from the info item class
 * (FileEntry), so the class comes from the configured asset types.
 */
export async function assetEntryToInfoItemValue(
	assetEntry: AssetEntry,
	cmsContentItemSelector: NonNullable<typeof config.cmsContentItemSelector>
): Promise<InfoItemValue | null> {
	const assetType = cmsContentItemSelector.assetTypes?.find(
		({assetClassNameId}) =>
			assetClassNameId === String(assetEntry.classNameId)
	);

	if (!assetType) {
		return null;
	}

	const site = cmsContentItemSelector.sites?.find(
		({groupId}) => groupId === assetEntry.groupId
	);

	return {
		className: assetType.className,
		classNameId: assetType.classNameId,
		classPK: String(assetEntry.classPK),
		externalReferenceCode: await fetchExternalReferenceCode(
			assetType.className,
			assetEntry.classPK
		),
		returnType: INFO_ITEM_ITEM_SELECTOR_RETURN_TYPE,
		scopeExternalReferenceCode:
			site && !site.current ? site.externalReferenceCode : undefined,
		title: assetEntry.title,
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
				assetTypes: (cmsContentItemSelector.assetTypes ?? []).map(
					({assetClassNameId, label}) => ({
						classNameId: assetClassNameId,
						label,
					})
				),
				onSelect: async (item: AssetEntry | CMSContent) => {
					const value =
						'assetEntryId' in item
							? await assetEntryToInfoItemValue(
									item,
									cmsContentItemSelector
								)
							: toInfoItemValue(item, cmsContentItemSelector);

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
				sites: cmsContentItemSelector.sites ?? [],
				spaces: cmsContentItemSelector.spaces,
			})
	);
}
