/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.product.navigation.taglib.display.context;

import com.liferay.portal.kernel.exception.PortalException;
import com.liferay.portal.kernel.feature.flag.FeatureFlagManagerUtil;
import com.liferay.portal.kernel.model.User;
import com.liferay.portal.kernel.model.UserNotificationDeliveryConstants;
import com.liferay.portal.kernel.model.UserNotificationEvent;
import com.liferay.portal.kernel.portlet.LiferayWindowState;
import com.liferay.portal.kernel.portlet.PortletProvider;
import com.liferay.portal.kernel.portlet.PortletProviderUtil;
import com.liferay.portal.kernel.portlet.PortletURLFactoryUtil;
import com.liferay.portal.kernel.portlet.url.builder.PortletURLBuilder;
import com.liferay.portal.kernel.security.permission.ActionKeys;
import com.liferay.portal.kernel.service.UserNotificationEventLocalServiceUtil;
import com.liferay.portal.kernel.service.permission.GroupPermissionUtil;
import com.liferay.portal.kernel.theme.ThemeDisplay;
import com.liferay.portal.kernel.util.HashMapBuilder;
import com.liferay.portal.kernel.util.WebKeys;
import com.liferay.product.navigation.personal.menu.configuration.PersonalMenuConfiguration;
import com.liferay.product.navigation.personal.menu.configuration.PersonalMenuConfigurationRegistry;
import com.liferay.product.navigation.personal.menu.constants.PersonalMenuPortletKeys;
import com.liferay.product.navigation.personal.menu.util.PersonalApplicationURLUtil;
import com.liferay.product.navigation.taglib.internal.servlet.ServletContextUtil;

import jakarta.portlet.PortletRequest;

import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;

/**
 * @author Gabriel Lima
 */
public class ProductNavigationPersonalMenuDisplayContext {

	public ProductNavigationPersonalMenuDisplayContext(
		HttpServletRequest httpServletRequest) {

		_httpServletRequest = httpServletRequest;

		_themeDisplay = (ThemeDisplay)httpServletRequest.getAttribute(
			WebKeys.THEME_DISPLAY);
	}

	public Map<String, Object> getProps() throws PortalException {
		if (!_themeDisplay.isSignedIn()) {
			return null;
		}

		int notificationsCount = _getNotificationsCount();
		User user = _themeDisplay.getUser();

		return HashMapBuilder.<String, Object>put(
			"color", user.getUserId() % 10
		).put(
			"isImpersonated", _themeDisplay.isImpersonated()
		).put(
			"itemsURL",
			PortletURLBuilder.create(
				PortletURLFactoryUtil.create(
					_httpServletRequest, PersonalMenuPortletKeys.PERSONAL_MENU,
					PortletRequest.RESOURCE_PHASE)
			).setParameter(
				"currentURL", _themeDisplay.getURLCurrent()
			).setParameter(
				"p_p_resource_id",
				"/product_navigation_personal_menu/get_personal_menu_items"
			).setParameter(
				"portletId", _themeDisplay.getPpid()
			).setWindowState(
				LiferayWindowState.EXCLUSIVE
			).buildString()
		).put(
			"notificationsCount", notificationsCount
		).put(
			"notificationsURL",
			() -> {
				if (notificationsCount == 0) {
					return null;
				}

				return PersonalApplicationURLUtil.getPersonalApplicationURL(
					_httpServletRequest,
					PortletProviderUtil.getPortletId(
						UserNotificationEvent.class.getName(),
						PortletProvider.Action.VIEW));
			}
		).put(
			"showColorSchemeButton",
			FeatureFlagManagerUtil.isEnabled(
				_themeDisplay.getCompanyId(), "LPD-57922") &&
			(_themeDisplay.isShowControlPanelIcon() ||
			 GroupPermissionUtil.contains(
				 _themeDisplay.getPermissionChecker(),
				 _themeDisplay.getScopeGroup(),
				 ActionKeys.VIEW_SITE_ADMINISTRATION))
		).put(
			"userName", user.getFullName()
		).put(
			"userPortraitURL",
			() -> {
				if (user.getPortraitId() == 0) {
					return null;
				}

				return user.getPortraitURL(_themeDisplay);
			}
		).build();
	}

	private int _getNotificationsCount() {
		PersonalMenuConfigurationRegistry personalMenuConfigurationRegistry =
			ServletContextUtil.getPersonalMenuConfigurationRegistry();

		if (personalMenuConfigurationRegistry == null) {
			return 0;
		}

		PersonalMenuConfiguration personalMenuConfiguration =
			personalMenuConfigurationRegistry.
				getCompanyPersonalMenuConfiguration(
					_themeDisplay.getCompanyId());

		if (!personalMenuConfiguration.showNotificationBadgeInPersonalMenu()) {
			return 0;
		}

		return UserNotificationEventLocalServiceUtil.
			getUserNotificationEventsCount(
				_themeDisplay.getUserId(),
				UserNotificationDeliveryConstants.TYPE_WEBSITE, true, false);
	}

	private final HttpServletRequest _httpServletRequest;
	private final ThemeDisplay _themeDisplay;

}