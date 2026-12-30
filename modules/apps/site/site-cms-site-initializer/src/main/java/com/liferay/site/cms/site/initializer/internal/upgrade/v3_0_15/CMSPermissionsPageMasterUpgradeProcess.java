/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.site.cms.site.initializer.internal.upgrade.v3_0_15;

import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.model.GroupConstants;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.service.CompanyLocalService;
import com.liferay.portal.kernel.service.GroupLocalService;
import com.liferay.portal.kernel.service.LayoutLocalService;
import com.liferay.portal.kernel.upgrade.UpgradeProcess;
import com.liferay.portal.kernel.util.UnicodeProperties;

/**
 * @author Patrick Yeo
 */
public class CMSPermissionsPageMasterUpgradeProcess extends UpgradeProcess {

	public CMSPermissionsPageMasterUpgradeProcess(
		CompanyLocalService companyLocalService,
		GroupLocalService groupLocalService,
		LayoutLocalService layoutLocalService) {

		_companyLocalService = companyLocalService;
		_groupLocalService = groupLocalService;
		_layoutLocalService = layoutLocalService;
	}

	@Override
	protected void doUpgrade() throws Exception {
		_companyLocalService.forEachCompanyId(this::_upgradeCompany);
	}

	private Layout _clearMasterLayoutPageTemplateEntry(Layout layout)
		throws Exception {

		return _layoutLocalService.updateMasterLayoutPageTemplateEntry(
			layout.getGroupId(), layout.isPrivateLayout(), layout.getLayoutId(),
			StringPool.BLANK, StringPool.BLANK);
	}

	private void _hideThemeHeaderAndFooter(Layout layout) throws Exception {
		UnicodeProperties typeSettingsUnicodeProperties =
			layout.getTypeSettingsProperties();

		typeSettingsUnicodeProperties.setProperty(
			"lfr-theme:regular:show-footer", Boolean.FALSE.toString());
		typeSettingsUnicodeProperties.setProperty(
			"lfr-theme:regular:show-header", Boolean.FALSE.toString());

		_layoutLocalService.updateTypeSettings(
			layout, typeSettingsUnicodeProperties.toString());
	}

	private void _upgradeCompany(long companyId) throws Exception {
		Group group = _groupLocalService.fetchGroup(
			companyId, GroupConstants.CMS);

		if (group == null) {
			return;
		}

		Layout layout = _layoutLocalService.fetchLayoutByFriendlyURL(
			group.getGroupId(), false, "/permissions");

		if (layout == null) {
			return;
		}

		_upgradeLayout(layout);

		Layout draftLayout = layout.fetchDraftLayout();

		if (draftLayout != null) {
			_upgradeLayout(draftLayout);
		}
	}

	private void _upgradeLayout(Layout layout) throws Exception {
		layout = _clearMasterLayoutPageTemplateEntry(layout);

		_hideThemeHeaderAndFooter(layout);
	}

	private final CompanyLocalService _companyLocalService;
	private final GroupLocalService _groupLocalService;
	private final LayoutLocalService _layoutLocalService;

}