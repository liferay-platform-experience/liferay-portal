/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.layout.content.page.editor.web.internal.util;

import com.liferay.depot.constants.DepotConstants;
import com.liferay.depot.model.DepotEntry;
import com.liferay.depot.service.DepotEntryServiceUtil;
import com.liferay.object.constants.ObjectFolderConstants;
import com.liferay.object.model.ObjectDefinition;
import com.liferay.object.model.ObjectFolder;
import com.liferay.object.service.ObjectDefinitionLocalServiceUtil;
import com.liferay.object.service.ObjectFolderLocalServiceUtil;
import com.liferay.portal.kernel.dao.orm.QueryUtil;
import com.liferay.portal.kernel.exception.PortalException;
import com.liferay.portal.kernel.json.JSONArray;
import com.liferay.portal.kernel.json.JSONFactoryUtil;
import com.liferay.portal.kernel.json.JSONObject;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.PortalUtil;

/**
 * @author Marcos Castro
 */
public class CMSContentItemSelectorUtil {

	public static JSONObject getCMSContentItemSelectorJSONObject(
			ThemeDisplay themeDisplay)
		throws PortalException {

		JSONArray spacesJSONArray = _getSpacesJSONArray(themeDisplay);

		if (spacesJSONArray.length() == 0) {
			return null;
		}

		return JSONUtil.put(
			"classNameIds", _getClassNameIdsJSONObject(themeDisplay)
		).put(
			"spaces", spacesJSONArray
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

	private static JSONArray _getSpacesJSONArray(ThemeDisplay themeDisplay)
		throws PortalException {

		JSONArray jsonArray = JSONFactoryUtil.createJSONArray();

		for (DepotEntry depotEntry :
				DepotEntryServiceUtil.getGroupConnectedDepotEntries(
					themeDisplay.getScopeGroupId(), DepotConstants.TYPE_SPACE,
					QueryUtil.ALL_POS, QueryUtil.ALL_POS)) {

			Group group = depotEntry.getGroup();

			jsonArray.put(
				JSONUtil.put(
					"externalReferenceCode", group.getExternalReferenceCode()
				).put(
					"groupId", group.getGroupId()
				).put(
					"name", group.getDescriptiveName(themeDisplay.getLocale())
				));
		}

		return jsonArray;
	}

}