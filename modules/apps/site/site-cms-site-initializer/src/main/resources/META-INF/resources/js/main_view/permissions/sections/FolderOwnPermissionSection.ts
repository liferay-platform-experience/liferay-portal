/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {sub} from 'frontend-js-web';

import CMSDefaultPermissionService from '../../../common/services/CMSDefaultPermissionService';
import {DEPOT_CLASS_NAME} from '../../../common/utils/constants';
import {
	Action,
	ActionsMap,
	DefaultAssetTypes,
	RoleSelectedActions,
} from '../../default_permission/DefaultPermissionTypes';
import {
	DefaultPermissionsParent,
	OWN_PERMISSIONS,
	PermissionsSection,
	PermissionsSource,
} from '../PermissionsPageConfig';
import getOwnPermissionsSource from '../getOwnPermissionsSource';

function getOrigin({className, name}: DefaultPermissionsParent) {
	const origin = sub(
		className === DEPOT_CLASS_NAME
			? Liferay.Language.get(
					'this-folder-got-its-permissions-from-the-space-x-when-it-was-created-moved-or-last-applied'
				)
			: Liferay.Language.get(
					'this-folder-got-its-permissions-from-the-folder-x-when-it-was-created-moved-or-last-applied'
				),
		name
	);

	return `${origin} ${Liferay.Language.get('changes-to-the-parent-do-not-affect-it')}`;
}

export default class FolderOwnPermissionSection implements PermissionsSection {
	readonly actions: Action[];
	readonly description = Liferay.Language.get(
		'these-permissions-are-only-applied-to-this-folder'
	);
	readonly key = OWN_PERMISSIONS;
	readonly label = Liferay.Language.get('this-folder');
	readonly origin?: string;
	readonly source: PermissionsSource;

	private readonly defaultPermissionsParent?: DefaultPermissionsParent;

	constructor({
		actions,
		defaultPermissionsParent,
		objectEntryFolderId,
	}: {
		actions: ActionsMap;
		defaultPermissionsParent?: DefaultPermissionsParent;
		objectEntryFolderId: number;
	}) {
		this.actions = actions[DefaultAssetTypes.OBJECT_ENTRY_FOLDERS] || [];
		this.defaultPermissionsParent = defaultPermissionsParent;
		this.source = getOwnPermissionsSource({
			errorMessage: Liferay.Language.get(
				'the-folder-permissions-could-not-be-saved'
			),
			permissionsURL: `/o/headless-object/v1.0/object-entry-folders/${objectEntryFolderId}/permissions`,
		});

		if (defaultPermissionsParent) {
			this.origin = getOrigin(defaultPermissionsParent);
		}
	}

	async loadParentDefaultPermissions(): Promise<RoleSelectedActions> {
		if (!this.defaultPermissionsParent) {
			return {};
		}

		const {classExternalReferenceCode, className} =
			this.defaultPermissionsParent;

		const {defaultPermissions} =
			await CMSDefaultPermissionService.getObjectEntry({
				classExternalReferenceCode,
				className,
			});

		return (
			JSON.parse(defaultPermissions)[
				DefaultAssetTypes.OBJECT_ENTRY_FOLDERS
			] || {}
		);
	}
}
