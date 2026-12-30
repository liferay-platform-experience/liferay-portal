/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayAlert from '@clayui/alert';
import ClayButton from '@clayui/button';
import ClayLayout from '@clayui/layout';
import {ClayVerticalNav} from '@clayui/nav';
import {openToast} from 'frontend-js-components-web';
import {escapeHTML, navigate} from 'frontend-js-web';
import React, {useEffect, useMemo, useRef, useState} from 'react';

import Toolbar from '../../common/components/Toolbar';
import {
	ActionsMap,
	Role,
	RoleSelectedActions,
} from '../default_permission/DefaultPermissionTypes';
import PermissionsMatrix from './PermissionsMatrix';
import {
	DefaultPermissionsParent,
	DefaultSection,
	OWN_PERMISSIONS,
	PermissionsSection,
	PermissionsSource,
} from './PermissionsPageConfig';
import getPermissionChanges from './getPermissionChanges';
import getPermissionsPageConfig from './getPermissionsPageConfig';
import permissionsMatchDefaults from './permissionsMatchDefaults';
import savePermissionsSource from './savePermissionsSource';

import './Permissions.scss';

interface PermissionsProps {
	actions: ActionsMap;
	backURL: string;
	classExternalReferenceCode: string;
	className: string;
	classPK: number;
	defaultPermissionsParent?: DefaultPermissionsParent;
	defaultSections: DefaultSection[];
	roles: Role[];
}

export default function Permissions({
	actions,
	backURL,
	classExternalReferenceCode,
	className,
	classPK,
	defaultPermissionsParent,
	defaultSections,
	roles,
}: PermissionsProps) {
	const [activeSectionKey, setActiveSectionKey] = useState(OWN_PERMISSIONS);
	const [failedSectionKeys, setFailedSectionKeys] = useState<string[]>([]);
	const [saving, setSaving] = useState(false);

	const [draftPermissions, setDraftPermissions] = useState<
		Record<string, RoleSelectedActions>
	>({});
	const [parentDefaultPermissions, setParentDefaultPermissions] = useState<
		Record<string, RoleSelectedActions>
	>({});
	const [persistedPermissions, setPersistedPermissions] = useState<
		Record<string, RoleSelectedActions>
	>({});

	const requestedSectionKeysRef = useRef<Set<string>>(new Set());

	const {sections} = useMemo(() => {
		return getPermissionsPageConfig({
			actions,
			classExternalReferenceCode,
			className,
			classPK,
			defaultPermissionsParent,
			defaultSections,
		});
	}, [
		actions,
		classExternalReferenceCode,
		className,
		classPK,
		defaultPermissionsParent,
		defaultSections,
	]);

	const activeSection =
		sections.find((section) => section.key === activeSectionKey) ||
		sections[0];

	const activeDraftPermissions = draftPermissions[activeSection.key];
	const activeParentDefaultPermissions =
		parentDefaultPermissions[activeSection.key];

	const descriptions =
		activeDraftPermissions &&
		activeParentDefaultPermissions &&
		activeSection.origin
			? [
					permissionsMatchDefaults({
						actions: activeSection.actions,
						defaultPermissions: activeParentDefaultPermissions,
						permissions: activeDraftPermissions,
						roles,
					})
						? Liferay.Language.get(
								'these-permissions-are-only-applied-to-this-folder-and-match-the-defaults'
							)
						: Liferay.Language.get(
								'these-permissions-are-only-applied-to-this-folder-and-differ-from-the-defaults'
							),
					activeSection.origin,
				]
			: [activeSection.description];

	const changedSections = sections.filter(({key}) => {
		return (
			draftPermissions[key] &&
			getPermissionChanges(
				persistedPermissions[key],
				draftPermissions[key]
			).length
		);
	});

	useEffect(() => {
		const {key, source} = activeSection;

		if (!source || requestedSectionKeysRef.current.has(key)) {
			return;
		}

		requestedSectionKeysRef.current.add(key);

		setFailedSectionKeys((previousFailedSectionKeys) => {
			return previousFailedSectionKeys.filter(
				(failedSectionKey) => failedSectionKey !== key
			);
		});

		if (
			activeSection.origin &&
			activeSection.loadParentDefaultPermissions
		) {
			activeSection
				.loadParentDefaultPermissions()
				.then((sectionParentDefaultPermissions) => {
					setParentDefaultPermissions(
						(previousParentDefaultPermissions) => ({
							...previousParentDefaultPermissions,
							[key]: sectionParentDefaultPermissions,
						})
					);
				})
				.catch((error) => {
					console.error(error);
				});
		}

		source
			.load()
			.then((sourcePermissions) => {
				const sectionPermissions = sourcePermissions[key] || {};

				setPersistedPermissions((previousPersistedPermissions) => ({
					...previousPersistedPermissions,
					[key]: sectionPermissions,
				}));
				setDraftPermissions((previousDraftPermissions) => ({
					...previousDraftPermissions,
					[key]: sectionPermissions,
				}));
			})
			.catch((error: Error) => {
				requestedSectionKeysRef.current.delete(key);

				openToast({message: escapeHTML(error.message), type: 'danger'});

				setFailedSectionKeys((previousFailedSectionKeys) => [
					...previousFailedSectionKeys,
					key,
				]);
			});
	}, [activeSection]);

	const save = async () => {
		setSaving(true);

		try {
			const sourceSections = new Map<
				PermissionsSource,
				PermissionsSection[]
			>();

			for (const section of changedSections) {
				const {source} = section;

				if (source) {
					sourceSections.set(source, [
						...(sourceSections.get(source) || []),
						section,
					]);
				}
			}

			const failedSources: PermissionsSource[] = [];

			await Promise.all(
				Array.from(sourceSections, async ([source, sections]) => {
					const savedPermissions = await savePermissionsSource({
						draftPermissions,
						sections,
						source,
					});

					if (!savedPermissions) {
						failedSources.push(source);

						return;
					}

					setPersistedPermissions((previousPersistedPermissions) => ({
						...previousPersistedPermissions,
						...savedPermissions,
					}));
				})
			);

			if (failedSources.length) {
				for (const {errorMessage} of failedSources) {
					openToast({message: errorMessage, type: 'danger'});
				}
			}
			else {
				openToast({
					message: Liferay.Language.get(
						'permissions-were-saved.-new-items-created-inside-will-use-the-updated-defaults'
					),
					type: 'success',
				});
			}
		}
		finally {
			setSaving(false);
		}
	};

	return (
		<>
			<Toolbar
				backURL={backURL}
				title={Liferay.Language.get('permissions')}
			>
				<Toolbar.Item>
					<ClayButton
						borderless
						displayType="secondary"
						onClick={() => navigate(backURL)}
						size="sm"
					>
						{Liferay.Language.get('cancel')}
					</ClayButton>
				</Toolbar.Item>

				<Toolbar.Item>
					<ClayButton
						disabled={!changedSections.length || saving}
						displayType="primary"
						onClick={save}
						size="sm"
					>
						{Liferay.Language.get('save')}
					</ClayButton>
				</Toolbar.Item>
			</Toolbar>

			<ClayLayout.ContentRow className="cms-permissions-body">
				{sections.length > 1 && (
					<ClayLayout.ContentCol>
						<ClayVerticalNav
							items={sections.map((section) => ({
								active: activeSection === section,
								label: section.label,
								onClick: () => {
									setActiveSectionKey(section.key);
								},
							}))}
						/>
					</ClayLayout.ContentCol>
				)}

				<ClayLayout.ContentCol expand>
					<ClayLayout.ContainerFluid size="xxl" view>
						<h2 className="text-5">{activeSection.label}</h2>

						{!!activeSection.description && (
							<ClayAlert
								className="mb-3"
								displayType="info"
								variant="feedback"
							>
								{descriptions.map((description, index) => (
									<React.Fragment key={index}>
										{index > 0 && ' '}

										<span>{description}</span>
									</React.Fragment>
								))}
							</ClayAlert>
						)}

						{!failedSectionKeys.includes(activeSection.key) && (
							<PermissionsMatrix
								key={activeSection.key}
								onChange={(sectionDraftPermissions) => {
									setDraftPermissions(
										(previousDraftPermissions) => ({
											...previousDraftPermissions,
											[activeSection.key]:
												sectionDraftPermissions,
										})
									);
								}}
								roles={roles}
								section={activeSection}
								values={draftPermissions[activeSection.key]}
							/>
						)}
					</ClayLayout.ContainerFluid>
				</ClayLayout.ContentCol>

				{!!changedSections.length && (
					<aside className="cms-permissions-aside">
						<p>{Liferay.Language.get('unsaved-changes')}</p>
					</aside>
				)}
			</ClayLayout.ContentRow>
		</>
	);
}
