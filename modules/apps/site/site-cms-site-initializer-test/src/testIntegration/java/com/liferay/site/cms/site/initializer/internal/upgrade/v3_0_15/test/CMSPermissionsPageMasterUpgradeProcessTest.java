/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.site.cms.site.initializer.internal.upgrade.v3_0_15.test;

import com.liferay.arquillian.extension.junit.bridge.junit.Arquillian;
import com.liferay.layout.page.template.model.LayoutPageTemplateEntry;
import com.liferay.layout.page.template.service.LayoutPageTemplateEntryLocalService;
import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.model.Company;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.model.GroupConstants;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.service.CompanyLocalService;
import com.liferay.portal.kernel.service.GroupLocalService;
import com.liferay.portal.kernel.service.LayoutLocalService;
import com.liferay.portal.kernel.test.TestInfo;
import com.liferay.portal.kernel.test.rule.AggregateTestRule;
import com.liferay.portal.kernel.test.util.CompanyTestUtil;
import com.liferay.portal.kernel.upgrade.UpgradeProcess;
import com.liferay.portal.test.rule.Inject;
import com.liferay.portal.test.rule.LiferayIntegrationTestRule;
import com.liferay.portal.test.rule.PermissionCheckerMethodTestRule;
import com.liferay.portal.upgrade.registry.UpgradeStepRegistrator;
import com.liferay.portal.upgrade.test.util.UpgradeTestUtil;

import org.junit.AfterClass;
import org.junit.Assert;
import org.junit.BeforeClass;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

/**
 * @author Patrick Yeo
 */
@RunWith(Arquillian.class)
public class CMSPermissionsPageMasterUpgradeProcessTest {

	@ClassRule
	@Rule
	public static final AggregateTestRule aggregateTestRule =
		new AggregateTestRule(
			new LiferayIntegrationTestRule(),
			PermissionCheckerMethodTestRule.INSTANCE);

	@BeforeClass
	public static void setUpClass() throws Exception {
		_company = CompanyTestUtil.addCompany();
	}

	@AfterClass
	public static void tearDownClass() throws Exception {
		_companyLocalService.deleteCompany(_company);
	}

	@Test
	@TestInfo("LPD-123788")
	public void testUpgrade() throws Exception {
		Group group = _groupLocalService.getGroup(
			_company.getCompanyId(), GroupConstants.CMS);

		Layout layout = _layoutLocalService.getLayoutByFriendlyURL(
			group.getGroupId(), false, "/permissions");

		// The site initializer does not add a master to the permissions page

		_assertMasterLayoutPageTemplateEntryERC(StringPool.BLANK, layout);

		// Upgrading removes the master from the permissions page

		LayoutPageTemplateEntry masterLayoutPageTemplateEntry =
			_layoutPageTemplateEntryLocalService.fetchLayoutPageTemplateEntry(
				group.getGroupId(), "cms-basic-master");

		_setMasterLayoutPageTemplateEntryERC(
			masterLayoutPageTemplateEntry.getExternalReferenceCode(), layout);

		_assertMasterLayoutPageTemplateEntryERC(
			masterLayoutPageTemplateEntry.getExternalReferenceCode(), layout);

		UpgradeProcess upgradeProcess = UpgradeTestUtil.getUpgradeStep(
			_upgradeStepRegistrator, _CLASS_NAME);

		upgradeProcess.upgrade();

		_assertMasterLayoutPageTemplateEntryERC(StringPool.BLANK, layout);
	}

	private void _assertMasterLayoutPageTemplateEntryERC(
		String expectedMasterLayoutPageTemplateEntryERC, Layout layout) {

		layout = _layoutLocalService.fetchLayout(layout.getPlid());

		Assert.assertEquals(
			expectedMasterLayoutPageTemplateEntryERC,
			layout.getMasterLayoutPageTemplateEntryERC());

		Layout draftLayout = layout.fetchDraftLayout();

		Assert.assertEquals(
			expectedMasterLayoutPageTemplateEntryERC,
			draftLayout.getMasterLayoutPageTemplateEntryERC());
	}

	private void _setMasterLayoutPageTemplateEntryERC(
			String masterLayoutPageTemplateEntryERC, Layout layout)
		throws Exception {

		_layoutLocalService.updateMasterLayoutPageTemplateEntry(
			layout.getGroupId(), layout.isPrivateLayout(), layout.getLayoutId(),
			masterLayoutPageTemplateEntryERC, StringPool.BLANK);

		Layout draftLayout = layout.fetchDraftLayout();

		_layoutLocalService.updateMasterLayoutPageTemplateEntry(
			draftLayout.getGroupId(), draftLayout.isPrivateLayout(),
			draftLayout.getLayoutId(), masterLayoutPageTemplateEntryERC,
			StringPool.BLANK);
	}

	private static final String _CLASS_NAME =
		"com.liferay.site.cms.site.initializer.internal.upgrade.v3_0_15." +
			"CMSPermissionsPageMasterUpgradeProcess";

	private static Company _company;

	@Inject
	private static CompanyLocalService _companyLocalService;

	@Inject
	private GroupLocalService _groupLocalService;

	@Inject
	private LayoutLocalService _layoutLocalService;

	@Inject
	private LayoutPageTemplateEntryLocalService
		_layoutPageTemplateEntryLocalService;

	@Inject(
		filter = "component.name=com.liferay.site.cms.site.initializer.internal.upgrade.registry.SiteCMSSiteInitializerUpgradeStepRegistrator"
	)
	private UpgradeStepRegistrator _upgradeStepRegistrator;

}