/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

import React, {useCallback, useEffect, useMemo, useRef} from 'react';

const CSS_CLASS_IFRAME_BODY = 'dialog-iframe-popup';

export type ItemSelectorViewSelection = Record<string, any>;

type IframeWindow = Window & {
	Liferay?: {
		SPA?: unknown;
		on: (eventName: string, callback: () => void) => {detach: () => void};
	};
};

/**
 * Renders a view of the item selector portlet inside the modal, the way
 * openSelectionModal renders it in its own modal: same body CSS classes, same
 * selected data attributes and same selection event, so every view behaves and
 * returns exactly what it returns in the legacy selector.
 */
export default function ItemSelectorViewFrame({
	itemSelectedEventName,
	onSelect,
	selectedData,
	title,
	url,
}: {
	itemSelectedEventName: string;
	onSelect: (selection: ItemSelectorViewSelection) => void;
	selectedData?: {
		externalReferenceCode?: string;
		id?: string;
		label?: string;
	};
	title: string;
	url: string;
}) {
	const iframeRef = useRef<HTMLIFrameElement>(null);
	const src = useMemo(() => {
		const iframeURL = new URL(url, window.location.origin);

		const namespace = iframeURL.searchParams.get('p_p_id');

		if (namespace) {
			iframeURL.searchParams.set(
				`_${namespace}_bodyCssClass`,
				`cadmin ${CSS_CLASS_IFRAME_BODY}`
			);
		}

		return iframeURL.toString();
	}, [url]);

	useEffect(() => {
		const eventHandler = Liferay.on(itemSelectedEventName, (event: any) => {
			onSelect(event.data || event);
		});

		return () => {
			eventHandler.detach();
		};
	}, [itemSelectedEventName, onSelect]);

	const handleLoad = useCallback(() => {
		const iframeWindow = iframeRef.current?.contentWindow as
			| IframeWindow
			| null
			| undefined;

		if (!iframeWindow?.document?.body) {
			return;
		}

		const prepareDocument = () => {
			const body = iframeWindow.document.body;

			body.classList.add(CSS_CLASS_IFRAME_BODY);

			body.addEventListener('click', (event) => {
				const selectorButton = (
					event.target as Element | null
				)?.closest('.selector-button') as HTMLElement | null;

				if (selectorButton) {
					Liferay.fire(itemSelectedEventName, selectorButton.dataset);
				}
			});
		};

		prepareDocument();

		if (iframeWindow.Liferay?.SPA) {
			iframeWindow.Liferay.on('screenFlip', prepareDocument);
		}
	}, [itemSelectedEventName]);

	const selectedDataAttributes: Record<string, string> = {};

	if (selectedData?.externalReferenceCode) {
		selectedDataAttributes['data-selecteditemsercs'] =
			selectedData.externalReferenceCode;
	}

	if (selectedData?.id) {
		selectedDataAttributes['data-selecteditemsids'] = selectedData.id;
	}

	if (selectedData?.label) {
		selectedDataAttributes['data-selecteditemslabels'] = selectedData.label;
	}

	return (
		<iframe
			{...selectedDataAttributes}
			className="border-0 item-selector-view-frame w-100"
			key={src}
			onLoad={handleLoad}
			ref={iframeRef}
			src={src}
			title={title}
		/>
	);
}
