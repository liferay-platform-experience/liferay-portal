/**
 * SPDX-FileCopyrightText: (c) 2026 Liferay, Inc. https://liferay.com
 * SPDX-License-Identifier: LGPL-2.1-or-later OR LicenseRef-Liferay-DXP-EULA-2.0.0-2023-06
 */

package com.liferay.portal.language.override.web.internal.display.context;

import com.liferay.portal.kernel.language.Language;
import com.liferay.portal.kernel.language.LanguageUtil;
import com.liferay.portal.kernel.test.TestInfo;
import com.liferay.portal.kernel.test.portlet.MockLiferayPortletRenderRequest;
import com.liferay.portal.kernel.test.portlet.MockLiferayPortletRenderResponse;
import com.liferay.portal.kernel.test.util.RandomTestUtil;
import com.liferay.portal.kernel.util.Portal;
import com.liferay.portal.language.override.provider.PLOOriginalTranslationProvider;
import com.liferay.portal.language.override.service.PLOEntryLocalService;
import com.liferay.portal.test.rule.LiferayUnitTestRule;

import org.junit.Assert;
import org.junit.Before;
import org.junit.ClassRule;
import org.junit.Rule;
import org.junit.Test;

import org.mockito.Mockito;

/**
 * @author Gabriel Lima
 */
public class EditDisplayContextFactoryTest {

	@ClassRule
	@Rule
	public static final LiferayUnitTestRule liferayUnitTestRule =
		LiferayUnitTestRule.INSTANCE;

	@Before
	public void setUp() {
		LanguageUtil languageUtil = new LanguageUtil();

		languageUtil.setLanguage(Mockito.mock(Language.class));
	}

	@Test
	@TestInfo("LPD-123008")
	public void testCreate() {
		EditDisplayContextFactory editDisplayContextFactory =
			new EditDisplayContextFactory(
				Mockito.mock(PLOEntryLocalService.class),
				Mockito.mock(PLOOriginalTranslationProvider.class),
				Mockito.mock(Portal.class));
		MockLiferayPortletRenderRequest mockLiferayPortletRenderRequest =
			new MockLiferayPortletRenderRequest();
		MockLiferayPortletRenderResponse mockLiferayPortletRenderResponse =
			new MockLiferayPortletRenderResponse();

		EditDisplayContext editDisplayContext =
			editDisplayContextFactory.create(
				mockLiferayPortletRenderRequest,
				mockLiferayPortletRenderResponse);

		Assert.assertEquals(
			String.valueOf(mockLiferayPortletRenderResponse.createRenderURL()),
			editDisplayContext.getBackURL());

		String backURL = RandomTestUtil.randomString();

		mockLiferayPortletRenderRequest.setParameter("backURL", backURL);

		editDisplayContext = editDisplayContextFactory.create(
			mockLiferayPortletRenderRequest, mockLiferayPortletRenderResponse);

		Assert.assertEquals(backURL, editDisplayContext.getBackURL());
	}

}