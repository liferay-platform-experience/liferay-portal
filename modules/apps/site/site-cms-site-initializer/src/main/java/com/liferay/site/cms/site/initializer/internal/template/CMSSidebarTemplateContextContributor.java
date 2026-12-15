/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.site.cms.site.initializer.internal.template;

import com.liferay.portal.kernel.template.TemplateContextContributor;
import com.liferay.portal.kernel.util.GetterUtil;
import com.liferay.site.cms.site.initializer.internal.util.CMSSidebarUtil;

import jakarta.servlet.http.HttpServletRequest;

import java.util.Map;

import org.osgi.service.component.annotations.Component;

/**
 * @author Mario Leandro
 */
@Component(
	property = "type=" + TemplateContextContributor.TYPE_THEME,
	service = TemplateContextContributor.class
)
public class CMSSidebarTemplateContextContributor
	implements TemplateContextContributor {

	@Override
	public void prepare(
		Map<String, Object> contextObjects,
		HttpServletRequest httpServletRequest) {

		if (!CMSSidebarUtil.isUnifiedSidebarEnabled(httpServletRequest)) {
			return;
		}

		contextObjects.put(
			"bodyCssClass",
			GetterUtil.getString(contextObjects.get("bodyCssClass")) + " " +
				_getCSSClass(httpServletRequest));
	}

	private String _getCSSClass(HttpServletRequest httpServletRequest) {
		if (!CMSSidebarUtil.isUnifiedSidebarLayout(httpServletRequest)) {
			return "cms-unified-sidebar-enabled";
		}

		if (!CMSSidebarUtil.isViewMode(httpServletRequest)) {
			return "cms-unified-sidebar-enabled cms-unified-sidebar-edit";
		}

		if (CMSSidebarUtil.isSidebarOpen(httpServletRequest)) {
			return "cms-unified-sidebar-enabled cms-unified-sidebar " +
				"cms-sidebar-open";
		}

		return "cms-unified-sidebar-enabled cms-unified-sidebar";
	}

}