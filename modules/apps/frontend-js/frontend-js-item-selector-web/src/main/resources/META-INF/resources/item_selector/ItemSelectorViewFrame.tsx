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
 * Returns the select button of a view that confirms its selection from its own
 * modal footer, such as the data set view, instead of from each item.
 */
function getFooterSelectorButton(body: HTMLElement) {
	return body.querySelector<HTMLElement>('.modal-footer .selector-button');
}

// Exported for tests.

/**
 * Tells whether the footer select button of a view holds a selected item. The
 * button renders its data before anything is selected, with an undefined
 * primary key.
 */
export function isFooterSelection(dataset: DOMStringMap) {
	const {value} = dataset;

	if (!value) {
		return false;
	}

	try {
		const {classPK} = JSON.parse(value);

		return Boolean(classPK) && classPK !== 'undefined';
	}
	catch {
		return false;
	}
}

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
	onSelect: (selection: ItemSelectorViewSelection | null) => void;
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
			const selection = event.data || event;

			onSelect(Object.keys(selection).length ? selection : null);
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

			const footerSelectorButton = getFooterSelectorButton(body);

			if (footerSelectorButton) {
				footerSelectorButton
					.closest('.modal-footer')
					?.classList.add('d-none');

				const fireFooterSelection = () => {
					setTimeout(() => {
						const {dataset} = footerSelectorButton;

						if (isFooterSelection(dataset)) {
							Liferay.fire(itemSelectedEventName, {
								data: {...dataset},
							});
						}
					});
				};

				body.addEventListener('change', fireFooterSelection);
				body.addEventListener('click', fireFooterSelection);

				return;
			}

			body.addEventListener('click', (event) => {
				const selectorButton = (
					event.target as Element | null
				)?.closest('.selector-button') as HTMLElement | null;

				if (!selectorButton) {
					return;
				}

				body.querySelectorAll('.selector-button.active').forEach(
					(element) => {
						element.classList.remove('active');
						element.removeAttribute('aria-current');
					}
				);

				selectorButton.classList.add('active');
				selectorButton.setAttribute('aria-current', 'true');

				Liferay.fire(itemSelectedEventName, {
					data: {...selectorButton.dataset},
				});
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
