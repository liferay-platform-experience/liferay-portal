/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.layout.content.page.editor.web.internal.util;

import com.liferay.asset.kernel.AssetRendererFactoryRegistryUtil;
import com.liferay.asset.kernel.model.AssetRendererFactory;
import com.liferay.depot.constants.DepotConstants;
import com.liferay.depot.model.DepotEntry;
import com.liferay.depot.service.DepotEntryServiceUtil;
import com.liferay.document.library.kernel.model.DLFileEntry;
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
import com.liferay.portal.kernel.repository.model.FileEntry;
import com.liferay.portal.kernel.security.permission.ResourceActionsUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.PortalUtil;

/**
 * @author Marcos Castro
 */
public class CMSContentItemSelectorUtil {

	public static JSONObject getCMSContentItemSelectorJSONObject(
			ThemeDisplay themeDisplay)
		throws Exception {

		return JSONUtil.put(
			"assetTypes", _getAssetTypesJSONArray(themeDisplay)
		).put(
			"classNameIds", _getClassNameIdsJSONObject(themeDisplay)
		).put(
			"sites", _getSitesJSONArray(themeDisplay)
		).put(
			"spaces", _getSpacesJSONArray(themeDisplay)
		);
	}

	private static JSONArray _getAssetTypesJSONArray(
		ThemeDisplay themeDisplay) {

		JSONArray jsonArray = JSONFactoryUtil.createJSONArray();

		for (String[] classNames : _ASSET_TYPE_CLASS_NAMES) {
			String assetClassName = classNames[0];

			AssetRendererFactory<?> assetRendererFactory =
				AssetRendererFactoryRegistryUtil.
					getAssetRendererFactoryByClassName(assetClassName);

			if (assetRendererFactory == null) {
				continue;
			}

			String className = classNames[1];

			jsonArray.put(
				JSONUtil.put(
					"assetClassNameId",
					String.valueOf(PortalUtil.getClassNameId(assetClassName))
				).put(
					"className", className
				).put(
					"classNameId",
					String.valueOf(PortalUtil.getClassNameId(className))
				).put(
					"label",
					ResourceActionsUtil.getModelResource(
						themeDisplay.getLocale(), assetClassName)
				));
		}

		return jsonArray;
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

	private static JSONObject _getSiteJSONObject(
			Group group, String kind, ThemeDisplay themeDisplay)
		throws Exception {

		return JSONUtil.put(
			"current", group.getGroupId() == themeDisplay.getScopeGroupId()
		).put(
			"externalReferenceCode", group.getExternalReferenceCode()
		).put(
			"groupId", group.getGroupId()
		).put(
			"kind", kind
		).put(
			"name", group.getDescriptiveName(themeDisplay.getLocale())
		);
	}

	private static JSONArray _getSitesJSONArray(ThemeDisplay themeDisplay)
		throws Exception {

		JSONArray jsonArray = JSONUtil.put(
			_getSiteJSONObject(
				themeDisplay.getScopeGroup(), "site", themeDisplay));

		for (DepotEntry depotEntry :
				DepotEntryServiceUtil.getGroupConnectedDepotEntries(
					themeDisplay.getScopeGroupId(),
					DepotConstants.TYPE_ASSET_LIBRARY, QueryUtil.ALL_POS,
					QueryUtil.ALL_POS)) {

			jsonArray.put(
				_getSiteJSONObject(
					depotEntry.getGroup(), "assetLibrary", themeDisplay));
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

	private static final String[][] _ASSET_TYPE_CLASS_NAMES = {
		{
			"com.liferay.blogs.model.BlogsEntry",
			"com.liferay.blogs.model.BlogsEntry"
		},
		{DLFileEntry.class.getName(), FileEntry.class.getName()},
		{
			"com.liferay.journal.model.JournalArticle",
			"com.liferay.journal.model.JournalArticle"
		}
	};

}