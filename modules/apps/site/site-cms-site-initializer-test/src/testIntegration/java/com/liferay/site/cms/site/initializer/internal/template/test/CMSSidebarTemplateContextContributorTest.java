/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.site.cms.site.initializer.internal.template.test;

import com.liferay.arquillian.extension.junit.bridge.junit.Arquillian;
import com.liferay.layout.page.template.model.LayoutPageTemplateEntry;
import com.liferay.layout.page.template.service.LayoutPageTemplateEntryLocalService;
import com.liferay.layout.test.util.LayoutTestUtil;
import com.liferay.petra.string.StringPool;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.model.GroupConstants;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.model.User;
import com.liferay.portal.kernel.service.CompanyLocalService;
import com.liferay.portal.kernel.service.GroupLocalService;
import com.liferay.portal.kernel.service.LayoutLocalService;
import com.liferay.portal.kernel.template.TemplateContextContributor;
import com.liferay.portal.kernel.test.rule.AggregateTestRule;
import com.liferay.portal.kernel.test.rule.DeleteAfterTestRun;
import com.liferay.portal.kernel.test.util.RandomTestUtil;
import com.liferay.portal.kernel.test.util.TestPropsValues;
import com.liferay.portal.kernel.test.util.UserTestUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.Constants;
import com.liferay.portal.kernel.util.HashMapBuilder;
import com.liferay.portal.kernel.util.SessionClicks;
import com.liferay.portal.kernel.util.Validator;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.portal.test.rule.FeatureFlag;
import com.liferay.portal.test.rule.Inject;
import com.liferay.portal.test.rule.LiferayIntegrationTestRule;
import com.liferay.portal.test.rule.PermissionCheckerMethodTestRule;

import java.util.Map;

import org.junit.Assert;
import org.junit.Before;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

import org.springframework.mock.web.MockHttpServletRequest;

/**
 * @author Mario Leandro
 */
@RunWith(Arquillian.class)
public class CMSSidebarTemplateContextContributorTest {

	@ClassRule
	@Rule
	public static final AggregateTestRule aggregateTestRule =
		new AggregateTestRule(
			new LiferayIntegrationTestRule(),
			PermissionCheckerMethodTestRule.INSTANCE);

	@Before
	public void setUp() throws Exception {
		_group = _groupLocalService.getGroup(
			TestPropsValues.getCompanyId(), GroupConstants.CMS);

		_layout = LayoutTestUtil.addTypeContentLayout(_group);

		_user = UserTestUtil.addUser();
	}

	@FeatureFlag("LPD-88120")
	@Test
	public void testPrepare() throws Exception {
		_testPrepare(_getMockHttpServletRequest(false), StringPool.BLANK);
		_testPrepare(
			_getMockHttpServletRequest(true), "cms-unified-sidebar-enabled");

		_setMasterLayout("cms-basic-master");

		_testPrepare(
			_getMockHttpServletRequest(true), "cms-unified-sidebar-enabled");

		_setMasterLayout("cms-master");

		MockHttpServletRequest mockHttpServletRequest =
			_getMockHttpServletRequest(true);

		_testPrepare(
			mockHttpServletRequest,
			"cms-unified-sidebar-enabled cms-unified-sidebar");

		SessionClicks.put(
			mockHttpServletRequest, "com.liferay.application.list_sidebarState",
			"open");

		_testPrepare(
			mockHttpServletRequest,
			"cms-unified-sidebar-enabled cms-unified-sidebar cms-sidebar-open");

		mockHttpServletRequest.setParameter("p_l_mode", Constants.EDIT);

		_testPrepare(
			mockHttpServletRequest,
			"cms-unified-sidebar-enabled cms-unified-sidebar-edit");
	}

	@Test
	public void testPrepareWithoutFeatureFlag() throws Exception {
		_setMasterLayout("cms-master");

		_testPrepare(_getMockHttpServletRequest(true), StringPool.BLANK);
	}

	private MockHttpServletRequest _getMockHttpServletRequest(boolean signedIn)
		throws Exception {

		MockHttpServletRequest mockHttpServletRequest =
			new MockHttpServletRequest();

		ThemeDisplay themeDisplay = new ThemeDisplay();

		themeDisplay.setCompany(
			_companyLocalService.getCompany(TestPropsValues.getCompanyId()));
		themeDisplay.setLayout(_layout);
		themeDisplay.setScopeGroupId(_group.getGroupId());
		themeDisplay.setSignedIn(signedIn);
		themeDisplay.setUser(_user);

		mockHttpServletRequest.setAttribute(
			WebKeys.THEME_DISPLAY, themeDisplay);

		return mockHttpServletRequest;
	}

	private void _setMasterLayout(String layoutPageTemplateEntryKey)
		throws Exception {

		LayoutPageTemplateEntry layoutPageTemplateEntry =
			_layoutPageTemplateEntryLocalService.fetchLayoutPageTemplateEntry(
				_group.getGroupId(), layoutPageTemplateEntryKey);

		_layout = _layoutLocalService.updateMasterLayoutPageTemplateEntry(
			_layout.getGroupId(), _layout.isPrivateLayout(),
			_layout.getLayoutId(),
			layoutPageTemplateEntry.getExternalReferenceCode(), null);
	}

	private void _testPrepare(
		MockHttpServletRequest mockHttpServletRequest, String cssClass) {

		String bodyCSSClass = RandomTestUtil.randomString();

		Map<String, Object> contextObjects = HashMapBuilder.<String, Object>put(
			"bodyCssClass", bodyCSSClass
		).build();

		_templateContextContributor.prepare(
			contextObjects, mockHttpServletRequest);

		Assert.assertEquals(
			Validator.isNull(cssClass) ? bodyCSSClass :
				bodyCSSClass + StringPool.SPACE + cssClass,
			contextObjects.get("bodyCssClass"));
	}

	@Inject
	private CompanyLocalService _companyLocalService;

	private Group _group;

	@Inject
	private GroupLocalService _groupLocalService;

	private Layout _layout;

	@Inject
	private LayoutLocalService _layoutLocalService;

	@Inject
	private LayoutPageTemplateEntryLocalService
		_layoutPageTemplateEntryLocalService;

	@Inject(
		filter = "component.name=com.liferay.site.cms.site.initializer.internal.template.CMSSidebarTemplateContextContributor"
	)
	private TemplateContextContributor _templateContextContributor;

	@DeleteAfterTestRun
	private User _user;

}