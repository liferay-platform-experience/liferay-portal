/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {EConfigInURLBehavior} from '@liferay/frontend-data-set-web';
import {render} from '@liferay/frontend-js-react-web';
import React, {useCallback, useEffect, useId, useMemo, useState} from 'react';

import {buildSpacesApiURL} from '../utils/searchApiURL';
import DetachedCMSFilesItemSelectorModal from './DetachedCMSFilesItemSelectorModal';
import {IItemSelectorModalProps} from './ItemSelectorModal';
import ItemSelectorViewFrame, {
	ItemSelectorViewSelection,
} from './ItemSelectorViewFrame';
import SourceSidebar from './SourceSidebar';
import {
	CMSContent,
	CMSContentItemSelectorView,
	CMSContentSpace,
	EEntityFieldType,
	Source,
	TFilterConfig,
} from './types';

const CONTENT_STRUCTURES_OBJECT_FOLDER_EXTERNAL_REFERENCE_CODE =
	'L_CMS_CONTENT_STRUCTURES';

const STATUS_APPROVED = 0;

type SpaceKey = `space-${number}`;

type ViewKey = `view-${number}`;

type SourceKey = SpaceKey | ViewKey;

function getSpaceKey(space: CMSContentSpace): SpaceKey {
	return `space-${space.groupId}`;
}

function getViewKey(index: number): ViewKey {
	return `view-${index}`;
}

type CMSContentSelectorModalProps = {

	/**
	 * Name of the event the item selector views fire when an item is selected.
	 */
	itemSelectedEventName?: string;

	/**
	 * Views of the legacy item selector, each rendered as is when picked, so
	 * every item type keeps its own navigation, filters and returned value.
	 */
	itemSelectorViews?: CMSContentItemSelectorView[];
	onItemSelectorViewSelect?: (selection: ItemSelectorViewSelection) => void;
	onSelect: (content: CMSContent) => void;
	selectedContent?: {id: number; title: string};

	/**
	 * Currently mapped item. The selector opens on the source that holds it,
	 * and passes it to the item selector views the way the legacy selector
	 * passes it.
	 */
	selectedItem?: {
		className?: string;
		externalReferenceCode?: string;
		id?: string;
		label?: string;
		scopeExternalReferenceCode?: string;
	};
	spaces: CMSContentSpace[];
};

export function getCMSContentFilters(): TFilterConfig[] {
	return [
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
}

/**
 * Returns the source the selector opens on: the view of the mapped item's type,
 * the space that holds the mapped item, or the first source.
 */
export function getInitialSourceKey(
	spaces: CMSContentSpace[],
	itemSelectorViews: CMSContentItemSelectorView[],
	selectedItem?: CMSContentSelectorModalProps['selectedItem']
): SourceKey | undefined {
	const viewIndex = itemSelectorViews.findIndex(
		({key}) => selectedItem?.className && key === selectedItem.className
	);

	if (viewIndex !== -1) {
		return getViewKey(viewIndex);
	}

	const space =
		spaces.find(
			({externalReferenceCode}) =>
				selectedItem?.scopeExternalReferenceCode &&
				externalReferenceCode ===
					selectedItem.scopeExternalReferenceCode
		) ?? spaces[0];

	if (space) {
		return getSpaceKey(space);
	}

	return itemSelectorViews.length ? getViewKey(0) : undefined;
}

export function getCMSContentSources(
	spaces: CMSContentSpace[]
): Source<SpaceKey>[] {
	return spaces.map((space) => ({
		icon: 'box-container',
		key: getSpaceKey(space),
		label: space.name,
	}));
}

export function getItemSelectorViewSources(
	itemSelectorViews: CMSContentItemSelectorView[]
): Source<ViewKey>[] {
	return itemSelectorViews.map((itemSelectorView, index) => ({
		icon: 'catalog',
		key: getViewKey(index),
		label: itemSelectorView.label,
	}));
}

/**
 * Returns the title of an item selected in an item selector view, which comes
 * either in the JSON value or as a data attribute.
 */
export function getItemSelectorViewSelectionTitle(
	selection: ItemSelectorViewSelection
): string {
	if (typeof selection.value === 'string') {
		try {
			return JSON.parse(selection.value).title ?? '';
		}
		catch (error) {
			return '';
		}
	}

	if (selection.value?.title || selection.title) {
		return selection.value?.title ?? selection.title;
	}

	const [firstItem] = Object.values(selection);

	return firstItem?.title ?? '';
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
	itemSelectedEventName,
	itemSelectorViews = [],
	onItemSelectorViewSelect,
	onSelect,
	selectedContent,
	selectedItem,
	spaces,
}: CMSContentSelectorModalProps) {
	const spaceSources = useMemo(() => getCMSContentSources(spaces), [spaces]);

	const viewSources = useMemo(
		() =>
			itemSelectedEventName
				? getItemSelectorViewSources(itemSelectorViews)
				: [],
		[itemSelectedEventName, itemSelectorViews]
	);

	const [activeKey, setActiveKey] = useState<SourceKey | undefined>(() =>
		getInitialSourceKey(
			spaces,
			itemSelectedEventName ? itemSelectorViews : [],
			selectedItem
		)
	);
	const [viewSelection, setViewSelection] =
		useState<ItemSelectorViewSelection | null>(null);

	const fdsBaseId = useId();

	const fdsId = `CMSContentSelectorFDS_${fdsBaseId}_${activeKey}`;

	const activeSpace = useMemo(
		() => spaces.find((space) => getSpaceKey(space) === activeKey),
		[activeKey, spaces]
	);

	const activeView = useMemo(() => {
		const index = viewSources.findIndex(({key}) => key === activeKey);

		return index === -1 ? undefined : itemSelectorViews[index];
	}, [activeKey, itemSelectorViews, viewSources]);

	useEffect(() => {
		setViewSelection(null);
	}, [activeKey]);

	const buildApiURL = useCallback(
		(folderId: number | null) =>
			getCMSContentsApiURL(
				activeSpace ? [activeSpace] : spaces,
				folderId
			),
		[activeSpace, spaces]
	);

	const filters = useMemo(() => getCMSContentFilters(), []);

	const sidebar = activeKey ? (
		<SourceSidebar
			activeKey={activeKey}
			onActiveKeyChange={setActiveKey}
			sections={[
				{
					label: Liferay.Language.get('spaces'),
					sources: spaceSources as Source<SourceKey>[],
				},
				{
					label: Liferay.Language.get('content-types'),
					sources: viewSources as Source<SourceKey>[],
				},
			]}
		/>
	) : undefined;

	const handleItemsChange = useCallback(
		(items: CMSContent[]) => {
			if (activeView) {
				if (viewSelection) {
					onItemSelectorViewSelect?.(viewSelection);
				}

				return;
			}

			if (items.length) {
				onSelect(items[0]);
			}
		},
		[activeView, onItemSelectorViewSelect, onSelect, viewSelection]
	);

	return (
		<DetachedCMSFilesItemSelectorModal<CMSContent>
			activeKey={activeKey}
			allowEmptySelection={Boolean(activeView && viewSelection)}
			buildApiURL={buildApiURL}
			customBody={
				activeView && itemSelectedEventName ? (
					<ItemSelectorViewFrame
						itemSelectedEventName={itemSelectedEventName}
						onSelect={setViewSelection}
						selectedData={selectedItem}
						title={activeView.label}
						url={activeView.url}
					/>
				) : undefined
			}
			emptySelectionLabel={
				viewSelection
					? getItemSelectorViewSelectionTitle(viewSelection)
					: undefined
			}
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
			rootLabel={activeSpace?.name ?? Liferay.Language.get('contents')}
			showBreadcrumbs={!activeView}
			sidebar={sidebar}
		/>
	);
}

/**
 * Opens a selector that lists the contents of the given spaces folder by
 * folder, next to the views of the legacy item selector for every other item
 * type. Only approved contents are listed in the spaces.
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
