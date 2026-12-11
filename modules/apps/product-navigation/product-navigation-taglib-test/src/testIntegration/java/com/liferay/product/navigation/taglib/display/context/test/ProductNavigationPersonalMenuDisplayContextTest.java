/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.product.navigation.taglib.display.context.test;

import com.liferay.arquillian.extension.junit.bridge.junit.Arquillian;
import com.liferay.layout.test.util.LayoutTestUtil;
import com.liferay.portal.kernel.json.JSONUtil;
import com.liferay.portal.kernel.model.Group;
import com.liferay.portal.kernel.model.Layout;
import com.liferay.portal.kernel.model.LayoutTypePortlet;
import com.liferay.portal.kernel.model.User;
import com.liferay.portal.kernel.model.UserNotificationDeliveryConstants;
import com.liferay.portal.kernel.model.UserNotificationEvent;
import com.liferay.portal.kernel.portlet.PortletProvider;
import com.liferay.portal.kernel.portlet.PortletProviderUtil;
import com.liferay.portal.kernel.security.permission.PermissionCheckerFactoryUtil;
import com.liferay.portal.kernel.service.CompanyLocalService;
import com.liferay.portal.kernel.service.UserNotificationEventLocalService;
import com.liferay.portal.kernel.test.rule.AggregateTestRule;
import com.liferay.portal.kernel.test.rule.DeleteAfterTestRun;
import com.liferay.portal.kernel.test.util.GroupTestUtil;
import com.liferay.portal.kernel.test.util.RandomTestUtil;
import com.liferay.portal.kernel.test.util.TestPropsValues;
import com.liferay.portal.kernel.test.util.UserTestUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.LocaleUtil;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.portal.test.rule.Inject;
import com.liferay.portal.test.rule.LiferayIntegrationTestRule;
import com.liferay.product.navigation.personal.menu.util.PersonalApplicationURLUtil;
import com.liferay.product.navigation.taglib.display.context.ProductNavigationPersonalMenuDisplayContext;

import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;

import org.junit.Assert;
import org.junit.Before;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;
import org.junit.runner.RunWith;

import org.springframework.mock.web.MockHttpServletRequest;

/**
 * @author Gabriel Lima
 */
@RunWith(Arquillian.class)
public class ProductNavigationPersonalMenuDisplayContextTest {

	@ClassRule
	@Rule
	public static final AggregateTestRule aggregateTestRule =
		new LiferayIntegrationTestRule();

	@Before
	public void setUp() throws Exception {
		_group = GroupTestUtil.addGroup();

		_layout = LayoutTestUtil.addTypeContentLayout(_group);

		_user = UserTestUtil.addUser();
	}

	@Test
	public void testGetProps() throws Exception {
		MockHttpServletRequest mockHttpServletRequest =
			new MockHttpServletRequest();

		mockHttpServletRequest.setAttribute(WebKeys.LAYOUT, _layout);

		ThemeDisplay themeDisplay = _getThemeDisplay(mockHttpServletRequest);

		themeDisplay.setSignedIn(false);

		mockHttpServletRequest.setAttribute(
			WebKeys.THEME_DISPLAY, themeDisplay);

		mockHttpServletRequest.setAttribute(WebKeys.USER, _user);

		Assert.assertNull(_getProps(mockHttpServletRequest));

		themeDisplay.setSignedIn(true);

		Map<String, Object> props = _getProps(mockHttpServletRequest);

		Assert.assertEquals(
			Integer.valueOf(0), props.get("notificationsCount"));
		Assert.assertFalse(props.containsKey("notificationsURL"));
		Assert.assertEquals(_user.getFullName(), props.get("userName"));

		_sendUserNotificationEvent();
		_sendUserNotificationEvent();

		props = _getProps(mockHttpServletRequest);

		Assert.assertEquals(
			Integer.valueOf(2), props.get("notificationsCount"));
		Assert.assertEquals(
			PersonalApplicationURLUtil.getPersonalApplicationURL(
				mockHttpServletRequest,
				PortletProviderUtil.getPortletId(
					UserNotificationEvent.class.getName(),
					PortletProvider.Action.VIEW)),
			props.get("notificationsURL"));
	}

	private Map<String, Object> _getProps(HttpServletRequest httpServletRequest)
		throws Exception {

		ProductNavigationPersonalMenuDisplayContext
			productNavigationPersonalMenuDisplayContext =
				new ProductNavigationPersonalMenuDisplayContext(
					httpServletRequest);

		return productNavigationPersonalMenuDisplayContext.getProps();
	}

	private ThemeDisplay _getThemeDisplay(HttpServletRequest httpServletRequest)
		throws Exception {

		ThemeDisplay themeDisplay = new ThemeDisplay();

		themeDisplay.setCompany(
			_companyLocalService.getCompany(TestPropsValues.getCompanyId()));
		themeDisplay.setLayout(_layout);
		themeDisplay.setLayoutSet(_layout.getLayoutSet());
		themeDisplay.setLayoutTypePortlet(
			(LayoutTypePortlet)_layout.getLayoutType());
		themeDisplay.setLocale(LocaleUtil.ENGLISH);
		themeDisplay.setPermissionChecker(
			PermissionCheckerFactoryUtil.create(_user));
		themeDisplay.setPlid(_layout.getPlid());
		themeDisplay.setPpid(RandomTestUtil.randomString());
		themeDisplay.setRealUser(_user);
		themeDisplay.setRequest(httpServletRequest);
		themeDisplay.setScopeGroupId(_group.getGroupId());
		themeDisplay.setSignedIn(true);
		themeDisplay.setSiteGroupId(_group.getGroupId());
		themeDisplay.setURLCurrent(RandomTestUtil.randomString());
		themeDisplay.setUser(_user);

		return themeDisplay;
	}

	private void _sendUserNotificationEvent() throws Exception {
		_userNotificationEventLocalService.sendUserNotificationEvents(
			_user.getUserId(), RandomTestUtil.randomString(),
			UserNotificationDeliveryConstants.TYPE_WEBSITE, false,
			JSONUtil.put(
				RandomTestUtil.randomString(), RandomTestUtil.randomString()));
	}

	@Inject
	private CompanyLocalService _companyLocalService;

	@DeleteAfterTestRun
	private Group _group;

	private Layout _layout;

	@DeleteAfterTestRun
	private User _user;

	@Inject
	private UserNotificationEventLocalService
		_userNotificationEventLocalService;

}