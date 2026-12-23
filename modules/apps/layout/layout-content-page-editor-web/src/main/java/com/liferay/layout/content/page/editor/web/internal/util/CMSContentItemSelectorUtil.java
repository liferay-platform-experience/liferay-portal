/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.layout.content.page.editor.web.internal.util;

import com.liferay.depot.constants.DepotConstants;
import com.liferay.depot.service.DepotEntryServiceUtil;
import com.liferay.info.item.selector.InfoItemSelectorView;
import com.liferay.item.selector.ItemSelector;
import com.liferay.item.selector.ItemSelectorRendering;
import com.liferay.item.selector.ItemSelectorView;
import com.liferay.item.selector.ItemSelectorViewRenderer;
import com.liferay.item.selector.constants.ItemSelectorPortletKeys;
import com.liferay.item.selector.criteria.InfoItemItemSelectorReturnType;
import com.liferay.item.selector.criteria.info.item.criterion.InfoItemItemSelectorCriterion;
import com.liferay.object.constants.ObjectFolderConstants;
import com.liferay.object.model.ObjectDefinition;
import com.liferay.object.model.ObjectFolder;
import com.liferay.object.service.ObjectDefinitionLocalServiceUtil;
import com.liferay.object.service.ObjectFolderLocalServiceUtil;
import com.liferay.portal.kernel.dao.orm.QueryUtil;
import com.liferay.portal.kernel.json.JSONArray;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.portlet.RequestBackedPortletURLFactory;
import com.liferay.portal.kernel.portlet.RequestBackedPortletURLFactoryUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.HttpComponentsUtil;
import com.liferay.portal.kernel.util.PortalUtil;
import com.liferay.portal.kernel.util.StringUtil;

import jakarta.portlet.PortletURL;

import jakarta.servlet.http.HttpServletRequest;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * @author Marcos Castro
 */
public class CMSContentItemSelectorUtil {

	public static JSONObject getCMSContentItemSelectorJSONObject(
			HttpServletRequest httpServletRequest, String itemSelectedEventName,
			ItemSelector itemSelector, ThemeDisplay themeDisplay)
		throws Exception {

		JSONObject classNameIdsJSONObject = _getClassNameIdsJSONObject(
			themeDisplay);

		return JSONUtil.put(
			"classNameIds", classNameIdsJSONObject
		).put(
			"itemSelectedEventName", itemSelectedEventName
		).put(
			"itemSelectorViews",
			_getItemSelectorViewsJSONArray(
				classNameIdsJSONObject, httpServletRequest,
				itemSelectedEventName, itemSelector, themeDisplay)
		).put(
			"spaces", _getSpacesJSONArray(themeDisplay)
		);
	}

	private static JSONObject _getClassNameIdsJSONObject(
		ThemeDisplay themeDisplay) {

		JSONObject jsonObject = JSONFactoryUtil.createJSONObject();

		ObjectFolder objectFolder =
			ObjectFolderLocalServiceUtil.
				fetchObjectFolderByExternalReferenceCode(
					ObjectFolderConstants.
						EXTERNAL_REFERENCE_CODE_CONTENT_STRUCTURES,
					themeDisplay.getCompanyId());

		if (objectFolder == null) {
			return jsonObject;
		}

		for (ObjectDefinition objectDefinition :
				ObjectDefinitionLocalServiceUtil.
					getObjectFolderObjectDefinitions(
						objectFolder.getObjectFolderId())) {

			if (!objectDefinition.isActive() ||
				!objectDefinition.isDefaultStorageType()) {

				continue;
			}

			jsonObject.put(
				objectDefinition.getClassName(),
				String.valueOf(
					PortalUtil.getClassNameId(
						objectDefinition.getClassName())));
		}

		return jsonObject;
	}

	private static InfoItemItemSelectorCriterion
		_getInfoItemItemSelectorCriterion(String itemType) {

		InfoItemItemSelectorCriterion infoItemItemSelectorCriterion =
			new InfoItemItemSelectorCriterion();

		infoItemItemSelectorCriterion.setDesiredItemSelectorReturnTypes(
			new InfoItemItemSelectorReturnType());
		infoItemItemSelectorCriterion.setItemType(itemType);

		return infoItemItemSelectorCriterion;
	}

	/**
	 * Returns the parameters the item selector framework reads from an item
	 * selector URL, the same way ItemSelector#getItemSelectorCriteria(String)
	 * does, so the views can be rendered without opening the URL.
	 */
	private static Map<String, String[]> _getItemSelectorParameters(
		String itemSelectorURL) {

		Map<String, String[]> parameters = new HashMap<>();

		String namespace = PortalUtil.getPortletNamespace(
			ItemSelectorPortletKeys.ITEM_SELECTOR);

		Map<String, String[]> parameterMap = HttpComponentsUtil.getParameterMap(
			HttpComponentsUtil.getQueryString(itemSelectorURL));

		for (Map.Entry<String, String[]> entry : parameterMap.entrySet()) {
			String name = entry.getKey();

			if (!name.startsWith(namespace)) {
				continue;
			}

			parameters.put(
				StringUtil.removeSubstring(name, namespace), entry.getValue());
		}

		Matcher matcher = _itemSelectorURLPattern.matcher(itemSelectorURL);

		if (matcher.matches()) {
			parameters.put(
				"criteria",
				new String[] {HttpComponentsUtil.decodePath(matcher.group(1))});
			parameters.put(
				"itemSelectedEventName", new String[] {matcher.group(2)});
		}

		return parameters;
	}

	/**
	 * Renders the item selector as if the request were the item selector URL
	 * itself, because some views, such as those of system objects, decide
	 * whether they are visible from the current URL.
	 */
	private static ItemSelectorRendering _getItemSelectorRendering(
		ItemSelector itemSelector, PortletURL portletURL,
		RequestBackedPortletURLFactory requestBackedPortletURLFactory,
		ThemeDisplay themeDisplay) {

		String urlCurrent = themeDisplay.getURLCurrent();

		String itemSelectorURL = portletURL.toString();

		themeDisplay.setURLCurrent(itemSelectorURL);

		try {
			return itemSelector.getItemSelectorRendering(
				requestBackedPortletURLFactory,
				_getItemSelectorParameters(itemSelectorURL), themeDisplay);
		}
		finally {
			themeDisplay.setURLCurrent(urlCurrent);
		}
	}

	/**
	 * Returns one entry per view of the default mapping item selector, with the
	 * URL of an item selector restricted to that view's item type so it renders
	 * without its own navigation. Views of CMS contents are left out because
	 * the spaces list them.
	 */
	private static JSONArray _getItemSelectorViewsJSONArray(
		JSONObject classNameIdsJSONObject,
		HttpServletRequest httpServletRequest, String itemSelectedEventName,
		ItemSelector itemSelector, ThemeDisplay themeDisplay) {

		JSONArray jsonArray = JSONFactoryUtil.createJSONArray();

		RequestBackedPortletURLFactory requestBackedPortletURLFactory =
			RequestBackedPortletURLFactoryUtil.create(httpServletRequest);

		PortletURL itemSelectorURL = itemSelector.getItemSelectorURL(
			requestBackedPortletURLFactory, itemSelectedEventName,
			_getInfoItemItemSelectorCriterion(null));

		if (itemSelectorURL == null) {
			return jsonArray;
		}

		ItemSelectorRendering itemSelectorRendering = _getItemSelectorRendering(
			itemSelector, itemSelectorURL, requestBackedPortletURLFactory,
			themeDisplay);

		for (ItemSelectorViewRenderer itemSelectorViewRenderer :
				itemSelectorRendering.getItemSelectorViewRenderers()) {

			ItemSelectorView<?> itemSelectorView =
				itemSelectorViewRenderer.getItemSelectorView();

			String label = itemSelectorView.getTitle(themeDisplay.getLocale());

			if (!(itemSelectorView instanceof InfoItemSelectorView)) {
				Class<?> clazz = itemSelectorView.getClass();

				jsonArray.put(
					JSONUtil.put(
						"key", clazz.getName() + "_" + label
					).put(
						"label", label
					).put(
						"url",
						String.valueOf(itemSelectorViewRenderer.getPortletURL())
					));

				continue;
			}

			InfoItemSelectorView infoItemSelectorView =
				(InfoItemSelectorView)itemSelectorView;

			String className = infoItemSelectorView.getClassName();

			if (classNameIdsJSONObject.has(className)) {
				continue;
			}

			PortletURL portletURL = itemSelector.getItemSelectorURL(
				requestBackedPortletURLFactory, itemSelectedEventName,
				_getInfoItemItemSelectorCriterion(className));

			if ((portletURL == null) ||
				!_hasItemSelectorViews(
					itemSelector, portletURL, requestBackedPortletURLFactory,
					themeDisplay)) {

				continue;
			}

			jsonArray.put(
				JSONUtil.put(
					"key", className
				).put(
					"label", label
				).put(
					"url", portletURL.toString()
				));
		}

		return jsonArray;
	}

	private static JSONArray _getSpacesJSONArray(ThemeDisplay themeDisplay)
		throws Exception {

		return JSONUtil.toJSONArray(
			DepotEntryServiceUtil.getGroupConnectedDepotEntries(
				themeDisplay.getScopeGroupId(), DepotConstants.TYPE_SPACE,
				QueryUtil.ALL_POS, QueryUtil.ALL_POS),
			depotEntry -> {
				Group group = depotEntry.getGroup();

				return JSONUtil.put(
					"externalReferenceCode", group.getExternalReferenceCode()
				).put(
					"groupId", group.getGroupId()
				).put(
					"name", group.getDescriptiveName(themeDisplay.getLocale())
				);
			});
	}

	private static boolean _hasItemSelectorViews(
		ItemSelector itemSelector, PortletURL portletURL,
		RequestBackedPortletURLFactory requestBackedPortletURLFactory,
		ThemeDisplay themeDisplay) {

		ItemSelectorRendering itemSelectorRendering = _getItemSelectorRendering(
			itemSelector, portletURL, requestBackedPortletURLFactory,
			themeDisplay);

		List<ItemSelectorViewRenderer> itemSelectorViewRenderers =
			itemSelectorRendering.getItemSelectorViewRenderers();

		return !itemSelectorViewRenderers.isEmpty();
	}

	private static final Pattern _itemSelectorURLPattern = Pattern.compile(
		".*select\\/([^/]+)\\/([^$?/]+).*");

}