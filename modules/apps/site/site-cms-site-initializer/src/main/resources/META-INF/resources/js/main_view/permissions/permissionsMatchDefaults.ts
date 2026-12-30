/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import {
	Action,
	Role,
	RoleSelectedActions,
} from '../default_permission/DefaultPermissionTypes';

export default function permissionsMatchDefaults({
	actions,
	defaultPermissions,
	permissions,
	roles,
}: {
	actions: Action[];
	defaultPermissions: RoleSelectedActions;
	permissions: RoleSelectedActions;
	roles: Role[];
}) {
	return roles.every((role) => {
		const actionIds = permissions[role.key] || [];
		const defaultActionIds = defaultPermissions[role.key] || [];

		return actions.every(
			({key}) =>
				(role.actions || []).includes(key) ||
				actionIds.includes(key) === defaultActionIds.includes(key)
		);
	});
}
