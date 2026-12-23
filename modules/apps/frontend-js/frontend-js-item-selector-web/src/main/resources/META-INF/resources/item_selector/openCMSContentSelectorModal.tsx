/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {EConfigInURLBehavior} from '@liferay/frontend-data-set-web';
import {render} from '@liferay/frontend-js-react-web';
import React, {useCallback, useId, useMemo, useState} from 'react';

import {buildSpacesApiURL} from '../utils/searchApiURL';
import DetachedCMSFilesItemSelectorModal from './DetachedCMSFilesItemSelectorModal';
import {IItemSelectorModalProps} from './ItemSelectorModal';
import SourceSidebar from './SourceSidebar';
import {
	CMSContent,
	CMSContentAssetEntry,
	CMSContentAssetType,
	CMSContentSite,
	CMSContentSpace,
	EEntityFieldType,
	Source,
	TFilterConfig,
} from './types';

const ASSET_ENTRIES_API_URL = '/o/headless-delivery/v1.0/asset-entries';

const CONTENT_STRUCTURES_OBJECT_FOLDER_EXTERNAL_REFERENCE_CODE =
	'L_CMS_CONTENT_STRUCTURES';

const STATUS_APPROVED = 0;

type SiteKey = `site-${number}`;

type SpaceKey = `space-${number}`;

type SourceKey = SiteKey | SpaceKey;

function getSiteKey(site: CMSContentSite): SiteKey {
	return `site-${site.groupId}`;
}

function getSpaceKey(space: CMSContentSpace): SpaceKey {
	return `space-${space.groupId}`;
}

type CMSContentSelectorModalProps = {

	/**
	 * Types of the site content listed by the site sources, as asset entry
	 * class name IDs.
	 */
	assetTypes?: CMSContentAssetType[];
	onSelect: (item: CMSContent | CMSContentAssetEntry) => void;
	selectedContent?: {id: number; title: string};

	/**
	 * Sites and asset libraries whose content is listed as a flat list, next
	 * to the spaces.
	 */
	sites?: CMSContentSite[];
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

export function getAssetEntryFilters(
	assetTypes: CMSContentAssetType[]
): TFilterConfig[] {
	if (assetTypes.length < 2) {
		return [];
	}

	return [
		{
			entityFieldType: EEntityFieldType.INTEGER,
			id: 'classNameId',
			items: assetTypes.map((assetType) => ({
				label: assetType.label,
				value: assetType.classNameId,
			})),
			label: Liferay.Language.get('type'),
			multiple: true,
			type: 'selection',
		},
	];
}

export function getAssetEntriesApiURL(
	groupId: number,
	assetTypes: CMSContentAssetType[]
): string {
	const url = new URL(ASSET_ENTRIES_API_URL, location.origin);

	url.searchParams.set('groupIds', String(groupId));

	const filters = ["status eq 'approved'"];

	if (assetTypes.length) {
		filters.unshift(
			`classNameId in (${assetTypes.map(({classNameId}) => classNameId).join(',')})`
		);
	}

	url.searchParams.set('filter', filters.join(' and '));

	return url.toString();
}

export function getCMSContentSources(
	spaces: CMSContentSpace[],
	sites: CMSContentSite[] = []
): Source<SourceKey>[] {
	return [
		...spaces.map((space) => ({
			icon: 'box-container',
			key: getSpaceKey(space) as SourceKey,
			label: space.name,
		})),
		...sites.map((site) => ({
			icon: site.kind === 'assetLibrary' ? 'organizations' : 'sites',
			key: getSiteKey(site) as SourceKey,
			label: site.name,
		})),
	];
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

const ASSET_ENTRY_VIEWS: IItemSelectorModalProps<CMSContentAssetEntry>['fdsProps']['views'] =
	[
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
					},
					{
						fieldName: 'assetType',
						label: Liferay.Language.get('type'),
					},
					{
						contentRenderer: 'dateTime',
						fieldName: 'dateModified',
						label: Liferay.Language.get('modified-date'),
					},
				],
			},
			thumbnail: 'table',
		},
	];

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
	assetTypes = [],
	onSelect,
	selectedContent,
	sites = [],
	spaces,
}: CMSContentSelectorModalProps) {
	const sources = useMemo(
		() => getCMSContentSources(spaces, sites),
		[sites, spaces]
	);

	const [activeKey, setActiveKey] = useState<SourceKey | undefined>(
		() => sources[0]?.key
	);

	const fdsBaseId = useId();

	const fdsId = `CMSContentSelectorFDS_${fdsBaseId}_${activeKey}`;

	const activeSite = useMemo(
		() => sites.find((site) => getSiteKey(site) === activeKey),
		[activeKey, sites]
	);

	const activeSpace = useMemo(
		() => spaces.find((space) => getSpaceKey(space) === activeKey),
		[activeKey, spaces]
	);

	const buildApiURL = useCallback(
		(folderId: number | null) =>
			activeSite
				? getAssetEntriesApiURL(activeSite.groupId, assetTypes)
				: getCMSContentsApiURL(
						activeSpace ? [activeSpace] : spaces,
						folderId
					),
		[activeSite, activeSpace, assetTypes, spaces]
	);

	const filters = useMemo(
		() =>
			activeSite
				? getAssetEntryFilters(assetTypes)
				: getCMSContentFilters(),
		[activeSite, assetTypes]
	);

	const sidebar = activeKey ? (
		<SourceSidebar
			activeKey={activeKey}
			onActiveKeyChange={setActiveKey}
			sources={sources}
		/>
	) : undefined;

	const handleItemsChange = useCallback(
		(items: Array<CMSContent | CMSContentAssetEntry>) => {
			if (!items.length) {
				return;
			}

			if (activeSite) {
				onSelect({
					...(items[0] as CMSContentAssetEntry),
					groupId: activeSite.groupId,
				});
			}
			else {
				onSelect(items[0]);
			}
		},
		[activeSite, onSelect]
	);

	return (
		<DetachedCMSFilesItemSelectorModal<CMSContent | CMSContentAssetEntry>
			activeKey={activeKey}
			buildApiURL={buildApiURL}
			fdsProps={{
				configInURLBehavior: EConfigInURLBehavior.OFF,
				filters,
				id: fdsId,
				pagination: {
					deltas: [{label: 20}, {label: 40}, {label: 60}],
					initialDelta: 20,
				},
				views: activeSite ? ASSET_ENTRY_VIEWS : VIEWS,
			}}
			itemTypeLabel={Liferay.Language.get('content')}
			items={
				selectedContent && !activeSite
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
			locator={
				activeSite
					? {
							id: 'assetEntryId',
							label: 'title',
							value: 'assetEntryId',
						}
					: {
							id: 'embedded.id',
							label: 'title',
							value: 'embedded.id',
						}
			}
			multiSelect={false}
			onItemsChange={handleItemsChange}
			rootLabel={
				activeSite?.name ??
				activeSpace?.name ??
				Liferay.Language.get('contents')
			}
			sidebar={sidebar}
		/>
	);
}

/**
 * Opens a selector that lists, one source at a time, the contents of the given
 * spaces folder by folder and the content of the given sites and asset
 * libraries as a flat list. Only approved content is listed.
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
