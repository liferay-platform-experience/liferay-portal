/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import ClayIcon from '@clayui/icon';
import {ClayVerticalNav} from '@clayui/nav';
import React from 'react';

import {Source, SourceSidebarProps} from './types';

function SourceNav<K extends string>({
	activeKey,
	ariaLabel,
	heading,
	onActiveKeyChange,
	sources,
}: {
	activeKey: K;
	ariaLabel: string;
	heading: string;
	onActiveKeyChange: (key: K) => void;
	sources: Source<K>[];
}) {
	const items = sources.map((source) => ({
		active: activeKey === source.key,
		label: (
			<>
				<ClayIcon
					className="inline-item inline-item-before"
					symbol={source.icon}
				/>

				{source.label}
			</>
		),
		onClick: () => onActiveKeyChange(source.key),
		textValue: source.label,
	}));

	return (
		<>
			<h3 className="p-2 text-2 text-secondary text-uppercase">
				{heading}
			</h3>

			<ClayVerticalNav
				aria-label={ariaLabel}
				displayType="primary"
				items={items}
				stacked
			/>
		</>
	);
}

export default function SourceSidebar<K extends string>({
	activeKey,
	onActiveKeyChange,
	sections,
	sources = [],
}: SourceSidebarProps<K>) {
	if (!sections) {
		return (
			<SourceNav
				activeKey={activeKey}
				ariaLabel={Liferay.Language.get('source')}
				heading={Liferay.Language.get('select-from')}
				onActiveKeyChange={onActiveKeyChange}
				sources={sources}
			/>
		);
	}

	return (
		<>
			{sections
				.filter((section) => section.sources.length)
				.map((section) => (
					<SourceNav
						activeKey={activeKey}
						ariaLabel={section.label}
						heading={section.label}
						key={section.label}
						onActiveKeyChange={onActiveKeyChange}
						sources={section.sources}
					/>
				))}
		</>
	);
}
