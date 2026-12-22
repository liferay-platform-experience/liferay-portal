/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {EConfigInURLBehavior} from '@liferay/frontend-data-set-web';
import {render} from '@liferay/frontend-js-react-web';
import React, {useCallback, useId, useMemo} from 'react';

import {buildSpacesApiURL} from '../utils/searchApiURL';
import DetachedCMSFilesItemSelectorModal from './DetachedCMSFilesItemSelectorModal';
import {IItemSelectorModalProps} from './ItemSelectorModal';
import {
	CMSContent,
	CMSContentSpace,
	EEntityFieldType,
	TFilterConfig,
} from './types';

const CONTENT_STRUCTURES_OBJECT_FOLDER_EXTERNAL_REFERENCE_CODE =
	'L_CMS_CONTENT_STRUCTURES';

const STATUS_APPROVED = 0;

type CMSContentSelectorModalProps = {
	onSelect: (content: CMSContent) => void;
	selectedContent?: {id: number; title: string};
	spaces: CMSContentSpace[];
};

export function getCMSContentFilters(
	spaces: CMSContentSpace[]
): TFilterConfig[] {
	const filters: TFilterConfig[] = [
		{
			apiURL: `/o/object-admin/v1.0/object-definitions?filter=objectFolderExternalReferenceCode eq '${CONTENT_STRUCTURES_OBJECT_FOLDER_EXTERNAL_REFERENCE_CODE}'`,
			entityFieldType: EEntityFieldType.STRING,
			id: 'objectDefinitionExternalReferenceCode',
			itemKey: 'externalReferenceCode',
			itemLabel: 'label.LANG',
			label: Liferay.Language.get('type'),
			multiple: true,
			type: 'selection',
		},
	];

	if (spaces.length > 1) {
		filters.unshift({
			entityFieldType: EEntityFieldType.COLLECTION_INTEGER,
			id: 'groupIds',
			items: spaces.map((space) => ({
				label: space.name,
				value: String(space.groupId),
			})),
			label: Liferay.Language.get('space'),
			multiple: true,
			type: 'selection',
		});
	}

	return filters;
}

export function getCMSContentsApiURL(
	spaces: CMSContentSpace[],
	folderId: number | null
): string {
	const groupIds = spaces.map((space) => space.groupId);

	return buildSpacesApiURL({
		cmsSection: 'contents',
		filters: [`(groupIds/any(g:g in (${groupIds.join(', ')})))`],
		folderId,
		statuses: [STATUS_APPROVED],
	});
}

const VIEWS: IItemSelectorModalProps<CMSContent>['fdsProps']['views'] = [
	{
		contentRenderer: 'table',
		label: Liferay.Language.get('table'),
		name: 'table',
		schema: {
			fields: [
				{
					contentRenderer: 'cmsFilesTitleCellRenderer',
					fieldName: 'title',
					label: Liferay.Language.get('title'),
					sortable: true,
				},
				{
					contentRenderer: 'dateTime',
					fieldName: 'dateModified',
					label: Liferay.Language.get('modified-date'),
					sortable: true,
				},
			],
		},
		thumbnail: 'table',
	},
	{
		contentRenderer: 'cards',
		label: Liferay.Language.get('cards'),
		name: 'cards',
		schema: {
			symbol: 'web-content',
			title: 'title',
		},
		thumbnail: 'cards2',
	},
];

function CMSContentSelectorModal({
	onSelect,
	selectedContent,
	spaces,
}: CMSContentSelectorModalProps) {
	const fdsId = `CMSContentSelectorFDS_${useId()}`;

	const buildApiURL = useCallback(
		(folderId: number | null) => getCMSContentsApiURL(spaces, folderId),
		[spaces]
	);

	const filters = useMemo(() => getCMSContentFilters(spaces), [spaces]);

	const handleItemsChange = useCallback(
		(items: CMSContent[]) => {
			if (items.length) {
				onSelect(items[0]);
			}
		},
		[onSelect]
	);

	return (
		<DetachedCMSFilesItemSelectorModal<CMSContent>
			buildApiURL={buildApiURL}
			fdsProps={{
				configInURLBehavior: EConfigInURLBehavior.OFF,
				filters,
				id: fdsId,
				pagination: {
					deltas: [{label: 20}, {label: 40}, {label: 60}],
					initialDelta: 20,
				},
				views: VIEWS,
			}}
			itemTypeLabel={Liferay.Language.get('content')}
			items={
				selectedContent
					? [
							{
								embedded: {
									externalReferenceCode: '',
									id: selectedContent.id,
								},
								entryClassName: '',
								title: selectedContent.title,
							},
						]
					: []
			}
			locator={{
				id: 'embedded.id',
				label: 'title',
				value: 'embedded.id',
			}}
			multiSelect={false}
			onItemsChange={handleItemsChange}
			rootLabel={Liferay.Language.get('contents')}
		/>
	);
}

/**
 * Opens a selector that browses the contents of the given spaces folder by
 * folder. Only approved contents are listed.
 */
export default function openCMSContentSelectorModal(
	props: CMSContentSelectorModalProps
) {
	return render(
		CMSContentSelectorModal,
		props,
		document.createElement('div')
	);
}
